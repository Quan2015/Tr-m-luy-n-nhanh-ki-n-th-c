export type OptionKey = 'A' | 'B' | 'C' | 'D';

export const OPTION_KEYS: readonly OptionKey[] = ['A', 'B', 'C', 'D'] as const;

export interface Subject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export interface Question {
  id: string;
  topicId: string;
  content: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  explanation: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionStat {
  questionId: string;
  totalAttempts: number;
  wrongCount: number;
  correctCount: number;
  consecutiveCorrect: number;
  lastPracticedAt: string | null;
  lastCorrectAt: string | null;
  lastWrongAt: string | null;
  needsReview: boolean;
}

export type QuestionMasteryStatus =
  | 'unpracticed'
  | 'needs_review'
  | 'improving'
  | 'mastered';

export type PracticeMode = 'normal' | 'wrong_only' | 'mixed' | 'retry_wrong';

export type QuestionCountOption = 5 | 10 | 15 | 'all';

export type TimeLimitOption = 0 | 180 | 300 | 600;

export interface PracticeConfig {
  topicId: string;
  mode: PracticeMode;
  questionCount: QuestionCountOption;
  timeLimitSeconds: TimeLimitOption;
  customQuestionIds?: string[];
}

export interface SessionQuestionResult {
  questionId: string;
  questionContent: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  selectedAnswer: OptionKey | null;
  explanation: string;
  isCorrect: boolean;
}

export interface PracticeSessionRecord {
  id: string;
  topicId: string;
  topicName: string;
  subjectName: string;
  mode: PracticeMode;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracy: number;
  timeLimitSeconds: number;
  timeSpentSeconds: number;
  timedOut: boolean;
  completedAt: string;
  questionResults: SessionQuestionResult[];
}

export interface AppSettings {
  defaultQuestionCount: QuestionCountOption;
  defaultTimeLimit: TimeLimitOption;
}

export interface AppData {
  version: number;
  subjects: Subject[];
  topics: Topic[];
  questions: Question[];
  questionStats: Record<string, QuestionStat>;
  sessionHistory: PracticeSessionRecord[];
  appSettings: AppSettings;
}

export type ExportScope = 'all' | 'subject' | 'topic';

export interface ExportPayload {
  app: 'tram-luyen-nhanh-kien-thuc';
  version: number;
  scope: ExportScope;
  exportedAt: string;
  data: {
    subjects: Subject[];
    topics: Topic[];
    questions: Question[];
    questionStats?: Record<string, QuestionStat>;
    sessionHistory?: PracticeSessionRecord[];
    appSettings?: AppSettings;
  };
}

export type AppView =
  | 'dashboard'
  | 'library'
  | 'questions'
  | 'practice'
  | 'statistics'
  | 'settings';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}
