import { CATEGORIES } from '../data/categories';

/** One JSON file of a Topic, as read from public/data. */
export interface TopicFile {
  file: string;
  content: unknown;
}

const SECTION_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CATEGORY_IDS: string[] = CATEGORIES.map((c) => c.id);

const TOPIC_KEYS = ['title', 'description', 'version', 'resumo', 'subsections'];
const SECTION_KEYS = ['id', 'subtitle', 'description', 'category', 'explanation', 'mistake'];
const EXPLANATION_KEYS = ['text', 'code', 'interviewQuestion', 'references'];
const MISTAKE_KEYS = ['text', 'code'];

/** Every rule the content must follow, for all Level files of one Topic. Empty list = valid. */
export function validateTopic(files: TopicFile[]): string[] {
  const errors: string[] = [];
  const ids = new Map<string, string>(); // Section id -> file it was first seen in

  for (const { file, content } of files) {
    const report = (where: string, problem: string) => errors.push(`${file}: ${where}: ${problem}`);

    if (!isObject(content)) {
      report('file', 'is not a JSON object');
      continue;
    }
    checkKeys(content, TOPIC_KEYS, 'file', report);
    requireText(content, 'title', 'file', report);
    requireText(content, 'description', 'file', report);
    optionalText(content, 'version', 'file', report);
    if (content['resumo'] !== undefined && !isTextList(content['resumo'])) report('resumo', 'must be a list of non-empty strings');

    const sections = content['subsections'];
    if (!Array.isArray(sections) || !sections.length) {
      report('subsections', 'must be a non-empty list');
      continue;
    }

    sections.forEach((section: unknown, index) => {
      const where = `subsections[${index}]`;
      if (!isObject(section)) {
        report(where, 'is not an object');
        return;
      }
      const at = typeof section['id'] === 'string' ? `${where} (${section['id']})` : where;

      checkKeys(section, SECTION_KEYS, at, report);
      const id = section['id'];
      if (typeof id !== 'string' || !SECTION_ID.test(id)) {
        report(at, 'id must be kebab-case (a-z, 0-9, single hyphens)');
      } else if (ids.has(id)) {
        report(at, `id is already used in ${ids.get(id)}; ids are unique within the topic across levels`);
      } else {
        ids.set(id, file);
      }
      requireText(section, 'subtitle', at, report);
      requireText(section, 'description', at, report);
      const category = section['category'];
      if (category !== undefined && !CATEGORY_IDS.includes(category as string)) {
        report(at, `category must be one of ${CATEGORY_IDS.join(', ')}`);
      }

      const explanation = section['explanation'];
      if (!isObject(explanation)) {
        report(at, 'explanation card is missing');
      } else {
        const card = `${at} explanation`;
        checkKeys(explanation, EXPLANATION_KEYS, card, report);
        requireText(explanation, 'text', card, report);
        optionalText(explanation, 'code', card, report);
        optionalText(explanation, 'interviewQuestion', card, report);
        const references = explanation['references'];
        if (references !== undefined && !(isTextList(references) && references.every((r) => r.startsWith('https://')))) {
          report(card, 'references must be a list of https:// links');
        }
      }

      const mistake = section['mistake'];
      if (mistake !== undefined) {
        const card = `${at} mistake`;
        if (!isObject(mistake)) {
          report(card, 'is not an object');
        } else {
          checkKeys(mistake, MISTAKE_KEYS, card, report);
          requireText(mistake, 'text', card, report);
          requireText(mistake, 'code', card, report); // shown code-first with the answer hidden
        }
      }
    });
  }
  return errors;
}

type Report = (where: string, problem: string) => void;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every(isText);
}

/** Unknown keys are errors: they catch typos and leftovers of an old shape. */
function checkKeys(value: Record<string, unknown>, allowed: string[], where: string, report: Report): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) report(where, `unknown field "${key}"`);
  }
}

function requireText(value: Record<string, unknown>, key: string, where: string, report: Report): void {
  if (!isText(value[key])) report(where, `${key} must be a non-empty string`);
}

function optionalText(value: Record<string, unknown>, key: string, where: string, report: Report): void {
  if (value[key] !== undefined && !isText(value[key])) report(where, `${key} must be a non-empty string when present`);
}
