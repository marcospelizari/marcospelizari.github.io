import { TestBed } from '@angular/core/testing';
import { TOPIC_FILES } from '../data/topics';
import { StudyContent } from '../models/study-content.model';
import { TopicLevel } from '../services/content-loader.service';
import { StudyRecord } from '../services/study-record.service';
import { DrillItem, collectDrills, drillKey, planSession } from './drills';

const java = TOPIC_FILES.filter((e) => e.topic.slug === 'fundamentos-java');

function level(index: number, content: Partial<StudyContent>): TopicLevel {
  return { ...java[index], content: { title: 'T', description: 'D', subsections: [], ...content } };
}

describe('collectDrills', () => {
  it('links each finding to the Section of its Trap, in any level of the topic', () => {
    const essentials = level(0, {
      subsections: [{ id: 'optional', subtitle: 'Optional', description: '', explanation: { text: 'x' } }],
    });
    const advanced = level(2, {
      traps: [{ id: 'blind-get', section: 'optional' }],
      drills: [{ id: 'd1', code: 'a\nb', findings: [{ lines: [2], trap: 'blind-get', answer: 'Empty.' }] }],
    });
    const [drill] = collectDrills([essentials, advanced]);
    expect(drill.key).toBe(drillKey('fundamentos-java', 'd1'));
    expect(drill.level).toBe('avancado');
    expect(drill.label).toBe('Java Fundamentals · Advanced');
    expect(drill.findings[0].section).toEqual({ label: 'Optional', link: ['/', 'fundamentos-java', 'essencial'], query: { section: 'optional' } });
  });
});

describe('planSession', () => {
  beforeEach(() => localStorage.clear());

  const drill = (id: string): DrillItem => ({ key: id, slug: 's', level: 'essencial', label: 'L', code: 'x', findings: [] });

  it('puts due drills first, oldest first, then new ones up to the limit; skips waiting and retired ones', () => {
    const record = TestBed.inject(StudyRecord);
    const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
    record.rate('due-recent', 'forgot', daysAgo(2));
    record.rate('due-old', 'forgot', daysAgo(5));
    record.rate('waiting', 'easy');
    record.retire('retired');

    const ids = ['due-recent', 'due-old', 'waiting', 'retired', 'n1', 'n2', 'n3'];
    const session = planSession(ids.map(drill), record, 2);
    expect(session.slice(0, 2).map((d) => [d.key, d.kind])).toEqual([['due-old', 'Due'], ['due-recent', 'Due']]);
    expect(session.slice(2).every((d) => d.kind === 'New' && d.key.startsWith('n'))).toBe(true);
    expect(session.length).toBe(4);
  });
});
