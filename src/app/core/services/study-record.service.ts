import { Injectable, computed, effect, signal } from '@angular/core';
import { SITE_CONFIG } from '../config/site.config';

/** Self-rating after answering a recall card. */
export const RATINGS = ['forgot', 'hard', 'easy'] as const;
export type Rating = (typeof RATINGS)[number];

/** Leitner boxes: days to wait after a rating, box 1 first. Reaching the top box means known. */
export const BOX_DAYS = [1, 3, 7, 14, 30] as const;
export const TOP_BOX = BOX_DAYS.length;

/**
 * new: never rated; due: review date reached; learning: waiting in a box; known: waiting in the top box;
 * retired: the learner remembers this exact code, so it no longer tests recall and is not shown again.
 */
export type ReviewStatus = 'new' | 'due' | 'learning' | 'known' | 'retired';

export interface ReviewItem {
  box: number;
  /** ISO date the item is due again. */
  due: string;
  /** ISO date of the last rating. */
  lastSeen: string;
  retired?: true;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const STORAGE_VERSION = 1;

/** Next state after a rating. Forgot: box 1; Hard: same box; Easy: one box up. A new item counts as box 1. */
export function schedule(item: ReviewItem | undefined, rating: Rating, now: Date): ReviewItem {
  const current = item?.box ?? 1;
  const box = rating === 'forgot' ? 1 : rating === 'hard' ? current : Math.min(current + 1, TOP_BOX);
  return { box, due: new Date(now.getTime() + BOX_DAYS[box - 1] * DAY_MS).toISOString(), lastSeen: now.toISOString() };
}

/**
 * What the learner reviewed and when, per item key (a Drill key such as `fundamentos-java/drills/employee-service`).
 * Kept in this browser's localStorage under a versioned key; not synced between devices.
 */
@Injectable({ providedIn: 'root' })
export class StudyRecord {
  private readonly items = signal<Record<string, ReviewItem>>(load());

  /** Ratings given in the last 7 days. */
  readonly reviewedLastWeek = computed(() => {
    const since = Date.now() - 7 * DAY_MS;
    return Object.values(this.items()).filter((item) => Date.parse(item.lastSeen) >= since).length;
  });

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(SITE_CONFIG.studyRecordStorageKey, JSON.stringify({ version: STORAGE_VERSION, items: this.items() }));
      } catch {
        // Storage unavailable (private mode): the record lasts for this visit only.
      }
    });
  }

  item(key: string): ReviewItem | undefined {
    return this.items()[key];
  }

  status(key: string, now = new Date()): ReviewStatus {
    const item = this.items()[key];
    if (!item) return 'new';
    if (item.retired) return 'retired';
    if (Date.parse(item.due) <= now.getTime()) return 'due';
    return item.box === TOP_BOX ? 'known' : 'learning';
  }

  rate(key: string, rating: Rating, now = new Date()): ReviewItem {
    const next = schedule(this.items()[key], rating, now);
    this.items.update((items) => ({ ...items, [key]: next }));
    return next;
  }

  /** Takes the item out of every session; it keeps its box. */
  retire(key: string, now = new Date()): void {
    const item = this.items()[key] ?? schedule(undefined, 'hard', now);
    this.items.update((items) => ({ ...items, [key]: { ...item, lastSeen: now.toISOString(), retired: true } }));
  }

  /** How many of the given keys are in the top box (due again or not), retired ones excluded. */
  countKnown(keys: string[]): number {
    const items = this.items();
    return keys.filter((key) => items[key]?.box === TOP_BOX && !items[key].retired).length;
  }
}

function load(): Record<string, ReviewItem> {
  try {
    // Earlier formats (sections marked as studied) were reset on purpose; drop them.
    SITE_CONFIG.legacyProgressStorageKeys.forEach((key) => localStorage.removeItem(key));
    const saved = JSON.parse(localStorage.getItem(SITE_CONFIG.studyRecordStorageKey) ?? 'null');
    if (saved?.version !== STORAGE_VERSION || typeof saved.items !== 'object' || !saved.items) return {};
    return Object.fromEntries(Object.entries(saved.items as Record<string, ReviewItem>).filter(([, item]) => isItem(item)));
  } catch {
    return {}; // Missing, corrupt or blocked storage starts empty.
  }
}

function isItem(item: ReviewItem): boolean {
  return (
    Number.isInteger(item?.box) && item.box >= 1 && item.box <= TOP_BOX &&
    !Number.isNaN(Date.parse(item.due)) && !Number.isNaN(Date.parse(item.lastSeen)) &&
    (item.retired === undefined || item.retired === true)
  );
}
