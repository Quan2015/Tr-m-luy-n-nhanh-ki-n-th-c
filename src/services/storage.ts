import { createSampleData, DATA_SCHEMA_VERSION } from '../data/sampleData';
import {
  AchievementProgressCounters,
  AppData,
  AppSettings,
  AvatarId,
  DailyQuestItem,
  DailyQuestsState,
  ExportPayload,
  ExportScope,
  OPTION_KEYS,
  OptionKey,
  PracticeSessionRecord,
  Question,
  QuestionStat,
  StudyDayEntry,
  Subject,
  Topic,
  UnlockedAchievement,
  UserProfile,
} from '../types';
import {
  AVATAR_PRESETS,
  buildCalendarFromSessions,
  computeLevelInfo,
  computePersonalRecords,
  computeStreakFromCalendar,
  createDailyQuestsForDate,
  createDefaultAchievementProgress,
  createDefaultProfile,
  ensureTodayQuests,
  evaluateAchievements,
  getLocalDateKey,
  XP_RULES,
} from '../utils/gamificationEngine';

// Keep V1 storage key for Guest/offline mode so existing offline user data is preserved
export const STORAGE_KEY = 'tram_luyen_nhanh_kien_thuc_data_v1';
const USER_STORAGE_KEY_PREFIX = 'tram_luyen_nhanh_kien_thuc_data_user_';

export function getStorageKeyForScope(uid?: string | null): string {
  const cleanUid = typeof uid === 'string' ? uid.trim() : '';
  return cleanUid ? `${USER_STORAGE_KEY_PREFIX}${cleanUid}` : STORAGE_KEY;
}

export function hasScopedAppData(uid?: string | null): boolean {
  try {
    return localStorage.getItem(getStorageKeyForScope(uid)) !== null;
  } catch {
    return false;
  }
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidOptionKey(value: unknown): value is OptionKey {
  return typeof value === 'string' && (OPTION_KEYS as readonly string[]).includes(value);
}

function sanitizeIso(value: unknown, fallback: string): string {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) {
    return value;
  }
  return fallback;
}

function normalizeSubject(raw: unknown): Subject | null {
  if (!isObject(raw)) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
  if (!id || !name) return null;
  const now = new Date().toISOString();
  return {
    id,
    name,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    createdAt: sanitizeIso(raw.createdAt, now),
    updatedAt: sanitizeIso(raw.updatedAt, now),
  };
}

function normalizeTopic(raw: unknown, validSubjectIds: Set<string>): Topic | null {
  if (!isObject(raw)) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
  const subjectId =
    typeof raw.subjectId === 'string' && raw.subjectId.trim() ? raw.subjectId.trim() : '';
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
  if (!id || !subjectId || !name || !validSubjectIds.has(subjectId)) return null;
  const now = new Date().toISOString();
  return {
    id,
    subjectId,
    name,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    createdAt: sanitizeIso(raw.createdAt, now),
    updatedAt: sanitizeIso(raw.updatedAt, now),
  };
}

function normalizeQuestion(raw: unknown, validTopicIds: Set<string>): Question | null {
  if (!isObject(raw)) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
  const topicId = typeof raw.topicId === 'string' && raw.topicId.trim() ? raw.topicId.trim() : '';
  const content = typeof raw.content === 'string' && raw.content.trim() ? raw.content.trim() : '';
  if (!id || !topicId || !content || !validTopicIds.has(topicId)) return null;
  if (!isObject(raw.options)) return null;

  const optA = typeof raw.options.A === 'string' ? raw.options.A.trim() : '';
  const optB = typeof raw.options.B === 'string' ? raw.options.B.trim() : '';
  const optC = typeof raw.options.C === 'string' ? raw.options.C.trim() : '';
  const optD = typeof raw.options.D === 'string' ? raw.options.D.trim() : '';
  if (!optA || !optB || !optC || !optD) return null;
  if (!isValidOptionKey(raw.correctAnswer)) return null;

  const now = new Date().toISOString();
  return {
    id,
    topicId,
    content,
    options: { A: optA, B: optB, C: optC, D: optD },
    correctAnswer: raw.correctAnswer,
    explanation: typeof raw.explanation === 'string' ? raw.explanation.trim() : '',
    createdAt: sanitizeIso(raw.createdAt, now),
    updatedAt: sanitizeIso(raw.updatedAt, now),
  };
}

