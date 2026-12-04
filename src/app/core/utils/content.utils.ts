import { Subsection } from '../models/study-content.model';

/** Case- and accent-insensitive normalization, so "versao" matches "Versão". */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function matchesQuery(subsection: Subsection, query: string): boolean {
  const term = normalize(query.trim());
  if (!term) return true;
  const haystack = [
    subsection.subtitle,
    subsection.description,
    subsection.explanation.text,
    subsection.explanation.interviewQuestion ?? '',
    subsection.explanation.interviewAnswer ?? '',
    subsection.explanation.code ?? '',
    subsection.mistake?.text ?? '',
    subsection.mistake?.code ?? '',
  ].join('\n');
  return normalize(haystack).includes(term);
}

/** Prism grammar for a snippet; the JSON has no language field, so infer it. */
export function detectLanguage(code: string): string {
  const trimmed = code.trim();
  if (/^[{[]/.test(trimmed)) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      /* not JSON */
    }
  }
  if (/^\s*FROM\s+\S+/m.test(code) && /^\s*(RUN|COPY|CMD|ENTRYPOINT|WORKDIR)\b/m.test(code)) return 'docker';
  if (isShell(code)) return 'bash';
  if (/^\s*<[\w:]+[\s>]/m.test(code)) return 'markup';
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|BEGIN|SET TRANSACTION|EXPLAIN)\b/m.test(code)) return 'sql';
  if (isYaml(code)) return 'yaml';
  if (/\b(class|interface|record|import|public|private|void|return|new)\b|^\s*@\w+|;\s*$/m.test(code)) return 'java';
  if (/^\s*-?\s*[\w.-]+:(\s|$)/m.test(code)) return 'yaml';
  if (/^\s*(git|docker|mvn|java|javac|curl|kubectl|npm)\s/m.test(code)) return 'bash';
  return 'plaintext';
}

const SHELL_START =
  /^(\$ |#!.*\b(ba|z)?sh\b|(sudo|ls|cd|pwd|cat|less|head|tail|grep|find|cp|mv|rm|mkdir|touch|chmod|chown|ps|top|pgrep|kill|ss|ip|ssh|ssh-keygen|scp|rsync|export|echo|env|which|journalctl|nc|dig|curl|git|docker|kubectl|helm|terraform|trivy|cosign|openssl|keytool|jcmd|asprof|k6|mvn|npm|\.\/mvnw|\.\/gradlew|kafka-[\w-]+\.sh)(\s|$))/;

/** Shell when the first line that is not blank or a plain comment looks like a command. */
function isShell(code: string): boolean {
  const first = code.split('\n').map((l) => l.trim()).find((l) => l && (!l.startsWith('#') || l.startsWith('#!')));
  return !!first && SHELL_START.test(first);
}

/**
 * YAML when the first line that is not blank or a comment is a key, and no line has Java syntax (an annotation
 * or a trailing semicolon). Values such as `ack-mode: record` would otherwise read as Java keywords.
 */
function isYaml(code: string): boolean {
  const first = code.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#') && !l.startsWith('//'));
  return !!first && /^[\w.-]+:(\s|$)/.test(first) && !/^\s*@\w+|;\s*$/m.test(code);
}

export type Segment = { kind: 'text' | 'code' | 'bold'; value: string };

/** Splits prose into paragraphs (blank lines) of text, `code` and **bold** segments. */
export function parseRichText(text: string): Segment[][] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) =>
      p
        .split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/)
        .filter(Boolean)
        .map((part): Segment =>
          part.startsWith('`') && part.endsWith('`') && part.length > 2
            ? { kind: 'code', value: part.slice(1, -1) }
            : part.startsWith('**') && part.endsWith('**') && part.length > 4
              ? { kind: 'bold', value: part.slice(2, -2) }
              : { kind: 'text', value: part },
        ),
    );
}
