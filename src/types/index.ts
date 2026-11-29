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
  // V2 fields (optional for V1 backward compatibility)
  xpEarned?: number;
  maxCombo?: number;
  newlyUnlockedAchievementIds?: string[];
  newRecordLabels?: string[];
}

export interface AppSettings {
  defaultQuestionCount: QuestionCountOption;
  defaultTimeLimit: TimeLimitOption;
}

// --- V2 GAMIFICATION & PERSONAL PROFILE TYPES ---

export type AvatarId =
  | 'scholar'
  | 'rocket'
  | 'compass'
  | 'brain'
  | 'flame'
  | 'trophy'
  | 'book'
  | 'spark';

export interface UserProfile {
  displayName: string;
  avatarId: AvatarId;
  createdAt: string;
}

export interface StreakData {
  current: number;
  longest: number;
  lastStudyDate: string | null; // Local YYYY-MM-DD
}

export interface StudyDayEntry {
  date: string; // Local YYYY-MM-DD
  sessionsCount: number;
  questionsAnswered: number;
  xpEarned: number;
  studySeconds: number;
}

export type AchievementCategory = 'practice' | 'accuracy' | 'streak' | 'learning';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  conditionText: string;
  category: AchievementCategory;
  target: number;
  iconKey: string;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: string;
}

export interface AchievementProgressCounters {
  userCreatedTopicsCount: number;
  userCreatedQuestionsCount: number;
  fixedMistakesCount: number;
  conqueredTopicIds: string[];
}

export type DailyQuestId =
  | 'dq_answer_5'
  | 'dq_correct_3'
  | 'dq_session_1'
  | 'dq_review_wrong_3'
  | 'dq_time_5m';

export interface DailyQuestItem {
  id: DailyQuestId;
  title: string;
  description: string;
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
  rewardClaimed: boolean;
  completedAt: string | null;
}

export interface DailyQuestsState {
  date: string; // Local YYYY-MM-DD
  quests: DailyQuestItem[];
}

export interface PersonalRecords {
  bestSessionCorrect: number;
  longestSessionSeconds: number;
  longestStreak: number;
  highestAccuracy: number;
  bestCombo: number;
}

export interface AppData {
  version: number;
  subjects: Subject[];
  topics: Topic[];
  questions: Question[];
  questionStats: Record<string, QuestionStat>;
  sessionHistory: PracticeSessionRecord[];
  appSettings: AppSettings;
  // V2 Gamification & Profile fields
  profile: UserProfile;
  xp: number;
  level: number;
  streak: StreakData;
  studyCalendar: Record<string, StudyDayEntry>;
  achievements: Record<string, UnlockedAchievement>;
  achievementProgress: AchievementProgressCounters;
  dailyQuests: DailyQuestsState;
  personalRecords: PersonalRecords;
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
    profile?: UserProfile;
    xp?: number;
    level?: number;
    streak?: StreakData;
    studyCalendar?: Record<string, StudyDayEntry>;
    achievements?: Record<string, UnlockedAchievement>;
    achievementProgress?: AchievementProgressCounters;
    dailyQuests?: DailyQuestsState;
    personalRecords?: PersonalRecords;
  };
}

export type AppView =
  | 'dashboard'
  | 'library'
  | 'questions'
  | 'practice'
  | 'statistics'
  | 'achievements'
  | 'history'
  | 'profile'
  | 'settings';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

export interface LevelUpEvent {
  previousLevel: number;
  newLevel: number;
  newTitle: string;
  totalXp: number;
}