function normalizeStats(
  raw: unknown,
  validQuestionIds: Set<string>
): Record<string, QuestionStat> {
  const result: Record<string, QuestionStat> = {};
  if (!isObject(raw)) return result;

  for (const [key, entry] of Object.entries(raw)) {
    if (!validQuestionIds.has(key) || !isObject(entry)) continue;
    const totalAttempts =
      typeof entry.totalAttempts === 'number' && entry.totalAttempts >= 0
        ? Math.floor(entry.totalAttempts)
        : 0;
    const wrongCount =
      typeof entry.wrongCount === 'number' && entry.wrongCount >= 0
        ? Math.floor(entry.wrongCount)
        : 0;
    const correctCount =
      typeof entry.correctCount === 'number' && entry.correctCount >= 0
        ? Math.floor(entry.correctCount)
        : 0;
    const consecutiveCorrect =
      typeof entry.consecutiveCorrect === 'number' && entry.consecutiveCorrect >= 0
        ? Math.floor(entry.consecutiveCorrect)
        : 0;

    result[key] = {
      questionId: key,
      totalAttempts,
      wrongCount,
      correctCount,
      consecutiveCorrect,
      lastPracticedAt: typeof entry.lastPracticedAt === 'string' ? entry.lastPracticedAt : null,
      lastCorrectAt: typeof entry.lastCorrectAt === 'string' ? entry.lastCorrectAt : null,
      lastWrongAt: typeof entry.lastWrongAt === 'string' ? entry.lastWrongAt : null,
      needsReview:
        typeof entry.needsReview === 'boolean'
          ? entry.needsReview
          : wrongCount > 0 && consecutiveCorrect < 3,
    };
  }
  return result;
}

function normalizeSettings(raw: unknown): AppSettings {
  const defaults: AppSettings = {
    defaultQuestionCount: 10,
    defaultTimeLimit: 0,
  };
  if (!isObject(raw)) return defaults;

  const validCounts = [5, 10, 15, 'all'];
  const validTimes = [0, 180, 300, 600];

  return {
    defaultQuestionCount: validCounts.includes(raw.defaultQuestionCount as number | string)
      ? (raw.defaultQuestionCount as AppSettings['defaultQuestionCount'])
      : defaults.defaultQuestionCount,
    defaultTimeLimit: validTimes.includes(raw.defaultTimeLimit as number)
      ? (raw.defaultTimeLimit as AppSettings['defaultTimeLimit'])
      : defaults.defaultTimeLimit,
  };
}

function normalizeSessionHistory(raw: unknown): PracticeSessionRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: PracticeSessionRecord[] = [];
  for (const item of raw) {
    if (!isObject(item)) continue;
    if (typeof item.id !== 'string' || typeof item.topicId !== 'string') continue;
    if (typeof item.totalQuestions !== 'number' || typeof item.accuracy !== 'number') continue;

    valid.push({
      id: item.id,
      topicId: item.topicId,
      topicName: typeof item.topicName === 'string' ? item.topicName : 'Chủ đề',
      subjectName: typeof item.subjectName === 'string' ? item.subjectName : 'Môn học',
      mode:
        item.mode === 'normal' ||
        item.mode === 'wrong_only' ||
        item.mode === 'mixed' ||
        item.mode === 'retry_wrong'
          ? item.mode
          : 'normal',
      totalQuestions: item.totalQuestions,
      answeredCount: typeof item.answeredCount === 'number' ? item.answeredCount : 0,
      correctCount: typeof item.correctCount === 'number' ? item.correctCount : 0,
      wrongCount: typeof item.wrongCount === 'number' ? item.wrongCount : 0,
      unansweredCount: typeof item.unansweredCount === 'number' ? item.unansweredCount : 0,
      accuracy: item.accuracy,
      timeLimitSeconds: typeof item.timeLimitSeconds === 'number' ? item.timeLimitSeconds : 0,
      timeSpentSeconds: typeof item.timeSpentSeconds === 'number' ? item.timeSpentSeconds : 0,
      timedOut: Boolean(item.timedOut),
      completedAt: sanitizeIso(item.completedAt, new Date().toISOString()),
      questionResults: Array.isArray(item.questionResults)
        ? (item.questionResults as PracticeSessionRecord['questionResults'])
        : [],
      xpEarned: typeof item.xpEarned === 'number' && item.xpEarned >= 0 ? Math.floor(item.xpEarned) : 0,
      maxCombo: typeof item.maxCombo === 'number' && item.maxCombo >= 0 ? Math.floor(item.maxCombo) : 0,
      newlyUnlockedAchievementIds: Array.isArray(item.newlyUnlockedAchievementIds)
        ? item.newlyUnlockedAchievementIds.filter((x): x is string => typeof x === 'string')
        : undefined,
      newRecordLabels: Array.isArray(item.newRecordLabels)
        ? item.newRecordLabels.filter((x): x is string => typeof x === 'string')
        : undefined,
    });
  }
  return valid;
}

