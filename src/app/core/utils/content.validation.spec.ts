import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { TOPIC_FILES, TOPIC_GROUPS } from '../data/topics';
import { TopicFile, validateTopic } from './content.validation';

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

  it('rejects a file without sections', () => {
    expect(validateTopic([topicFile('a.json')])).toEqual(['a.json: subsections: must be a non-empty list']);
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
