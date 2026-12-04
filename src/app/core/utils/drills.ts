import { LEVEL_LABELS } from '../data/topics';
import { Level } from '../models/topic.model';
import { TopicLevel } from '../services/content-loader.service';
import { StudyRecord } from '../services/study-record.service';

/** A Drill ready to show: its findings point at the Section that teaches each Trap. */
export interface DrillItem {
  /** Study record key: `<topic slug>/drills/<drill id>`. */
  key: string;
  slug: string;
  level: Level;
  /** Topic and Level, e.g. "Java Fundamentals · Essentials". */
  label: string;
  code: string;
  note?: string;
  findings: DrillFinding[];
}

export interface DrillFinding {
  lines: number[];
  answer: string;
  /** Where the Trap is taught: the topic page link plus the Section id it scrolls to. */
  section?: SectionLink;
}

export interface SectionLink {
  label: string;
  link: string[];
  query: { section: string };
}

export function drillKey(slug: string, id: string): string {
  return `${slug}/drills/${id}`;
}

/** Every Drill of the given levels. A Trap may point at a Section of any Level, so pass whole Topics. */
export function collectDrills(levels: TopicLevel[]): DrillItem[] {
  const sections = new Map<string, SectionLink>();
  const traps = new Map<string, string>();
  for (const { topic, level, content } of levels) {
    for (const s of content.subsections) sections.set(`${topic.slug}/${s.id}`, { label: s.subtitle, link: ['/', topic.slug, level], query: { section: s.id } });
    for (const t of content.traps ?? []) traps.set(`${topic.slug}/${t.id}`, t.section);
  }
  return levels.flatMap(({ topic, level, content }) =>
    (content.drills ?? []).map((drill) => ({
      key: drillKey(topic.slug, drill.id),
      slug: topic.slug,
      level,
      label: `${topic.label} · ${LEVEL_LABELS[level]}`,
      code: drill.code,
      note: drill.note,
      findings: drill.findings.map(({ lines, answer, trap }) => ({
        lines,
        answer,
        section: sections.get(`${topic.slug}/${traps.get(`${topic.slug}/${trap}`)}`),
      })),
    })),
  );
}

export type SessionDrill = DrillItem & { kind: 'Due' | 'New' };

/** Due drills (longest overdue first), then up to `newLimit` new ones in random order. Retired drills never come back. */
export function planSession(drills: DrillItem[], record: StudyRecord, newLimit: number, now = new Date()): SessionDrill[] {
  const due = drills
    .filter((d) => record.status(d.key, now) === 'due')
    .sort((a, b) => Date.parse(record.item(a.key)!.due) - Date.parse(record.item(b.key)!.due));
  const fresh = shuffle(drills.filter((d) => record.status(d.key, now) === 'new')).slice(0, newLimit);
  return [...due.map((d) => ({ ...d, kind: 'Due' as const })), ...fresh.map((d) => ({ ...d, kind: 'New' as const }))];
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