function normalizeProfile(raw: unknown): UserProfile {
  const defaults = createDefaultProfile();
  if (!isObject(raw)) return defaults;
  const validAvatarIds = new Set<string>(AVATAR_PRESETS.map((a) => a.id));
  const avatarId =
    typeof raw.avatarId === 'string' && validAvatarIds.has(raw.avatarId)
      ? (raw.avatarId as AvatarId)
      : defaults.avatarId;
  const displayName =
    typeof raw.displayName === 'string' && raw.displayName.trim()
      ? raw.displayName.trim().slice(0, 40)
      : defaults.displayName;

  return {
    displayName,
    avatarId,
    createdAt: sanitizeIso(raw.createdAt, defaults.createdAt),
  };
}

function normalizeStudyCalendar(
  raw: unknown,
  sessions: PracticeSessionRecord[]
): Record<string, StudyDayEntry> {
  const derived = buildCalendarFromSessions(sessions);
  if (!isObject(raw)) return derived;

  const calendar: Record<string, StudyDayEntry> = { ...derived };
  for (const [dateKey, entry] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !isObject(entry)) continue;
    calendar[dateKey] = {
      date: dateKey,
      sessionsCount:
        typeof entry.sessionsCount === 'number' && entry.sessionsCount >= 0
          ? Math.floor(entry.sessionsCount)
          : derived[dateKey]?.sessionsCount ?? 0,
      questionsAnswered:
        typeof entry.questionsAnswered === 'number' && entry.questionsAnswered >= 0
          ? Math.floor(entry.questionsAnswered)
          : derived[dateKey]?.questionsAnswered ?? 0,
      xpEarned:
        typeof entry.xpEarned === 'number' && entry.xpEarned >= 0
          ? Math.floor(entry.xpEarned)
          : derived[dateKey]?.xpEarned ?? 0,
      studySeconds:
        typeof entry.studySeconds === 'number' && entry.studySeconds >= 0
          ? Math.floor(entry.studySeconds)
          : derived[dateKey]?.studySeconds ?? 0,
    };
  }
  return calendar;
}

function normalizeAchievements(raw: unknown): Record<string, UnlockedAchievement> {
  const result: Record<string, UnlockedAchievement> = {};
  if (!isObject(raw)) return result;
  const now = new Date().toISOString();
  for (const [id, entry] of Object.entries(raw)) {
    if (!isObject(entry)) continue;
    result[id] = {
      id,
      unlockedAt: sanitizeIso(entry.unlockedAt, now),
    };
  }
  return result;
}

