import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DATA_SCHEMA_VERSION } from '../data/sampleData';
import {
  AppData,
  AvatarId,
  PracticeSessionRecord,
  Question,
  QuestionCountOption,
  QuestionStat,
  StudyDayEntry,
  Subject,
  TimeLimitOption,
  Topic,
  UnlockedAchievement,
} from '../types';
import {
  AVATAR_PRESETS,
  computeLevelInfo,
  computePersonalRecords,
  computeStreakFromCalendar,
  createDailyQuestsForDate,
  ensureTodayQuests,
} from '../utils/gamificationEngine';
import { createEmptyStat } from '../utils/practiceEngine';
import { db, handleFirestoreError, OperationType } from './firebase';

// =====================================================
// Defensive Payload Sanitization (Synced to firebase-blueprint.json)
// =====================================================

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const VALID_AVATARS = new Set<string>(AVATAR_PRESETS.map((a) => a.id));
const VALID_TIMES = new Set<number>([0, 180, 300, 600]);
const VALID_COUNTS = new Set<string>(['5', '10', '15', 'all']);

function clampStr(val: string | null | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clampNonEmptyStr(val: string | null | undefined, maxLen: number, fallback: string): string {
  const cleaned = clampStr(val, maxLen);
  return cleaned.length > 0 ? cleaned : fallback.slice(0, maxLen);
}

export function sanitizeDocId(rawId: string, fallbackPrefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (cleaned.length >= 1 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now().toString(36)}`;
}

function sanitizeAvatar(val: string): AvatarId {
  return VALID_AVATARS.has(val) ? (val as AvatarId) : 'scholar';
}

function sanitizeDefaultCount(val: QuestionCountOption): string {
  const str = String(val);
  return VALID_COUNTS.has(str) ? str : '10';
}

function sanitizeDefaultTime(val: TimeLimitOption): number {
  return VALID_TIMES.has(val) ? val : 0;
}

function clampStudyCalendar(
  calendar: Record<string, StudyDayEntry>
): Record<string, StudyDayEntry> {
  const entries = Object.entries(calendar)
    .filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 365);
  const result: Record<string, StudyDayEntry> = {};
  for (const [k, v] of entries) {
    result[k] = {
      date: k,
      sessionsCount: Math.max(0, Math.floor(v.sessionsCount || 0)),
      questionsAnswered: Math.max(0, Math.floor(v.questionsAnswered || 0)),
      xpEarned: Math.max(0, Math.floor(v.xpEarned || 0)),
      studySeconds: Math.max(0, Math.floor(v.studySeconds || 0)),
    };
  }
  return result;
}

function clampAchievements(
  achievements: Record<string, UnlockedAchievement>
): Record<string, UnlockedAchievement> {
  const entries = Object.entries(achievements).slice(0, 50);
  const result: Record<string, UnlockedAchievement> = {};
  for (const [k, v] of entries) {
    result[k] = {
      id: clampNonEmptyStr(v.id, 64, k),
      unlockedAt: clampStr(v.unlockedAt, 40) || new Date().toISOString(),
    };
  }
  return result;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && !Number.isNaN(Date.parse(val))) return val;
  return new Date().toISOString();
}

function buildUserAccountPayload(uid: string, email: string, data: AppData) {
  const levelInfo = computeLevelInfo(data.xp);
  const todayQuests = ensureTodayQuests(data.dailyQuests);

  return {
    ownerId: uid,
    email: clampStr(email, 254),
    displayName: clampNonEmptyStr(data.profile.displayName, 40, 'Bạn học chăm chỉ'),
    avatarId: sanitizeAvatar(data.profile.avatarId),
    xp: Math.max(0, Math.min(10000000, Math.floor(data.xp))),
    level: Math.max(1, Math.min(10000, levelInfo.level)),
    streakCurrent: Math.max(0, Math.min(36500, Math.floor(data.streak.current))),
    streakLongest: Math.max(0, Math.min(36500, Math.floor(data.streak.longest))),
    lastStudyDate: clampStr(data.streak.lastStudyDate, 10),
    defaultQuestionCount: sanitizeDefaultCount(data.appSettings.defaultQuestionCount),
    defaultTimeLimit: sanitizeDefaultTime(data.appSettings.defaultTimeLimit),
    userCreatedTopicsCount: Math.max(0, Math.floor(data.achievementProgress.userCreatedTopicsCount)),
    userCreatedQuestionsCount: Math.max(
      0,
      Math.floor(data.achievementProgress.userCreatedQuestionsCount)
    ),
    fixedMistakesCount: Math.max(0, Math.floor(data.achievementProgress.fixedMistakesCount)),
    conqueredTopicIds: data.achievementProgress.conqueredTopicIds
      .map((id) => sanitizeDocId(id, 'top'))
      .slice(0, 200),
    bestSessionCorrect: Math.max(0, Math.floor(data.personalRecords.bestSessionCorrect)),
    longestSessionSeconds: Math.max(0, Math.floor(data.personalRecords.longestSessionSeconds)),
    highestAccuracy: Math.max(0, Math.min(100, Math.floor(data.personalRecords.highestAccuracy))),
    bestCombo: Math.max(0, Math.floor(data.personalRecords.bestCombo)),
    studyCalendar: clampStudyCalendar(data.studyCalendar),
    achievements: clampAchievements(data.achievements),
    dailyQuestsDate: clampStr(todayQuests.date, 10),
    dailyQuests: todayQuests.quests.slice(0, 10),
  };
}

function buildQuestionCreatePayload(
  uid: string,
  question: Question,
  stat?: QuestionStat
) {
  const s = stat ?? createEmptyStat(question.id);
  return {
    ownerId: uid,
    topicId: sanitizeDocId(question.topicId, 'top'),
    content: clampNonEmptyStr(question.content, 1000, 'Câu hỏi'),
    optionA: clampNonEmptyStr(question.options.A, 400, 'Đáp án A'),
    optionB: clampNonEmptyStr(question.options.B, 400, 'Đáp án B'),
    optionC: clampNonEmptyStr(question.options.C, 400, 'Đáp án C'),
    optionD: clampNonEmptyStr(question.options.D, 400, 'Đáp án D'),
    correctAnswer: question.correctAnswer,
    explanation: clampStr(question.explanation, 1000),
    totalAttempts: Math.max(0, Math.floor(s.totalAttempts)),
    wrongCount: Math.max(0, Math.floor(s.wrongCount)),
    correctCount: Math.max(0, Math.floor(s.correctCount)),
    consecutiveCorrect: Math.max(0, Math.floor(s.consecutiveCorrect)),
    lastPracticedAt: clampStr(s.lastPracticedAt, 40),
    lastCorrectAt: clampStr(s.lastCorrectAt, 40),
    lastWrongAt: clampStr(s.lastWrongAt, 40),
    needsReview: Boolean(s.needsReview),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildSessionCreatePayload(uid: string, session: PracticeSessionRecord) {
  return {
    ownerId: uid,
    topicId: sanitizeDocId(session.topicId, 'top'),
    topicName: clampNonEmptyStr(session.topicName, 160, 'Chủ đề'),
    subjectName: clampNonEmptyStr(session.subjectName, 120, 'Môn học'),
    mode: session.mode,
    totalQuestions: Math.max(0, Math.min(500, Math.floor(session.totalQuestions))),
    answeredCount: Math.max(0, Math.min(500, Math.floor(session.answeredCount))),
    correctCount: Math.max(0, Math.min(500, Math.floor(session.correctCount))),
    wrongCount: Math.max(0, Math.min(500, Math.floor(session.wrongCount))),
    unansweredCount: Math.max(0, Math.min(500, Math.floor(session.unansweredCount))),
    accuracy: Math.max(0, Math.min(100, Math.floor(session.accuracy))),
    timeLimitSeconds: Math.max(0, Math.min(86400, Math.floor(session.timeLimitSeconds))),
    timeSpentSeconds: Math.max(0, Math.min(86400, Math.floor(session.timeSpentSeconds))),
    timedOut: Boolean(session.timedOut),
    xpEarned: Math.max(0, Math.min(100000, Math.floor(session.xpEarned ?? 0))),
    maxCombo: Math.max(0, Math.min(500, Math.floor(session.maxCombo ?? 0))),
    completedAt: clampNonEmptyStr(session.completedAt, 40, new Date().toISOString()),
    questionResults: session.questionResults.slice(0, 200),
    createdAt: serverTimestamp(),
  };
}

// =====================================================
// Cloud Read & Seed Operations
// =====================================================

export async function loadUserCloudData(user: User): Promise<AppData | null> {
  const uid = user.uid;
  const userPath = `users/${uid}`;

  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    return null;
  }

  const uData = userSnap.data();

  const subjectsPath = `users/${uid}/subjects`;
  const topicsPath = `users/${uid}/topics`;
  const questionsPath = `users/${uid}/questions`;
  const sessionsPath = `users/${uid}/sessions`;

  let subjectsSnap;
  let topicsSnap;
  let questionsSnap;
  let sessionsSnap;

  try {
    [subjectsSnap, topicsSnap, questionsSnap, sessionsSnap] = await Promise.all([
      getDocs(query(collection(db, subjectsPath), where('ownerId', '==', uid))),
      getDocs(query(collection(db, topicsPath), where('ownerId', '==', uid))),
      getDocs(query(collection(db, questionsPath), where('ownerId', '==', uid))),
      getDocs(query(collection(db, sessionsPath), where('ownerId', '==', uid))),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/*`);
  }

  const subjects: Subject[] = subjectsSnap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      name: String(raw.name ?? ''),
      description: String(raw.description ?? ''),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    };
  });

  const topics: Topic[] = topicsSnap.docs
    .map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        subjectId: String(raw.subjectId ?? ''),
        name: String(raw.name ?? ''),
        description: String(raw.description ?? ''),
        createdAt: toIsoString(raw.createdAt),
        updatedAt: toIsoString(raw.updatedAt),
      };
    })
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  const questions: Question[] = [];
  const questionStats: Record<string, QuestionStat> = {};

  for (const d of questionsSnap.docs) {
    const raw = d.data();
    questions.push({
      id: d.id,
      topicId: String(raw.topicId ?? ''),
      content: String(raw.content ?? ''),
      options: {
        A: String(raw.optionA ?? ''),
        B: String(raw.optionB ?? ''),
        C: String(raw.optionC ?? ''),
        D: String(raw.optionD ?? ''),
      },
      correctAnswer: (['A', 'B', 'C', 'D'].includes(raw.correctAnswer)
        ? raw.correctAnswer
        : 'A') as Question['correctAnswer'],
      explanation: String(raw.explanation ?? ''),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    });

    const totalAttempts = Number(raw.totalAttempts ?? 0);
    if (totalAttempts > 0 || Number(raw.wrongCount ?? 0) > 0) {
      questionStats[d.id] = {
        questionId: d.id,
        totalAttempts,
        wrongCount: Number(raw.wrongCount ?? 0),
        correctCount: Number(raw.correctCount ?? 0),
        consecutiveCorrect: Number(raw.consecutiveCorrect ?? 0),
        lastPracticedAt: raw.lastPracticedAt ? String(raw.lastPracticedAt) : null,
        lastCorrectAt: raw.lastCorrectAt ? String(raw.lastCorrectAt) : null,
        lastWrongAt: raw.lastWrongAt ? String(raw.lastWrongAt) : null,
        needsReview: Boolean(raw.needsReview),
      };
    }
  }

  const sessionHistory: PracticeSessionRecord[] = sessionsSnap.docs
    .map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        topicId: String(raw.topicId ?? ''),
        topicName: String(raw.topicName ?? 'Chủ đề'),
        subjectName: String(raw.subjectName ?? 'Môn học'),
        mode: raw.mode ?? 'normal',
        totalQuestions: Number(raw.totalQuestions ?? 0),
        answeredCount: Number(raw.answeredCount ?? 0),
        correctCount: Number(raw.correctCount ?? 0),
        wrongCount: Number(raw.wrongCount ?? 0),
        unansweredCount: Number(raw.unansweredCount ?? 0),
        accuracy: Number(raw.accuracy ?? 0),
        timeLimitSeconds: Number(raw.timeLimitSeconds ?? 0),
        timeSpentSeconds: Number(raw.timeSpentSeconds ?? 0),
        timedOut: Boolean(raw.timedOut),
        xpEarned: Number(raw.xpEarned ?? 0),
        maxCombo: Number(raw.maxCombo ?? 0),
        completedAt: String(raw.completedAt ?? toIsoString(raw.createdAt)),
        questionResults: Array.isArray(raw.questionResults) ? raw.questionResults : [],
      } as PracticeSessionRecord;
    })
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));

  const studyCalendar =
    uData.studyCalendar && typeof uData.studyCalendar === 'object'
      ? (uData.studyCalendar as Record<string, StudyDayEntry>)
      : {};
  const streak = computeStreakFromCalendar(studyCalendar);
  const xp = Math.max(0, Number(uData.xp ?? 0));
  const level = computeLevelInfo(xp).level;

  const rawDefaultCount = String(uData.defaultQuestionCount ?? '10');
  const defaultQuestionCount: QuestionCountOption =
    rawDefaultCount === '5'
      ? 5
      : rawDefaultCount === '10'
        ? 10
        : rawDefaultCount === '15'
          ? 15
          : 'all';

  const rawDefaultTime = Number(uData.defaultTimeLimit ?? 0);
  const defaultTimeLimit: TimeLimitOption = VALID_TIMES.has(rawDefaultTime)
    ? (rawDefaultTime as TimeLimitOption)
    : 0;

  const rawQuests =
    typeof uData.dailyQuestsDate === 'string' && Array.isArray(uData.dailyQuests)
      ? { date: uData.dailyQuestsDate, quests: uData.dailyQuests }
      : createDailyQuestsForDate();

  return {
    version: DATA_SCHEMA_VERSION,
    subjects,
    topics,
    questions,
    questionStats,
    sessionHistory,
    appSettings: {
      defaultQuestionCount,
      defaultTimeLimit,
    },
    profile: {
      displayName: clampNonEmptyStr(
        String(uData.displayName ?? user.displayName ?? ''),
        40,
        'Bạn học chăm chỉ'
      ),
      avatarId: sanitizeAvatar(String(uData.avatarId ?? 'scholar')),
      createdAt: toIsoString(uData.createdAt),
    },
    xp,
    level,
    streak,
    studyCalendar,
    achievements:
      uData.achievements && typeof uData.achievements === 'object'
        ? (uData.achievements as Record<string, UnlockedAchievement>)
        : {},
    achievementProgress: {
      userCreatedTopicsCount: Number(uData.userCreatedTopicsCount ?? 0),
      userCreatedQuestionsCount: Number(uData.userCreatedQuestionsCount ?? 0),
      fixedMistakesCount: Number(uData.fixedMistakesCount ?? 0),
      conqueredTopicIds: Array.isArray(uData.conqueredTopicIds) ? uData.conqueredTopicIds : [],
    },
    dailyQuests: ensureTodayQuests(rawQuests),
    personalRecords: computePersonalRecords(sessionHistory, streak, {
      bestSessionCorrect: Number(uData.bestSessionCorrect ?? 0),
      longestSessionSeconds: Number(uData.longestSessionSeconds ?? 0),
      longestStreak: Number(uData.streakLongest ?? 0),
      highestAccuracy: Number(uData.highestAccuracy ?? 0),
      bestCombo: Number(uData.bestCombo ?? 0),
    }),
  };
}

