import { CATEGORIES } from '../data/categories';

/** One JSON file of a Topic, as read from public/data. */
export interface TopicFile {
  file: string;
  content: unknown;
}

const SECTION_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CATEGORY_IDS: string[] = CATEGORIES.map((c) => c.id);

const TOPIC_KEYS = ['title', 'description', 'version', 'resumo', 'subsections', 'traps', 'drills'];
const SECTION_KEYS = ['id', 'subtitle', 'description', 'category', 'explanation', 'mistake'];
const EXPLANATION_KEYS = ['text', 'code', 'interviewQuestion', 'interviewAnswer', 'references'];
const MISTAKE_KEYS = ['text', 'code'];
const TRAP_KEYS = ['id', 'section'];
const DRILL_KEYS = ['id', 'code', 'findings', 'note'];
const FINDING_KEYS = ['lines', 'trap', 'answer'];

/** A Trap must appear in at least this many Drills, so no single code example becomes the cue. */
export const MIN_DRILLS_PER_TRAP = 3;
/**
 * Most Findings a Drill may have. It is also how many lines a learner may mark in any Drill: one limit for all,
 * so the limit never tells how many problems a given Drill has.
 */
export const MAX_FINDINGS_PER_DRILL = 6;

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
        optionalText(explanation, 'interviewAnswer', card, report);
        if (explanation['interviewAnswer'] !== undefined && explanation['interviewQuestion'] === undefined) {
          report(card, 'interviewAnswer needs an interviewQuestion');
        }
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
          requireText(mistake, 'code', card, report);
        }
      }
    });
  }

  checkDrills(files, new Set(ids.keys()), errors);
  return errors;
}

/** Traps and Drills are checked after every Section id of the Topic is known. */
function checkDrills(files: TopicFile[], sectionIds: Set<string>, errors: string[]): void {
  const traps = new Map<string, { file: string; drills: Set<string> }>();
  const drillIds = new Map<string, string>();
  const findings: { file: string; at: string; trap: string; drill: string }[] = [];

  for (const { file, content } of files) {
    if (!isObject(content)) continue;
    const report = (where: string, problem: string) => errors.push(`${file}: ${where}: ${problem}`);

    eachObject(content['traps'], 'traps', report, (trap, at) => {
      checkKeys(trap, TRAP_KEYS, at, report);
      const id = trap['id'];
      if (typeof id !== 'string' || !SECTION_ID.test(id)) report(at, 'id must be kebab-case (a-z, 0-9, single hyphens)');
      else if (traps.has(id)) report(at, `trap id is already used in ${traps.get(id)!.file}`);
      else traps.set(id, { file, drills: new Set() });
      if (!sectionIds.has(trap['section'] as string)) report(at, `section "${trap['section']}" is not a Section id of this topic`);
    });

    eachObject(content['drills'], 'drills', report, (drill, where) => {
      const at = typeof drill['id'] === 'string' ? `${where} (${drill['id']})` : where;
      checkKeys(drill, DRILL_KEYS, at, report);
      const id = drill['id'];
      if (typeof id !== 'string' || !SECTION_ID.test(id)) report(at, 'id must be kebab-case (a-z, 0-9, single hyphens)');
      else if (drillIds.has(id)) report(at, `drill id is already used in ${drillIds.get(id)}; ids are unique within the topic across levels`);
      else drillIds.set(id, file);
      requireText(drill, 'code', at, report);
      optionalText(drill, 'note', at, report);
      const lineCount = isText(drill['code']) ? drill['code'].split('\n').length : 0;

      if (!Array.isArray(drill['findings'])) {
        report(at, 'findings must be a list (empty for a control)');
        return;
      }
      if (drill['findings'].length > MAX_FINDINGS_PER_DRILL) {
        report(at, `has ${drill['findings'].length} findings; at most ${MAX_FINDINGS_PER_DRILL}`);
      }
      eachObject(drill['findings'], `${at} findings`, report, (finding, place) => {
        checkKeys(finding, FINDING_KEYS, place, report);
        requireText(finding, 'answer', place, report);
        const lines = finding['lines'];
        if (!Array.isArray(lines) || !lines.length || !lines.every((n) => Number.isInteger(n) && n >= 1 && n <= lineCount)) {
          report(place, `lines must be a non-empty list of line numbers from 1 to ${lineCount}`);
        }
        findings.push({ file, at: place, trap: finding['trap'] as string, drill: String(id) });
      });
    });
  }

  for (const { file, at, trap, drill } of findings) {
    const known = traps.get(trap);
    if (known) known.drills.add(drill);
    else errors.push(`${file}: ${at}: trap "${trap}" is not defined in this topic`);
  }
  for (const [id, { file, drills }] of traps) {
    if (drills.size < MIN_DRILLS_PER_TRAP) {
      errors.push(`${file}: trap "${id}": appears in ${drills.size} drills; needs at least ${MIN_DRILLS_PER_TRAP}`);
    }
  }
}

type Report = (where: string, problem: string) => void;

/** Optional list of objects: calls `check` for each, reporting anything that is not one. */
function eachObject(
  value: unknown,
  where: string,
  report: Report,
  check: (item: Record<string, unknown>, at: string) => void,
): void {
  if (value === undefined) return;
  if (!Array.isArray(value)) {
    report(where, 'must be a list');
    return;
  }
  value.forEach((item, index) => {
    const at = `${where}[${index}]`;
    if (isObject(item)) check(item, at);
    else report(at, 'is not an object');
  });
}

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