function normalizeAchievementProgress(raw: unknown): AchievementProgressCounters {
  const defaults = createDefaultAchievementProgress();
  if (!isObject(raw)) return defaults;
  return {
    userCreatedTopicsCount:
      typeof raw.userCreatedTopicsCount === 'number' && raw.userCreatedTopicsCount >= 0
        ? Math.floor(raw.userCreatedTopicsCount)
        : 0,
    userCreatedQuestionsCount:
      typeof raw.userCreatedQuestionsCount === 'number' && raw.userCreatedQuestionsCount >= 0
        ? Math.floor(raw.userCreatedQuestionsCount)
        : 0,
    fixedMistakesCount:
      typeof raw.fixedMistakesCount === 'number' && raw.fixedMistakesCount >= 0
        ? Math.floor(raw.fixedMistakesCount)
        : 0,
    conqueredTopicIds: Array.isArray(raw.conqueredTopicIds)
      ? Array.from(new Set(raw.conqueredTopicIds.filter((x): x is string => typeof x === 'string')))
      : [],
  };
}

function normalizeDailyQuests(raw: unknown): DailyQuestsState {
  const todayKey = getLocalDateKey();
  const fresh = createDailyQuestsForDate(todayKey);
  if (!isObject(raw) || raw.date !== todayKey || !Array.isArray(raw.quests)) {
    return fresh;
  }

  const byId = new Map<string, Record<string, unknown>>();
  for (const q of raw.quests) {
    if (isObject(q) && typeof q.id === 'string') {
      byId.set(q.id, q);
    }
  }

  const normalizedQuests: DailyQuestItem[] = fresh.quests.map((template) => {
    const saved = byId.get(template.id);
    if (!saved) return template;
    const progress =
      typeof saved.progress === 'number' && saved.progress >= 0
        ? Math.min(template.target, Math.floor(saved.progress))
        : 0;
    const completed = Boolean(saved.completed) || progress >= template.target;
    const rewardClaimed = Boolean(saved.rewardClaimed);
    return {
      ...template,
      progress,
      completed,
      rewardClaimed,
      completedAt: typeof saved.completedAt === 'string' ? saved.completedAt : null,
    };
  });

  return { date: todayKey, quests: normalizedQuests };
}

/**
 * Normalizes and migrates V1 or V2 data into a complete, valid V2 AppData object.
 */
