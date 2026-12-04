import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { TOPIC_FILES, TOPIC_GROUPS } from '../data/topics';
import { MAX_FINDINGS_PER_DRILL, TopicFile, validateTopic } from './content.validation';

const DATA = 'public/data';

function section(overrides: Record<string, unknown> = {}) {
  return {
    id: 'optional',
    subtitle: 'Optional',
    description: 'A box that may be empty.',
    category: 'conceitos',
    explanation: { text: 'Use it as a return type.', interviewQuestion: 'Why?', references: ['https://docs.oracle.com'] },
    mistake: { text: 'Calling get() blindly.', code: 'opt.get();' },
    ...overrides,
  };
}

function topicFile(file: string, ...sections: unknown[]): TopicFile {
  return { file, content: { title: 'Java', description: 'Basics.', subsections: sections } };
}

describe('validateTopic', () => {
  it('accepts a valid topic', () => {
    expect(validateTopic([topicFile('a.json', section(), section({ id: 'streams' }))])).toEqual([]);
  });

  it('rejects ids that are not kebab-case', () => {
    expect(validateTopic([topicFile('a.json', section({ id: 'Optional Type' }))])).toEqual([
      'a.json: subsections[0] (Optional Type): id must be kebab-case (a-z, 0-9, single hyphens)',
    ]);
  });

  it('rejects an id used twice in the topic, also across levels', () => {
    const errors = validateTopic([topicFile('essencial.json', section()), topicFile('avancado.json', section())]);
    expect(errors).toEqual([
      'avancado.json: subsections[0] (optional): id is already used in essencial.json; ids are unique within the topic across levels',
    ]);
  });

  it('requires code on a Common mistake card', () => {
    const errors = validateTopic([topicFile('a.json', section({ mistake: { text: 'Wrong.' } }))]);
    expect(errors).toEqual(['a.json: subsections[0] (optional) mistake: code must be a non-empty string']);
  });

  it('reports unknown fields, such as the old examples shape', () => {
    const errors = validateTopic([topicFile('a.json', section({ examples: [] }))]);
    expect(errors).toEqual(['a.json: subsections[0] (optional): unknown field "examples"']);
  });

  it('rejects an unknown category and non-https references', () => {
    const errors = validateTopic([
      topicFile('a.json', section({ category: 'misc', explanation: { text: 'x', references: ['http://x'] } })),
    ]);
    expect(errors).toEqual([
      'a.json: subsections[0] (optional): category must be one of conceitos, pratica, boas-praticas, ferramentas',
      'a.json: subsections[0] (optional) explanation: references must be a list of https:// links',
    ]);
  });

  it('accepts an interview answer only with its question', () => {
    const answered = section({ explanation: { text: 'x', interviewQuestion: 'Why?', interviewAnswer: 'Because.' } });
    const orphan = section({ id: 'streams', explanation: { text: 'x', interviewAnswer: 'Because.' } });
    expect(validateTopic([topicFile('a.json', answered, orphan)])).toEqual([
      'a.json: subsections[1] (streams) explanation: interviewAnswer needs an interviewQuestion',
    ]);
  });

  it('rejects a file without sections', () => {
    expect(validateTopic([topicFile('a.json')])).toEqual(['a.json: subsections: must be a non-empty list']);
  });
});

describe('validateTopic: traps and drills', () => {
  const trap = { id: 'blind-get', section: 'optional' };
  const drill = (id: string, findings: unknown[] = [{ lines: [2], trap: 'blind-get', answer: 'May be empty.' }]) => ({
    id,
    code: 'Optional<User> user = find();\nuser.get();',
    findings,
  });
  const withDrills = (file: string, extra: Record<string, unknown>) => ({
    file,
    content: { title: 'Java', description: 'Basics.', subsections: [section()], ...extra },
  });

  it('accepts a trap used in three drills, plus a control', () => {
    const file = withDrills('a.json', { traps: [trap], drills: [drill('d1'), drill('d2'), drill('d3'), drill('clean', [])] });
    expect(validateTopic([file])).toEqual([]);
  });

  it('counts drills of every level of the topic', () => {
    const essentials = withDrills('a.json', { traps: [trap], drills: [drill('d1'), drill('d2')] });
    const advanced = { file: 'b.json', content: { title: 'J', description: 'D', subsections: [section({ id: 'other' })], drills: [drill('d3')] } };
    expect(validateTopic([essentials, advanced])).toEqual([]);
  });

  it('requires each trap in at least three drills', () => {
    const errors = validateTopic([withDrills('a.json', { traps: [trap], drills: [drill('d1'), drill('d2')] })]);
    expect(errors).toEqual(['a.json: trap "blind-get": appears in 2 drills; needs at least 3']);
  });

  it('limits findings per drill to the number of lines a learner may mark', () => {
    const finding = { lines: [2], trap: 'blind-get', answer: 'May be empty.' };
    const big = drill('big', Array.from({ length: MAX_FINDINGS_PER_DRILL + 1 }, () => finding));
    const errors = validateTopic([withDrills('a.json', { traps: [trap], drills: [drill('d1'), drill('d2'), big] })]);
    expect(errors).toEqual([`a.json: drills[2] (big): has ${MAX_FINDINGS_PER_DRILL + 1} findings; at most ${MAX_FINDINGS_PER_DRILL}`]);
  });

  it('rejects an unknown trap, an unknown section and lines outside the code', () => {
    const file = withDrills('a.json', {
      traps: [trap, { id: 'lost', section: 'missing' }],
      drills: [drill('d1'), drill('d2'), drill('d3', [{ lines: [3], trap: 'nope', answer: 'x' }])],
    });
    expect(validateTopic([file])).toEqual([
      'a.json: traps[1]: section "missing" is not a Section id of this topic',
      'a.json: drills[2] (d3) findings[0]: lines must be a non-empty list of line numbers from 1 to 2',
      'a.json: drills[2] (d3) findings[0]: trap "nope" is not defined in this topic',
      'a.json: trap "blind-get": appears in 2 drills; needs at least 3',
      'a.json: trap "lost": appears in 0 drills; needs at least 3',
    ]);
  });

  it('rejects a drill id used twice in the topic', () => {
    const errors = validateTopic([withDrills('a.json', { traps: [trap], drills: [drill('d1'), drill('d2'), drill('d3'), drill('d1', [])] })]);
    expect(errors).toEqual(['a.json: drills[3] (d1): drill id is already used in a.json; ids are unique within the topic across levels']);
  });
});

describe('content in public/data', () => {
  it('registers every JSON file on disk in topics.ts', () => {
    const onDisk = readdirSync(DATA).flatMap((level) => readdirSync(join(DATA, level)).map((name) => `${level}/${name}`));
    expect(onDisk.sort()).toEqual(TOPIC_FILES.map((entry) => entry.file).sort());
  });

  it.each(TOPIC_GROUPS.flatMap((group) => group.topics).map((topic) => [topic.slug]))('%s follows every content rule', (slug) => {
    const files = TOPIC_FILES.filter((entry) => entry.topic.slug === slug).map((entry) => ({
      file: entry.file,
      content: JSON.parse(readFileSync(join(DATA, entry.file), 'utf8')),
    }));
    expect(validateTopic(files)).toEqual([]);
  });
});
