export type LearningAim = 'A' | 'B' | 'C';

export type QuestionType =
  | 'mcq-single'
  | 'mcq-multi'
  | 'label-match'
  | 'hotspot'
  | 'short-text'
  | 'explain'
  | 'extended-8';

export type CommandWord =
  | 'Identify'
  | 'State'
  | 'Give'
  | 'Name'
  | 'Calculate'
  | 'Convert'
  | 'Label'
  | 'Describe'
  | 'Explain'
  | 'Discuss';

export type DiagramKind =
  | 'none'
  | 'cpu'
  | 'network'
  | 'flowchart'
  | 'webpage'
  | 'email'
  | 'code'
  | 'table'
  | 'binary-grid';

export interface HotspotZone {
  id: string;
  label: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  w: number; // percentage 0..100
  h: number; // percentage 0..100
}

export interface LabelSlot {
  id: string;
  prompt: string;
  correctLabel: string;
}

export interface Rubrics8 {
  sideA: string[];
  sideB: string[];
  scenarioKeywords: string[];
  level1: string;
  level2: string;
  level3: string;
  level3Example: string;
}

export interface MarkPoint {
  label: string;
  keywords: string[];
}

export interface Stage1Meta {
  originalRef: string;
  whatItTested: string;
  examinerNote: string;
  modernisedNote?: string;
}

export interface Question {
  id: string;
  paperId: string;
  number: number; // 1..18
  topicId: string;
  learningAim: LearningAim;
  commandWord: CommandWord;
  type: QuestionType;
  marks: number;
  scenario?: string;
  stem: string;
  diagram?: DiagramKind;
  diagramTitle?: string;
  diagramData?: Record<string, string | string[] | string[][]>;

  // Options for mcq-single / mcq-multi
  options?: { id: string; text: string; misconception?: string }[];
  correctOptions?: string[];
  selectCount?: number; // 1, 2, or 3

  // Label match
  slots?: LabelSlot[];
  wordBank?: string[]; // pool of draggable labels (includes distractors)

  // Hotspot diagram click
  hotspots?: HotspotZone[];
  correctHotspots?: string[];

  // Typed / short / explain / 8-mark
  acceptedPoints?: MarkPoint[]; // point keywords
  reasonKeywords?: string[]; // linked reason connectors/concepts for explain
  reasonConcepts?: MarkPoint[]; // substantive reason points
  expectedPairs?: number; // e.g. 1 for 2-mark explain, 2 for 4-mark explain
  shortAnswerExpected?: string[]; // exact/fuzzy answers for short-text / binary / calc
  rubric8?: Rubrics8;

  // Scaffolding & feedback
  hint: string;
  sentenceStarter?: string;
  scaffoldWordBank?: string[];
  modelAnswer: string;
  oneSentenceReason: string;
  tip: string;
  commonMistake: string;

  // Stage 1 analysis metadata (for Teacher Area)
  stage1: Stage1Meta;
}

export type SupportTier = 'full' | 'medium' | 'light';

export interface Paper {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  title: string;
  subtitle: string;
  supportTier: SupportTier;
  supportDescription: string;
  focusAreas: string;
  totalMarks: number;
  durationMinutes: number;
  isExtraPaper?: boolean;
  gradeBoundaries: {
    D2: number;
    M2: number;
    P2: number;
    L1: number;
  };
  questions: Question[];
}

export interface TopicInfo {
  id: string;
  learningAim: LearningAim;
  title: string;
  shortTitle: string;
  keyFacts: string[];
  commonMistake: string;
  workedTwoMark: {
    question: string;
    point: string;
    reason: string;
    full: string;
  };
}

export type AnswerValue =
  | { kind: 'options'; selected: string[] }
  | { kind: 'labels'; mapping: Record<string, string> }
  | { kind: 'hotspots'; selected: string[] }
  | { kind: 'text'; text: string; pointText?: string; reasonText?: string; point2Text?: string; reason2Text?: string };

export interface QuestionMarkResult {
  questionId: string;
  awarded: number;
  max: number;
  isEstimate: boolean;
  level?: 0 | 1 | 2 | 3;
  feedback: string;
  breakdown: string[];
  teacherMark?: number;
  teacherNote?: string;
  acceptedEstimate?: boolean;
}

export interface AttemptTelemetry {
  totalSecondsUsed: number;
  timePerQuestion: Record<string, number>;
  answerChanges: Record<string, number>;
  flags: string[];
  helpUsed: string[];
  tabLeaves: number;
  reopens: number;
}

export interface ExamAttempt {
  id: string;
  studentName: string;
  studentClass: string;
  mode: 'exam' | 'practice';
  paperLabel: string; // e.g. "Paper A", "Mixed Paper", "Topic: Networks"
  paperId: string;
  extraTimePercent: 0 | 25 | 50;
  submittedAt: string;
  questionIds: string[];
  answers: Record<string, AnswerValue>;
  marks: Record<string, QuestionMarkResult>;
  totalAwarded: number;
  totalMax: number;
  grade: string;
  telemetry: AttemptTelemetry;
  teacherComment?: string;
  studentResponse?: string;
  teacherReviewed?: boolean;
}

// Multiplayer Dojo types
export type DojoGameId = 'binary-blitz' | 'hardware-snap' | 'network-rush' | 'command-clash';

export interface DojoPlayer {
  id: string;
  name: string;
  score: number;
  streak: number;
  answeredCurrent: boolean;
  lastCorrect?: boolean;
  isHost: boolean;
  connected: boolean;
  avatarColor: string;
}

export interface DojoChallenge {
  id: string;
  gameId: DojoGameId;
  prompt: string;
  detail?: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  timeLimitSec: number;
}

export interface DojoRoomState {
  code: string;
  gameId: DojoGameId;
  status: 'lobby' | 'playing' | 'round-result' | 'finished';
  roundIndex: number;
  totalRounds: number;
  roundStartedAt: number;
  roundEndsAt: number;
  currentChallenge: DojoChallenge | null;
  players: DojoPlayer[];
  answersCount: number;
  lastExplanation?: string;
}