export function normalizeAppData(raw: unknown): AppData | null {
  if (!isObject(raw)) return null;
  if (!Array.isArray(raw.subjects) || !Array.isArray(raw.topics) || !Array.isArray(raw.questions)) {
    return null;
  }

  const subjects: Subject[] = [];
  const subjectIdSet = new Set<string>();
  for (const s of raw.subjects) {
    const normalized = normalizeSubject(s);
    if (normalized && !subjectIdSet.has(normalized.id)) {
      subjects.push(normalized);
      subjectIdSet.add(normalized.id);
    }
  }

  const topics: Topic[] = [];
  const topicIdSet = new Set<string>();
  for (const t of raw.topics) {
    const normalized = normalizeTopic(t, subjectIdSet);
    if (normalized && !topicIdSet.has(normalized.id)) {
      topics.push(normalized);
      topicIdSet.add(normalized.id);
    }
  }

  const questions: Question[] = [];
  const questionIdSet = new Set<string>();
  for (const q of raw.questions) {
    const normalized = normalizeQuestion(q, topicIdSet);
    if (normalized && !questionIdSet.has(normalized.id)) {
      questions.push(normalized);
      questionIdSet.add(normalized.id);
    }
  }

  const questionStats = normalizeStats(raw.questionStats, questionIdSet);
  const sessionHistory = normalizeSessionHistory(raw.sessionHistory);
  const appSettings = normalizeSettings(raw.appSettings);
  const profile = normalizeProfile(raw.profile);
  const studyCalendar = normalizeStudyCalendar(raw.studyCalendar, sessionHistory);
  const streak = computeStreakFromCalendar(studyCalendar);

  // V1 -> V2 XP migration: if xp is absent (V1 data), backfill modestly from real V1 stats/sessions
  let xp = typeof raw.xp === 'number' && raw.xp >= 0 ? Math.floor(raw.xp) : 0;
  const isV1Migration = raw.xp === undefined && (sessionHistory.length > 0 || Object.keys(questionStats).length > 0);
  if (isV1Migration) {
    let migratedXp = 0;
    for (const stat of Object.values(questionStats)) {
      migratedXp += stat.correctCount * XP_RULES.CORRECT_ANSWER + stat.wrongCount * XP_RULES.WRONG_ANSWER;
    }
    migratedXp += sessionHistory.length * XP_RULES.SESSION_COMPLETE_NORMAL;
    xp = migratedXp;
  }

  const levelInfo = computeLevelInfo(xp);
  const achievementProgress = normalizeAchievementProgress(raw.achievementProgress);
  const rawAchievements = normalizeAchievements(raw.achievements);

  // Silently grant already-earned badges during V1 -> V2 migration without re-triggering popups
  const { nextAchievements } = evaluateAchievements({
    sessionHistory,
    questionStats,
    streak,
    achievementProgress,
    achievements: rawAchievements,
  });

  const dailyQuests = ensureTodayQuests(normalizeDailyQuests(raw.dailyQuests));
  const personalRecords = computePersonalRecords(
    sessionHistory,
    streak,
    isObject(raw.personalRecords)
      ? {
          bestSessionCorrect:
            typeof raw.personalRecords.bestSessionCorrect === 'number'
              ? raw.personalRecords.bestSessionCorrect
              : 0,
          longestSessionSeconds:
            typeof raw.personalRecords.longestSessionSeconds === 'number'
              ? raw.personalRecords.longestSessionSeconds
              : 0,
          longestStreak:
            typeof raw.personalRecords.longestStreak === 'number'
              ? raw.personalRecords.longestStreak
              : 0,
          highestAccuracy:
            typeof raw.personalRecords.highestAccuracy === 'number'
              ? raw.personalRecords.highestAccuracy
              : 0,
          bestCombo:
            typeof raw.personalRecords.bestCombo === 'number'
              ? raw.personalRecords.bestCombo
              : 0,
        }
      : undefined
  );

  return {
    version: DATA_SCHEMA_VERSION,
    subjects,
    topics,
    questions,
    questionStats,
    sessionHistory,
    appSettings,
    profile,
    xp,
    level: levelInfo.level,
    streak,
    studyCalendar,
    achievements: nextAchievements,
    achievementProgress,
    dailyQuests,
    personalRecords,
  };
}

export interface LoadDataResult {
  data: AppData;
  recoveredFromError: boolean;
  isFirstRun: boolean;
  migratedFromV1: boolean;
}

export function loadAppData(uid?: string | null, preferredDisplayName?: string | null): LoadDataResult {
  const storageKey = getStorageKeyForScope(uid);
  const buildFreshSample = (): AppData => {
    const sample = createSampleData();
    const cleanName = preferredDisplayName?.trim().slice(0, 40);
    if (cleanName) {
      return {
        ...sample,
        profile: {
          ...sample.profile,
          displayName: cleanName,
        },
      };
    }
    return sample;
  };

  try {
    const rawString = localStorage.getItem(storageKey);
    if (!rawString) {
      const sample = buildFreshSample();
      saveAppData(sample, uid);
      return {
        data: sample,
        recoveredFromError: false,
        isFirstRun: true,
        migratedFromV1: false,
      };
    }

    const parsed: unknown = JSON.parse(rawString);
    const wasV1 = isObject(parsed) && (parsed.version === 1 || parsed.version === undefined);
    const normalized = normalizeAppData(parsed);

    if (!normalized) {
      const sample = buildFreshSample();
      saveAppData(sample, uid);
      return {
        data: sample,
        recoveredFromError: true,
        isFirstRun: false,
        migratedFromV1: false,
      };
    }

    if (wasV1) {
      saveAppData(normalized, uid);
    }

    return {
      data: normalized,
      recoveredFromError: false,
      isFirstRun: false,
      migratedFromV1: wasV1,
    };
  } catch {
    const sample = buildFreshSample();
    try {
      saveAppData(sample, uid);
    } catch {
      // Ignore storage quota errors during fallback
    }
    return {
      data: sample,
      recoveredFromError: true,
      isFirstRun: false,
      migratedFromV1: false,
    };
  }
}

