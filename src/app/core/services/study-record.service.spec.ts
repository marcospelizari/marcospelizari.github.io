import { TestBed } from '@angular/core/testing';
import { SITE_CONFIG } from '../config/site.config';
import { ReviewItem, StudyRecord, schedule } from './study-record.service';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-04T12:00:00Z');
const inDays = (days: number) => new Date(now.getTime() + days * DAY).toISOString();

describe('schedule', () => {
  const inBox = (box: number): ReviewItem => ({ box, due: now.toISOString(), lastSeen: now.toISOString() });

  it('treats a new item as box 1', () => {
    expect(schedule(undefined, 'forgot', now)).toEqual({ box: 1, due: inDays(1), lastSeen: now.toISOString() });
    expect(schedule(undefined, 'hard', now).box).toBe(1);
    expect(schedule(undefined, 'easy', now)).toEqual({ box: 2, due: inDays(3), lastSeen: now.toISOString() });
  });

  it('moves up on Easy, stays on Hard, goes back to box 1 on Forgot', () => {
    expect(schedule(inBox(3), 'easy', now)).toMatchObject({ box: 4, due: inDays(14) });
    expect(schedule(inBox(3), 'hard', now)).toMatchObject({ box: 3, due: inDays(7) });
    expect(schedule(inBox(4), 'forgot', now)).toMatchObject({ box: 1, due: inDays(1) });
  });

  it('never goes above the top box', () => {
    expect(schedule(inBox(5), 'easy', now)).toMatchObject({ box: 5, due: inDays(30) });
  });
});

describe('StudyRecord', () => {
  const storageKey = SITE_CONFIG.studyRecordStorageKey;

  beforeEach(() => localStorage.clear());

  const create = () => TestBed.inject(StudyRecord);

  it('reports new, learning, due and known', () => {
    const record = create();
    expect(record.status('a', now)).toBe('new');
    record.rate('a', 'hard', now);
    expect(record.status('a', now)).toBe('learning');
    expect(record.status('a', new Date(inDays(1)))).toBe('due');
    for (const day of [0, 3, 10, 24]) record.rate('b', 'easy', new Date(inDays(day))); // boxes 2, 3, 4, 5
    expect(record.status('b', new Date(inDays(25)))).toBe('known');
    expect(record.status('b', new Date(inDays(54)))).toBe('due');
    expect(record.countKnown(['a', 'b', 'c'])).toBe(1);
  });

  it('retires an item, keeping its box, and leaves it out of known', () => {
    const record = create();
    for (const day of [0, 3, 10, 24]) record.rate('a', 'easy', new Date(inDays(day))); // box 5
    record.retire('a', new Date(inDays(25)));
    expect(record.status('a', new Date(inDays(100)))).toBe('retired');
    expect(record.item('a')?.box).toBe(5);
    expect(record.countKnown(['a'])).toBe(0);

    record.retire('never-rated', now);
    expect(record.status('never-rated', now)).toBe('retired');
  });

  it('saves under a versioned key and restores it', () => {
    create().rate('a', 'easy', now);
    TestBed.tick(); // flush the persistence effect
    const saved = JSON.parse(localStorage.getItem(storageKey)!);
    expect(saved).toEqual({ version: 1, items: { a: { box: 2, due: inDays(3), lastSeen: now.toISOString() } } });

    TestBed.resetTestingModule();
    expect(create().item('a')?.box).toBe(2);
  });

  it('counts only ratings of the last 7 days as this week', () => {
    const record = create();
    record.rate('old', 'easy', new Date(Date.now() - 10 * DAY));
    record.rate('recent', 'easy');
    expect(record.reviewedLastWeek()).toBe(1);
  });

  it('deletes the earlier progress formats on load', () => {
    localStorage.setItem('progress', '{}');
    localStorage.setItem('progress-v2', '{}');
    create();
    expect(localStorage.getItem('progress')).toBeNull();
    expect(localStorage.getItem('progress-v2')).toBeNull();
  });

  it('starts empty on corrupt data or another version, and drops invalid items', () => {
    localStorage.setItem(storageKey, '{not json');
    expect(create().status('a')).toBe('new');

    TestBed.resetTestingModule();
    localStorage.setItem(storageKey, JSON.stringify({ version: 2, items: { a: { box: 1, due: now, lastSeen: now } } }));
    expect(create().item('a')).toBeUndefined();

    TestBed.resetTestingModule();
    localStorage.setItem(storageKey, JSON.stringify({
      version: 1,
      items: { good: { box: 1, due: inDays(1), lastSeen: now.toISOString() }, bad: { box: 9, due: 'x', lastSeen: 'y' } },
    }));
    const record = create();
    expect(record.item('good')).toBeDefined();
    expect(record.item('bad')).toBeUndefined();
  });
});
