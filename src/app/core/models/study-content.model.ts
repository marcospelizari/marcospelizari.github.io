/** Shape of the JSON files in public/data. */
export interface StudyContent {
  title: string;
  description: string;
  version?: string;
  resumo?: string[];
  subsections: Subsection[];
  /** Mistakes the Drills of this file test for (see CONTEXT.md). */
  traps?: Trap[];
  drills?: Drill[];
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
  /** A short answer to say out loud; hidden until the learner opens it. Needs interviewQuestion. */
  interviewAnswer?: string;
  references?: string[];
}

export interface MistakeCard {
  text: string;
  code: string;
}

/** A mistake a Drill can contain; `section` is the id of the Section that teaches it, in any Level of the Topic. */
export interface Trap {
  id: string;
  section: string;
}

/** Unlabeled code to find problems in. No findings = a control: the code is correct. */
export interface Drill {
  /** Kebab-case, unique within the Topic across Levels, never changed: it keys the Study record. */
  id: string;
  code: string;
  findings: Finding[];
  /** Shown after the reveal; for a control, why the code is right. */
  note?: string;
}

/** One problem in a Drill: where it is (1-based code lines), which Trap, and the explanation. */
export interface Finding {
  lines: number[];
  trap: string;
  answer: string;
}
