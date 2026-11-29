import { createSampleData, DATA_SCHEMA_VERSION } from '../data/sampleData';
import {
  AppData,
  AppSettings,
  ExportPayload,
  ExportScope,
  OPTION_KEYS,
  OptionKey,
  PracticeSessionRecord,
  Question,
  QuestionStat,
  Subject,
  Topic,
} from '../types';

export const STORAGE_KEY = 'tram_luyen_nhanh_kien_thuc_data_v1';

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
    });
  }
  return valid;
}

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

  return {
    version: DATA_SCHEMA_VERSION,
    subjects,
    topics,
    questions,
    questionStats: normalizeStats(raw.questionStats, questionIdSet),
    sessionHistory: normalizeSessionHistory(raw.sessionHistory),
    appSettings: normalizeSettings(raw.appSettings),
  };
}

export interface LoadDataResult {
  data: AppData;
  recoveredFromError: boolean;
  isFirstRun: boolean;
}

export function loadAppData(): LoadDataResult {
  try {
    const rawString = localStorage.getItem(STORAGE_KEY);
    if (!rawString) {
      const sample = createSampleData();
      saveAppData(sample);
      return { data: sample, recoveredFromError: false, isFirstRun: true };
    }

    const parsed: unknown = JSON.parse(rawString);
    const normalized = normalizeAppData(parsed);
    if (!normalized) {
      const sample = createSampleData();
      saveAppData(sample);
      return { data: sample, recoveredFromError: true, isFirstRun: false };
    }

    return { data: normalized, recoveredFromError: false, isFirstRun: false };
  } catch {
    const sample = createSampleData();
    try {
      saveAppData(sample);
    } catch {
      // Ignore storage quota errors during fallback
    }
    return { data: sample, recoveredFromError: true, isFirstRun: false };
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    const payload: AppData = {
      ...data,
      version: DATA_SCHEMA_VERSION,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function getStorageByteSize(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? '';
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
    subjectCount: number;
    topicCount: number;
    questionCount: number;
    sessionCount: number;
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

  // Support both wrapped ExportPayload and direct AppData object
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
      error: 'Tệp JSON phải chứa đầy đủ danh sách môn học (subjects), chủ đề (topics) và câu hỏi (questions).',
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
      subjectCount: normalized.subjects.length,
      topicCount: normalized.topics.length,
      questionCount: normalized.questions.length,
      sessionCount: normalized.sessionHistory.length,
      scope,
    },
  };
}

/**
 * Merges incoming validated data into current app data without overwriting existing user items
 * or creating ID collisions.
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
    // Avoid duplicating exact same question content in the same topic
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

  return {
    version: DATA_SCHEMA_VERSION,
    subjects: mergedSubjects,
    topics: mergedTopics,
    questions: mergedQuestions,
    questionStats: mergedStats,
    sessionHistory: mergedSessions,
    appSettings: current.appSettings,
  };
}