/**
 * Seeds a brand-new cloud account sequentially (User -> Subjects -> Topics -> Questions & Sessions)
 * so every relational exists() check in firestore.rules succeeds cleanly.
 */
export async function seedFullUserCloudData(user: User, data: AppData): Promise<void> {
  const uid = user.uid;
  const email = user.email ?? '';
  const userPath = `users/${uid}`;

  // Layer 1: Create root user account doc
  try {
    const existingSnap = await getDoc(doc(db, 'users', uid));
    const payload = buildUserAccountPayload(uid, email, data);
    if (existingSnap.exists()) {
      const { ownerId: _ownerId, ...mutableFields } = payload;
      await updateDoc(doc(db, 'users', uid), {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Layer 2: Subjects
  const subjectIdMap = new Map<string, string>();
  await Promise.all(
    data.subjects.map(async (subject) => {
      const safeId = sanitizeDocId(subject.id, 'sub');
      subjectIdMap.set(subject.id, safeId);
      const path = `users/${uid}/subjects/${safeId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'subjects', safeId), {
          ownerId: uid,
          name: clampNonEmptyStr(subject.name, 120, 'Môn học'),
          description: clampStr(subject.description, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  // Layer 3: Topics (depends on subjects existing)
  const topicIdMap = new Map<string, string>();
  await Promise.all(
    data.topics.map(async (topic) => {
      const safeId = sanitizeDocId(topic.id, 'top');
      const mappedSubjectId = subjectIdMap.get(topic.subjectId) ?? sanitizeDocId(topic.subjectId, 'sub');
      topicIdMap.set(topic.id, safeId);
      const path = `users/${uid}/topics/${safeId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'topics', safeId), {
          ownerId: uid,
          subjectId: mappedSubjectId,
          name: clampNonEmptyStr(topic.name, 160, 'Chủ đề'),
          description: clampStr(topic.description, 600),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  // Layer 4: Questions & Sessions (depends on topics existing)
  await Promise.all(
    data.questions.map(async (question) => {
      const safeId = sanitizeDocId(question.id, 'q');
      const mappedTopicId = topicIdMap.get(question.topicId) ?? sanitizeDocId(question.topicId, 'top');
      const path = `users/${uid}/questions/${safeId}`;
      try {
        await setDoc(
          doc(db, 'users', uid, 'questions', safeId),
          buildQuestionCreatePayload(uid, { ...question, topicId: mappedTopicId }, data.questionStats[question.id])
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  await Promise.all(
    data.sessionHistory.slice(0, 50).map(async (session) => {
      const safeId = sanitizeDocId(session.id, 'ses');
      const path = `users/${uid}/sessions/${safeId}`;
      try {
        await setDoc(
          doc(db, 'users', uid, 'sessions', safeId),
          buildSessionCreatePayload(uid, session)
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );
}

export async function clearAndReseedCloudData(user: User, data: AppData): Promise<void> {
  const uid = user.uid;
  const subcollections = ['sessions', 'questions', 'topics', 'subjects'] as const;

  for (const sub of subcollections) {
    const colPath = `users/${uid}/${sub}`;
    try {
      const snap = await getDocs(query(collection(db, colPath), where('ownerId', '==', uid)));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, colPath);
    }
  }

  await seedFullUserCloudData(user, data);
}

// =====================================================
// Granular Cloud Sync Mutations
// =====================================================

export async function cloudSyncUserAccount(
  user: User,
  data: AppData
): Promise<void> {
  const uid = user.uid;
  const path = `users/${uid}`;
  const payload = buildUserAccountPayload(uid, user.email ?? '', data);
  const { ownerId: _ownerId, ...mutableFields } = payload;

  try {
    await updateDoc(doc(db, 'users', uid), {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudCreateSubject(uid: string, subject: Subject): Promise<void> {
  const safeId = sanitizeDocId(subject.id, 'sub');
  const path = `users/${uid}/subjects/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'subjects', safeId), {
      ownerId: uid,
      name: clampNonEmptyStr(subject.name, 120, 'Môn học'),
      description: clampStr(subject.description, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateSubject(
  uid: string,
  subjectId: string,
  name: string,
  description: string
): Promise<void> {
  const safeId = sanitizeDocId(subjectId, 'sub');
  const path = `users/${uid}/subjects/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'subjects', safeId), {
      name: clampNonEmptyStr(name, 120, 'Môn học'),
      description: clampStr(description, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteSubjectCascade(
  uid: string,
  subjectId: string,
  removedTopicIds: string[],
  removedQuestionIds: string[]
): Promise<void> {
  try {
    await Promise.all(
      removedQuestionIds.map((qid) =>
        deleteDoc(doc(db, 'users', uid, 'questions', sanitizeDocId(qid, 'q')))
      )
    );
    await Promise.all(
      removedTopicIds.map((tid) =>
        deleteDoc(doc(db, 'users', uid, 'topics', sanitizeDocId(tid, 'top')))
      )
    );
    await deleteDoc(doc(db, 'users', uid, 'subjects', sanitizeDocId(subjectId, 'sub')));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/subjects/${subjectId}`);
  }
}

export async function cloudCreateTopic(uid: string, topic: Topic): Promise<void> {
  const safeId = sanitizeDocId(topic.id, 'top');
  const path = `users/${uid}/topics/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'topics', safeId), {
      ownerId: uid,
      subjectId: sanitizeDocId(topic.subjectId, 'sub'),
      name: clampNonEmptyStr(topic.name, 160, 'Chủ đề'),
      description: clampStr(topic.description, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateTopic(
  uid: string,
  topicId: string,
  subjectId: string,
  name: string,
  description: string
): Promise<void> {
  const safeId = sanitizeDocId(topicId, 'top');
  const path = `users/${uid}/topics/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'topics', safeId), {
      subjectId: sanitizeDocId(subjectId, 'sub'),
      name: clampNonEmptyStr(name, 160, 'Chủ đề'),
      description: clampStr(description, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteTopicCascade(
  uid: string,
  topicId: string,
  removedQuestionIds: string[]
): Promise<void> {
  try {
    await Promise.all(
      removedQuestionIds.map((qid) =>
        deleteDoc(doc(db, 'users', uid, 'questions', sanitizeDocId(qid, 'q')))
      )
    );
    await deleteDoc(doc(db, 'users', uid, 'topics', sanitizeDocId(topicId, 'top')));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/topics/${topicId}`);
  }
}

export async function cloudCreateQuestion(uid: string, question: Question): Promise<void> {
  const safeId = sanitizeDocId(question.id, 'q');
  const path = `users/${uid}/questions/${safeId}`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'questions', safeId),
      buildQuestionCreatePayload(uid, question)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateQuestionContent(
  uid: string,
  question: Question
): Promise<void> {
  const safeId = sanitizeDocId(question.id, 'q');
  const path = `users/${uid}/questions/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'questions', safeId), {
      topicId: sanitizeDocId(question.topicId, 'top'),
      content: clampNonEmptyStr(question.content, 1000, 'Câu hỏi'),
      optionA: clampNonEmptyStr(question.options.A, 400, 'Đáp án A'),
      optionB: clampNonEmptyStr(question.options.B, 400, 'Đáp án B'),
      optionC: clampNonEmptyStr(question.options.C, 400, 'Đáp án C'),
      optionD: clampNonEmptyStr(question.options.D, 400, 'Đáp án D'),
      correctAnswer: question.correctAnswer,
      explanation: clampStr(question.explanation, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateQuestionStats(
  uid: string,
  questionId: string,
  stat: QuestionStat
): Promise<void> {
  const safeId = sanitizeDocId(questionId, 'q');
  const path = `users/${uid}/questions/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'questions', safeId), {
      totalAttempts: Math.max(0, Math.floor(stat.totalAttempts)),
      wrongCount: Math.max(0, Math.floor(stat.wrongCount)),
      correctCount: Math.max(0, Math.floor(stat.correctCount)),
      consecutiveCorrect: Math.max(0, Math.floor(stat.consecutiveCorrect)),
      lastPracticedAt: clampStr(stat.lastPracticedAt, 40),
      lastCorrectAt: clampStr(stat.lastCorrectAt, 40),
      lastWrongAt: clampStr(stat.lastWrongAt, 40),
      needsReview: Boolean(stat.needsReview),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteQuestion(uid: string, questionId: string): Promise<void> {
  const safeId = sanitizeDocId(questionId, 'q');
  const path = `users/${uid}/questions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'questions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudCreateSession(
  uid: string,
  session: PracticeSessionRecord
): Promise<void> {
  const safeId = sanitizeDocId(session.id, 'ses');
  const path = `users/${uid}/sessions/${safeId}`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'sessions', safeId),
      buildSessionCreatePayload(uid, session)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