export function saveAppData(data: AppData, uid?: string | null): boolean {
  try {
    const payload: AppData = {
      ...data,
      version: DATA_SCHEMA_VERSION,
    };
    localStorage.setItem(getStorageKeyForScope(uid), JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function getStorageByteSize(uid?: string | null): number {
  try {
    const raw = localStorage.getItem(getStorageKeyForScope(uid)) ?? '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export function createEmptyAppData(): AppData {
  return {
    version: DATA_SCHEMA_VERSION,
    subjects: [],
    topics: [],
    questions: [],
    questionStats: {},
    sessionHistory: [],
    appSettings: {
      defaultQuestionCount: 10,
      defaultTimeLimit: 0,
    },
    profile: createDefaultProfile(),
    xp: 0,
    level: 1,
    streak: { current: 0, longest: 0, lastStudyDate: null },
    studyCalendar: {},
    achievements: {},
    achievementProgress: createDefaultAchievementProgress(),
    dailyQuests: createDailyQuestsForDate(),
    personalRecords: {
      bestSessionCorrect: 0,
      longestSessionSeconds: 0,
      longestStreak: 0,
      highestAccuracy: 0,
      bestCombo: 0,
    },
  };
}

export function buildExportPayload(
  data: AppData,
  scope: ExportScope,
  targetId?: string
): ExportPayload {
  const exportedAt = new Date().toISOString();

  if (scope === 'subject' && targetId) {
    const subjects = data.subjects.filter((s) => s.id === targetId);
    const topics = data.topics.filter((t) => t.subjectId === targetId);
    const topicIds = new Set(topics.map((t) => t.id));
    const questions = data.questions.filter((q) => topicIds.has(q.topicId));
    const questionIds = new Set(questions.map((q) => q.id));
    const questionStats: Record<string, QuestionStat> = {};
    for (const [qid, stat] of Object.entries(data.questionStats)) {
      if (questionIds.has(qid)) questionStats[qid] = stat;
    }

    return {
      app: 'tram-luyen-nhanh-kien-thuc',
      version: DATA_SCHEMA_VERSION,
      scope: 'subject',
      exportedAt,
      data: { subjects, topics, questions, questionStats },
    };
  }

  if (scope === 'topic' && targetId) {
    const topics = data.topics.filter((t) => t.id === targetId);
    const subjectIds = new Set(topics.map((t) => t.subjectId));
    const subjects = data.subjects.filter((s) => subjectIds.has(s.id));
    const questions = data.questions.filter((q) => q.topicId === targetId);
    const questionIds = new Set(questions.map((q) => q.id));
    const questionStats: Record<string, QuestionStat> = {};
    for (const [qid, stat] of Object.entries(data.questionStats)) {
      if (questionIds.has(qid)) questionStats[qid] = stat;
    }

    return {
      app: 'tram-luyen-nhanh-kien-thuc',
      version: DATA_SCHEMA_VERSION,
      scope: 'topic',
      exportedAt,
      data: { subjects, topics, questions, questionStats },
    };
  }

  return {
    app: 'tram-luyen-nhanh-kien-thuc',
    version: DATA_SCHEMA_VERSION,
    scope: 'all',
    exportedAt,
    data: {
      subjects: data.subjects,
      topics: data.topics,
      questions: data.questions,
      questionStats: data.questionStats,
      sessionHistory: data.sessionHistory,
      appSettings: data.appSettings,
      profile: data.profile,
      xp: data.xp,
      level: data.level,
      streak: data.streak,
      studyCalendar: data.studyCalendar,
      achievements: data.achievements,
      achievementProgress: data.achievementProgress,
      dailyQuests: data.dailyQuests,
      personalRecords: data.personalRecords,
    },
  };
}

export function triggerJsonDownload(payload: ExportPayload, filename: string): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export interface ParsedImportResult {
  valid: boolean;
  error?: string;
  normalized?: AppData;
  summary?: {
    version: number;
    subjectCount: number;
    topicCount: number;
    questionCount: number;
    sessionCount: number;
    xp: number;
    achievementCount: number;
    scope: ExportScope;
  };
}

export function parseAndValidateImportJson(rawText: string): ParsedImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      error: 'Tệp không đúng định dạng JSON. Vui lòng kiểm tra lại tệp đã chọn.',
    };
  }

  if (!isObject(parsed)) {
    return {
      valid: false,
      error: 'Cấu trúc tệp JSON không hợp lệ (phải là đối tượng JSON).',
    };
  }

  const version =
    typeof parsed.version === 'number' && parsed.version >= 1 ? parsed.version : 1;
  if (version > DATA_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Tệp dữ liệu thuộc phiên bản v${version}, cao hơn phiên bản ứng dụng hiện tại (v${DATA_SCHEMA_VERSION}).`,
    };
  }

  let candidate: unknown = parsed;
  let scope: ExportScope = 'all';

  if (isObject(parsed.data)) {
    candidate = parsed.data;
    if (parsed.scope === 'subject' || parsed.scope === 'topic' || parsed.scope === 'all') {
      scope = parsed.scope;
    }
  }

  if (!isObject(candidate)) {
    return {
      valid: false,
      error: 'Thiếu trường dữ liệu (subjects, topics, questions) trong tệp JSON.',
    };
  }

  if (
    !Array.isArray(candidate.subjects) ||
    !Array.isArray(candidate.topics) ||
    !Array.isArray(candidate.questions)
  ) {
    return {
      valid: false,
      error:
        'Tệp JSON phải chứa đầy đủ danh sách môn học (subjects), chủ đề (topics) và câu hỏi (questions).',
    };
  }

  const normalized = normalizeAppData(candidate);
  if (!normalized) {
    return {
      valid: false,
      error: 'Dữ liệu bên trong tệp JSON không hợp lệ hoặc bị hỏng.',
    };
  }

  if (
    normalized.subjects.length === 0 &&
    normalized.topics.length === 0 &&
    normalized.questions.length === 0
  ) {
    return {
      valid: false,
      error:
        'Không tìm thấy môn học, chủ đề hoặc câu hỏi hợp lệ nào trong tệp (kiểm tra lại cấu trúc 4 đáp án A, B, C, D và đáp án đúng).',
    };
  }

  return {
    valid: true,
    normalized,
    summary: {
      version,
      subjectCount: normalized.subjects.length,
      topicCount: normalized.topics.length,
      questionCount: normalized.questions.length,
      sessionCount: normalized.sessionHistory.length,
      xp: normalized.xp,
      achievementCount: Object.keys(normalized.achievements).length,
      scope,
    },
  };
}

/**
 * Merges incoming validated data into current app data without overwriting existing user items,
 * ID collisions, or losing V2 gamification progress.
 */
export function mergeImportedData(current: AppData, incoming: AppData): AppData {
  const subjectIdMap = new Map<string, string>();
  const mergedSubjects = [...current.subjects];
  const existingSubjectIds = new Set(current.subjects.map((s) => s.id));

  for (const s of incoming.subjects) {
    const existingById = current.subjects.find((item) => item.id === s.id);
    const existingByName = current.subjects.find(
      (item) => item.name.trim().toLowerCase() === s.name.trim().toLowerCase()
    );

    if (existingById) {
      subjectIdMap.set(s.id, existingById.id);
    } else if (existingByName) {
      subjectIdMap.set(s.id, existingByName.id);
    } else {
      const safeId = existingSubjectIds.has(s.id) ? generateId('sub') : s.id;
      existingSubjectIds.add(safeId);
      subjectIdMap.set(s.id, safeId);
      mergedSubjects.push({ ...s, id: safeId });
    }
  }

  const topicIdMap = new Map<string, string>();
  const mergedTopics = [...current.topics];
  const existingTopicIds = new Set(current.topics.map((t) => t.id));

  for (const t of incoming.topics) {
    const mappedSubjectId = subjectIdMap.get(t.subjectId) ?? t.subjectId;
    const existingById = current.topics.find((item) => item.id === t.id);
    const existingByNameAndSubject = current.topics.find(
      (item) =>
        item.subjectId === mappedSubjectId &&
        item.name.trim().toLowerCase() === t.name.trim().toLowerCase()
    );

    if (existingById) {
      topicIdMap.set(t.id, existingById.id);
    } else if (existingByNameAndSubject) {
      topicIdMap.set(t.id, existingByNameAndSubject.id);
    } else {
      const safeId = existingTopicIds.has(t.id) ? generateId('top') : t.id;
      existingTopicIds.add(safeId);
      topicIdMap.set(t.id, safeId);
      mergedTopics.push({ ...t, id: safeId, subjectId: mappedSubjectId });
    }
  }

  const mergedQuestions = [...current.questions];
  const existingQuestionIds = new Set(current.questions.map((q) => q.id));
  const mergedStats: Record<string, QuestionStat> = { ...current.questionStats };

  for (const q of incoming.questions) {
    const mappedTopicId = topicIdMap.get(q.topicId) ?? q.topicId;
    const duplicate = mergedQuestions.find(
      (item) =>
        item.topicId === mappedTopicId &&
        item.content.trim().toLowerCase() === q.content.trim().toLowerCase()
    );
    if (duplicate) continue;

    const safeId = existingQuestionIds.has(q.id) ? generateId('q') : q.id;
    existingQuestionIds.add(safeId);
    mergedQuestions.push({ ...q, id: safeId, topicId: mappedTopicId });

    if (incoming.questionStats[q.id] && !mergedStats[safeId]) {
      mergedStats[safeId] = {
        ...incoming.questionStats[q.id],
        questionId: safeId,
      };
    }
  }

  const existingSessionIds = new Set(current.sessionHistory.map((s) => s.id));
  const mergedSessions = [...current.sessionHistory];
  for (const session of incoming.sessionHistory) {
    if (!existingSessionIds.has(session.id)) {
      mergedSessions.push(session);
      existingSessionIds.add(session.id);
    }
  }
  mergedSessions.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));

  // Merge study calendar entries gently without duplicating already-present dates
  const mergedCalendar: Record<string, StudyDayEntry> = { ...current.studyCalendar };
  for (const [dateKey, entry] of Object.entries(incoming.studyCalendar)) {
    if (!mergedCalendar[dateKey]) {
      mergedCalendar[dateKey] = entry;
    }
  }
  const mergedStreak = computeStreakFromCalendar(mergedCalendar);
  const mergedXp = Math.max(current.xp, incoming.xp);
  const mergedLevel = computeLevelInfo(mergedXp).level;
  const mergedAchievements: Record<string, UnlockedAchievement> = {
    ...incoming.achievements,
    ...current.achievements,
  };
  const mergedProgress: AchievementProgressCounters = {
    userCreatedTopicsCount: Math.max(
      current.achievementProgress.userCreatedTopicsCount,
      incoming.achievementProgress.userCreatedTopicsCount
    ),
    userCreatedQuestionsCount: Math.max(
      current.achievementProgress.userCreatedQuestionsCount,
      incoming.achievementProgress.userCreatedQuestionsCount
    ),
    fixedMistakesCount: Math.max(
      current.achievementProgress.fixedMistakesCount,
      incoming.achievementProgress.fixedMistakesCount
    ),
    conqueredTopicIds: Array.from(
      new Set([
        ...current.achievementProgress.conqueredTopicIds,
        ...incoming.achievementProgress.conqueredTopicIds,
      ])
    ),
  };

  return {
    version: DATA_SCHEMA_VERSION,
    subjects: mergedSubjects,
    topics: mergedTopics,
    questions: mergedQuestions,
    questionStats: mergedStats,
    sessionHistory: mergedSessions,
    appSettings: current.appSettings,
    profile: current.profile,
    xp: mergedXp,
    level: mergedLevel,
    streak: mergedStreak,
    studyCalendar: mergedCalendar,
    achievements: mergedAchievements,
    achievementProgress: mergedProgress,
    dailyQuests: ensureTodayQuests(current.dailyQuests),
    personalRecords: computePersonalRecords(mergedSessions, mergedStreak, current.personalRecords),
  };
}
