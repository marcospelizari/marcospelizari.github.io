/** Shape of the JSON files in public/data. */
export interface StudyContent {
  title: string;
  description: string;
  version?: string;
  resumo?: string[];
  subsections: Subsection[];
}

/** Section tag, used to filter sections by kind. */
export type Category = 'conceitos' | 'pratica' | 'boas-praticas' | 'ferramentas';

export interface Subsection {
  /** Section id: kebab-case, unique within the Topic across Levels, never changed (see CONTEXT.md). */
  id: string;
  subtitle: string;
  description: string;
  category?: Category;
  explanation: ExplanationCard;
  mistake?: MistakeCard;
}

export interface ExplanationCard {
  text: string;
  code?: string;
  interviewQuestion?: string;
  references?: string[];
}

/** Always has code, so it can be shown code-first with the answer hidden. */
export interface MistakeCard {
  text: string;
  code: string;
}
