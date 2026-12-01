import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  User,
} from 'firebase/auth';
import { createSampleData } from '../data/sampleData';
import { auth } from '../services/firebase';
import {
  clearAndReseedCloudData,
  cloudCreateQuestion,
  cloudCreateSession,
  cloudCreateSubject,
  cloudCreateTopic,
  cloudDeleteQuestion,
  cloudDeleteSubjectCascade,
  cloudDeleteTopicCascade,
  cloudSyncUserAccount,
  cloudUpdateQuestionContent,
  cloudUpdateQuestionStats,
  cloudUpdateSubject,
  cloudUpdateTopic,
  loadUserCloudData,
  seedFullUserCloudData,
} from '../services/firestoreSync';
import {
  buildExportPayload,
  createEmptyAppData,
  generateId,
  hasScopedAppData,
  loadAppData,
  mergeImportedData,
  saveAppData,
  triggerJsonDownload,
} from '../services/storage';
import {
  AchievementDefinition,
  AppData,
  AppSettings,
  AvatarId,
  ExportScope,
  LevelUpEvent,
  OptionKey,
  PracticeSessionRecord,
  Question,
  QuestionOptions,
  Subject,
  ToastMessage,
  ToastType,
  Topic,
} from '../types';
import {
  applyQuestIncrements,
  calculateSessionCompletionBonusXp,
  computeLevelInfo,
  computePersonalRecords,
  computeStreakFromCalendar,
  ensureTodayQuests,
  evaluateAchievements,
  getLocalDateKey,
  XP_RULES,
} from '../utils/gamificationEngine';
import { applyAnswerToStat } from '../utils/practiceEngine';

export interface QuestionInput {
  topicId: string;
  content: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  explanation: string;
}

export interface AnswerXpFeedback {
  baseXp: number;
  streakBonusXp: number;
  questBonusXp: number;
  totalXpGained: number;
}

export type CloudSyncStatus = 'guest' | 'syncing' | 'synced' | 'unverified' | 'error';

export function useAppStore() {
  const [initResult] = useState(() => loadAppData());
  const [data, setData] = useState<AppData>(initResult.data);
  const dataRef = useRef<AppData>(initResult.data);
  dataRef.current = data;

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('guest');
  const authUserRef = useRef<User | null>(null);
  const activeScopeUidRef = useRef<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const hydrationPromiseRef = useRef<Promise<void> | null>(null);
  const quotaNotifiedRef = useRef(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null);
  const [recentBadgeUnlock, setRecentBadgeUnlock] = useState<AchievementDefinition | null>(null);

  const pushToast = useCallback((type: ToastType, message: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissLevelUp = useCallback(() => {
    setLevelUpEvent(null);
  }, []);

  const dismissBadgeBanner = useCallback(() => {
    setRecentBadgeUnlock(null);
  }, []);

  useEffect(() => {
    if (initResult.recoveredFromError) {
      pushToast(
        'info',
        'Dữ liệu lưu trữ trước đó bị lỗi định dạng nên hệ thống đã khôi phục bộ dữ liệu mẫu.'
      );
    } else if (initResult.migratedFromV1) {
      pushToast(
        'success',
        'Đã nâng cấp dữ liệu học tập lên phiên bản V2. Toàn bộ câu hỏi và lịch sử V1 đều được giữ nguyên!'
      );
    }
  }, [initResult.recoveredFromError, initResult.migratedFromV1, pushToast]);

  const createFreshAccountStarter = useCallback((user: User): AppData => {
    const sample = createSampleData();
    const cleanName = user.displayName?.trim().slice(0, 40);
    if (!cleanName) return sample;
    return {
      ...sample,
      profile: {
        ...sample.profile,
        displayName: cleanName,
      },
    };
  }, []);

  const persistNext = useCallback(
    (next: AppData, scopeOverride?: string | null) => {
      const targetScope =
        scopeOverride !== undefined ? scopeOverride : activeScopeUidRef.current;
      dataRef.current = next;
      setData(next);
      const saved = saveAppData(next, targetScope);
      if (!saved) {
        pushToast('error', 'Không thể lưu dữ liệu vào bộ nhớ trình duyệt (LocalStorage).');
      }
    },
    [pushToast]
  );

  const getVerifiedUser = useCallback((): User | null => {
    const u = authUserRef.current;
    return u && u.emailVerified ? u : null;
  }, []);

  const handleCloudError = useCallback(
    (err: unknown) => {
      setCloudSyncStatus('error');
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Quota exceeded') || msg.includes('Free daily')) {
        if (!quotaNotifiedRef.current) {
          quotaNotifiedRef.current = true;
          pushToast(
            'error',
            'Đã đạt giới hạn lượt truy cập miễn phí hôm nay trên Firebase. Dữ liệu vẫn được lưu an toàn cục bộ.'
          );
        }
      }
    },
    [pushToast]
  );

  const runCloudMutation = useCallback(
    (task: (user: User) => Promise<void>) => {
      const user = getVerifiedUser();
      if (!user) return;
      const targetUid = user.uid;
      const pendingHydration = hydrationPromiseRef.current;

      const execute = async () => {
        if (pendingHydration) {
          await pendingHydration.catch(() => undefined);
        }
        if (authUserRef.current?.uid !== targetUid) return;
        await task(user);
      };

      void execute()
        .then(() => {
          if (authUserRef.current?.uid === targetUid) {
            setCloudSyncStatus((prev) => (prev === 'error' ? 'synced' : prev));
          }
        })
        .catch((err) => {
          if (authUserRef.current?.uid === targetUid) {
            handleCloudError(err);
          }
        });
    },
    [getVerifiedUser, handleCloudError]
  );

  const hydrateOrSeedCloudForUser = useCallback(
    async (user: User, showSuccessToast = false) => {
      const targetUid = user.uid;
      const hadOwnScopedCache = hasScopedAppData(targetUid);
      const ownScopedSnapshot = hadOwnScopedCache
        ? loadAppData(targetUid, user.displayName).data
        : null;

      setCloudSyncStatus('syncing');
      try {
        const cloudData = await loadUserCloudData(user);
        // Guard against stale async completion if user switched or signed out
        if (authUserRef.current?.uid !== targetUid) return;

        if (cloudData) {
          activeScopeUidRef.current = targetUid;
          persistNext(cloudData, targetUid);
          setCloudSyncStatus('synced');
          if (showSuccessToast) {
            pushToast('success', 'Đã đồng bộ thư viện riêng của tài khoản.');
          }
        } else {
          // Brand-new cloud account: use ONLY this account's own local cache (if created while unverified)
          // or a fresh independent starter library — NEVER copy another account's or guest's library!
          const seededData = ownScopedSnapshot ?? createFreshAccountStarter(user);
          activeScopeUidRef.current = targetUid;
          persistNext(seededData, targetUid);
          await seedFullUserCloudData(user, seededData);
          if (authUserRef.current?.uid !== targetUid) return;
          setCloudSyncStatus('synced');
          if (showSuccessToast) {
            pushToast('success', 'Đã khởi tạo thư viện riêng trên đám mây cho tài khoản của bạn.');
          }
        }
      } catch (err) {
        if (authUserRef.current?.uid === targetUid) {
          handleCloudError(err);
        }
      }
    },
    [createFreshAccountStarter, persistNext, pushToast, handleCloudError]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const prevUid = authUserRef.current?.uid ?? null;
      authUserRef.current = user;
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        syncedUidRef.current = null;
        hydrationPromiseRef.current = null;
        setCloudSyncStatus('guest');
        if (activeScopeUidRef.current !== null) {
          activeScopeUidRef.current = null;
          const guestData = loadAppData(null).data;
          dataRef.current = guestData;
          setData(guestData);
        }
        return;
      }

      if (!user.emailVerified) {
        syncedUidRef.current = null;
        hydrationPromiseRef.current = null;
        setCloudSyncStatus('unverified');
        if (activeScopeUidRef.current !== user.uid) {
          activeScopeUidRef.current = user.uid;
          const userLocalData = loadAppData(user.uid, user.displayName).data;
          dataRef.current = userLocalData;
          setData(userLocalData);
        }
        return;
      }

      // Immediately isolate UI state to this verified user before cloud fetch completes
      if (activeScopeUidRef.current !== user.uid) {
        activeScopeUidRef.current = user.uid;
        const immediateData = hasScopedAppData(user.uid)
          ? loadAppData(user.uid, user.displayName).data
          : createFreshAccountStarter(user);
        dataRef.current = immediateData;
        setData(immediateData);
      }

      if (syncedUidRef.current !== user.uid) {
        syncedUidRef.current = user.uid;
        const switchedBetweenAccounts = prevUid !== null && prevUid !== user.uid;
        const promise = hydrateOrSeedCloudForUser(user, switchedBetweenAccounts);
        hydrationPromiseRef.current = promise;
      }
    });

    return () => unsubscribe();
  }, [createFreshAccountStarter, hydrateOrSeedCloudForUser]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      authUserRef.current = null;
      activeScopeUidRef.current = null;
      syncedUidRef.current = null;
      hydrationPromiseRef.current = null;
      const guestData = loadAppData(null).data;
      dataRef.current = guestData;
      setData(guestData);
      setAuthUser(null);
      setCloudSyncStatus('guest');
      pushToast('info', 'Đã đăng xuất và chuyển về thư viện cục bộ trên trình duyệt.');
    } catch {
      pushToast('error', 'Không thể đăng xuất lúc này. Vui lòng thử lại.');
    }
  }, [pushToast]);

  const resendVerificationEmail = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await sendEmailVerification(user);
      pushToast(
        'success',
        'Đã gửi lại email xác minh. Vui lòng kiểm tra hộp thư đến hoặc thư mục Spam.'
      );
    } catch {
      pushToast(
        'error',
        'Chưa thể gửi lại email xác minh lúc này. Vui lòng đợi ít phút rồi thử lại.'
      );
    }
  }, [pushToast]);

  const recheckEmailVerification = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser;
      authUserRef.current = refreshed;
      setAuthUser(refreshed);
      if (refreshed && refreshed.emailVerified) {
        activeScopeUidRef.current = refreshed.uid;
        syncedUidRef.current = refreshed.uid;
        const promise = hydrateOrSeedCloudForUser(refreshed, true);
        hydrationPromiseRef.current = promise;
        await promise;
      } else {
        setCloudSyncStatus('unverified');
        pushToast(
          'info',
          'Email vẫn chưa được xác minh. Hãy mở liên kết trong hộp thư rồi nhấn kiểm tra lại.'
        );
      }
    } catch {
      pushToast('error', 'Không thể kiểm tra trạng thái xác minh email. Vui lòng thử lại.');
    }
  }, [hydrateOrSeedCloudForUser, pushToast]);

  const manualCloudSync = useCallback(async () => {
    const user = getVerifiedUser();
    if (!user) return;
    setCloudSyncStatus('syncing');
    try {
      await clearAndReseedCloudData(user, dataRef.current);
      setCloudSyncStatus('synced');
      pushToast('success', 'Đã đồng bộ toàn bộ dữ liệu lên đám mây.');
    } catch (err) {
      handleCloudError(err);
      pushToast('error', 'Đồng bộ thất bại. Dữ liệu vẫn được lưu an toàn cục bộ.');
    }
  }, [getVerifiedUser, handleCloudError, pushToast]);

  // Helper to apply gamification side-effects (level-up, achievement unlock notifications)
  const triggerCelebrations = useCallback(
    (
      prevLevel: number,
      nextXp: number,
      newlyUnlocked: AchievementDefinition[],
      newlyCompletedQuests: Array<{ title: string; xpReward: number }>
    ) => {
      const nextLevelInfo = computeLevelInfo(nextXp);
      if (nextLevelInfo.level > prevLevel) {
        setLevelUpEvent({
          previousLevel: prevLevel,
          newLevel: nextLevelInfo.level,
          newTitle: nextLevelInfo.title,
          totalXp: nextXp,
        });
      }

      if (newlyCompletedQuests.length > 0) {
        for (const q of newlyCompletedQuests) {
          pushToast('success', `Hoàn thành nhiệm vụ "${q.title}" (+${q.xpReward} XP)`);
        }
      }

      if (newlyUnlocked.length > 0) {
        setRecentBadgeUnlock(newlyUnlocked[0]);
        for (const badge of newlyUnlocked) {
          pushToast('success', `Mở khóa huy hiệu mới: ${badge.title}`);
        }
      }
    },
    [pushToast]
  );

  // --- PROFILE ---
  const updateProfile = useCallback(
    (displayName: string, avatarId: AvatarId) => {
      const cleanName = displayName.trim().slice(0, 40);
      if (!cleanName) return;
      const prev = dataRef.current;
      const next: AppData = {
        ...prev,
        profile: {
          ...prev.profile,
          displayName: cleanName,
          avatarId,
        },
      };
      persistNext(next);
      runCloudMutation((user) => cloudSyncUserAccount(user, next));
      pushToast('success', 'Đã cập nhật hồ sơ cá nhân.');
    },
    [persistNext, pushToast, runCloudMutation]
  );

  // --- SUBJECTS ---
  const addSubject = useCallback(
    (name: string, description: string): Subject | null => {
      const cleanName = name.trim();
      if (!cleanName) return null;
      const now = new Date().toISOString();
      const subject: Subject = {
        id: generateId('sub'),
        name: cleanName,
        description: description.trim(),
        createdAt: now,
        updatedAt: now,
      };
      const prev = dataRef.current;
      persistNext({
        ...prev,
        subjects: [...prev.subjects, subject],
      });
      runCloudMutation((user) => cloudCreateSubject(user.uid, subject));
      pushToast('success', `Đã tạo môn học "${cleanName}".`);
      return subject;
    },
    [persistNext, pushToast, runCloudMutation]
  );

  const updateSubject = useCallback(
    (id: string, name: string, description: string) => {
      const cleanName = name.trim();
      if (!cleanName) return;
      const now = new Date().toISOString();
      const prev = dataRef.current;
      const cleanDesc = description.trim();
      persistNext({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === id
            ? { ...s, name: cleanName, description: cleanDesc, updatedAt: now }
            : s
        ),
      });
      runCloudMutation((user) => cloudUpdateSubject(user.uid, id, cleanName, cleanDesc));
      pushToast('success', `Đã cập nhật môn học "${cleanName}".`);
    },
    [persistNext, pushToast, runCloudMutation]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      const removedTopicIds = new Set(
        prev.topics.filter((t) => t.subjectId === id).map((t) => t.id)
      );
      const removedQuestionIds = new Set(
        prev.questions.filter((q) => removedTopicIds.has(q.topicId)).map((q) => q.id)
      );
      const nextStats = { ...prev.questionStats };
      for (const qid of removedQuestionIds) {
        delete nextStats[qid];
      }
      persistNext({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        topics: prev.topics.filter((t) => t.subjectId !== id),
        questions: prev.questions.filter((q) => !removedTopicIds.has(q.topicId)),
        questionStats: nextStats,
      });
      runCloudMutation((user) =>
        cloudDeleteSubjectCascade(
          user.uid,
          id,
          Array.from(removedTopicIds),
          Array.from(removedQuestionIds)
        )
      );
      pushToast('success', 'Đã xóa môn học và các chủ đề liên quan.');
    },
    [persistNext, pushToast, runCloudMutation]
  );

  // --- TOPICS ---
  const addTopic = useCallback(
    (subjectId: string, name: string, description: string): Topic | null => {
      const cleanName = name.trim();
      if (!cleanName || !subjectId) return null;
      const now = new Date().toISOString();
      const topic: Topic = {
        id: generateId('top'),
        subjectId,
        name: cleanName,
        description: description.trim(),
        createdAt: now,
        updatedAt: now,
      };

      const prev = dataRef.current;
      const nextProgress = {
        ...prev.achievementProgress,
        userCreatedTopicsCount: prev.achievementProgress.userCreatedTopicsCount + 1,
      };

      const { nextAchievements, newlyUnlocked } = evaluateAchievements(
        {
          sessionHistory: prev.sessionHistory,
          questionStats: prev.questionStats,
          streak: prev.streak,
          achievementProgress: nextProgress,
          achievements: prev.achievements,
        },
        now
      );

      const next: AppData = {
        ...prev,
        topics: [topic, ...prev.topics],
        achievementProgress: nextProgress,
        achievements: nextAchievements,
      };
      persistNext(next);
      runCloudMutation(async (user) => {
        await cloudCreateTopic(user.uid, topic);
        await cloudSyncUserAccount(user, next);
      });

      pushToast('success', `Đã tạo chủ đề "${cleanName}".`);
      if (newlyUnlocked.length > 0) {
        triggerCelebrations(prev.level, prev.xp, newlyUnlocked, []);
      }
      return topic;
    },
    [persistNext, pushToast, triggerCelebrations, runCloudMutation]
  );

  const updateTopic = useCallback(
    (id: string, subjectId: string, name: string, description: string) => {
      const cleanName = name.trim();
      if (!cleanName || !subjectId) return;
      const now = new Date().toISOString();
      const prev = dataRef.current;
      const cleanDesc = description.trim();
      persistNext({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === id
            ? { ...t, subjectId, name: cleanName, description: cleanDesc, updatedAt: now }
            : t
        ),
      });
      runCloudMutation((user) => cloudUpdateTopic(user.uid, id, subjectId, cleanName, cleanDesc));
      pushToast('success', `Đã cập nhật chủ đề "${cleanName}".`);
    },
    [persistNext, pushToast, runCloudMutation]
  );

  const deleteTopic = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      const removedQuestionIds = new Set(
        prev.questions.filter((q) => q.topicId === id).map((q) => q.id)
      );
      const nextStats = { ...prev.questionStats };
      for (const qid of removedQuestionIds) {
        delete nextStats[qid];
      }
      persistNext({
        ...prev,
        topics: prev.topics.filter((t) => t.id !== id),
        questions: prev.questions.filter((q) => q.topicId !== id),
        questionStats: nextStats,
      });
      runCloudMutation((user) =>
        cloudDeleteTopicCascade(user.uid, id, Array.from(removedQuestionIds))
      );
      pushToast('success', 'Đã xóa chủ đề và toàn bộ câu hỏi trong chủ đề.');
    },
    [persistNext, pushToast, runCloudMutation]
  );

  // --- QUESTIONS ---
  const addQuestion = useCallback(
    (input: QuestionInput): Question => {
      const now = new Date().toISOString();
      const question: Question = {
        id: generateId('q'),
        topicId: input.topicId,
        content: input.content.trim(),
        options: {
          A: input.options.A.trim(),
          B: input.options.B.trim(),
          C: input.options.C.trim(),
          D: input.options.D.trim(),
        },
        correctAnswer: input.correctAnswer,
        explanation: input.explanation.trim(),
        createdAt: now,
        updatedAt: now,
      };

      const prev = dataRef.current;
      const nextProgress = {
        ...prev.achievementProgress,
        userCreatedQuestionsCount: prev.achievementProgress.userCreatedQuestionsCount + 1,
      };

      const { nextAchievements, newlyUnlocked } = evaluateAchievements(
        {
          sessionHistory: prev.sessionHistory,
          questionStats: prev.questionStats,
          streak: prev.streak,
          achievementProgress: nextProgress,
          achievements: prev.achievements,
        },
        now
      );

      const next: AppData = {
        ...prev,
        questions: [...prev.questions, question],
        topics: prev.topics.map((t) =>
          t.id === input.topicId ? { ...t, updatedAt: now } : t
        ),
        achievementProgress: nextProgress,
        achievements: nextAchievements,
      };
      persistNext(next);
      runCloudMutation(async (user) => {
        await cloudCreateQuestion(user.uid, question);
        await cloudSyncUserAccount(user, next);
      });

      pushToast('success', 'Đã thêm câu hỏi mới.');
      if (newlyUnlocked.length > 0) {
        triggerCelebrations(prev.level, prev.xp, newlyUnlocked, []);
      }
      return question;
    },
    [persistNext, pushToast, triggerCelebrations, runCloudMutation]
  );

  const addQuestionsBatch = useCallback(
    (inputs: QuestionInput[]): Question[] => {
      if (inputs.length === 0) return [];
      const now = new Date().toISOString();
      const created: Question[] = inputs.map((input) => ({
        id: generateId('q'),
        topicId: input.topicId,
        content: input.content.trim(),
        options: {
          A: input.options.A.trim(),
          B: input.options.B.trim(),
          C: input.options.C.trim(),
          D: input.options.D.trim(),
        },
        correctAnswer: input.correctAnswer,
        explanation: input.explanation.trim(),
        createdAt: now,
        updatedAt: now,
      }));

      const affectedTopicIds = new Set(created.map((q) => q.topicId));
      const prev = dataRef.current;
      const nextProgress = {
        ...prev.achievementProgress,
        userCreatedQuestionsCount:
          prev.achievementProgress.userCreatedQuestionsCount + created.length,
      };

      const { nextAchievements, newlyUnlocked } = evaluateAchievements(
        {
          sessionHistory: prev.sessionHistory,
          questionStats: prev.questionStats,
          streak: prev.streak,
          achievementProgress: nextProgress,
          achievements: prev.achievements,
        },
        now
      );

      const next: AppData = {
        ...prev,
        questions: [...prev.questions, ...created],
        topics: prev.topics.map((t) =>
          affectedTopicIds.has(t.id) ? { ...t, updatedAt: now } : t
        ),
        achievementProgress: nextProgress,
        achievements: nextAchievements,
      };

      persistNext(next);
      runCloudMutation(async (user) => {
        await Promise.all(created.map((q) => cloudCreateQuestion(user.uid, q)));
        await cloudSyncUserAccount(user, next);
      });

      pushToast('success', `Đã lưu ${created.length} câu hỏi AI vào chủ đề.`);
      if (newlyUnlocked.length > 0) {
        triggerCelebrations(prev.level, prev.xp, newlyUnlocked, []);
      }
      return created;
    },
    [persistNext, pushToast, triggerCelebrations, runCloudMutation]
  );

  const updateQuestion = useCallback(
    (id: string, input: QuestionInput) => {
      const now = new Date().toISOString();
      const prev = dataRef.current;
      let updatedQuestion: Question | null = null;
      const nextQuestions = prev.questions.map((q) => {
        if (q.id !== id) return q;
        updatedQuestion = {
          ...q,
          topicId: input.topicId,
          content: input.content.trim(),
          options: {
            A: input.options.A.trim(),
            B: input.options.B.trim(),
            C: input.options.C.trim(),
            D: input.options.D.trim(),
          },
          correctAnswer: input.correctAnswer,
          explanation: input.explanation.trim(),
          updatedAt: now,
        };
        return updatedQuestion;
      });
      persistNext({
        ...prev,
        questions: nextQuestions,
        topics: prev.topics.map((t) =>
          t.id === input.topicId ? { ...t, updatedAt: now } : t
        ),
      });
      if (updatedQuestion) {
        const snapshot = updatedQuestion;
        runCloudMutation((user) => cloudUpdateQuestionContent(user.uid, snapshot));
      }
      pushToast('success', 'Đã lưu chỉnh sửa câu hỏi.');
    },
    [persistNext, pushToast, runCloudMutation]
  );

  const deleteQuestion = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      const prev = dataRef.current;
      const target = prev.questions.find((q) => q.id === id);
      const nextStats = { ...prev.questionStats };
      delete nextStats[id];
      persistNext({
        ...prev,
        questions: prev.questions.filter((q) => q.id !== id),
        questionStats: nextStats,
        topics: target
          ? prev.topics.map((t) => (t.id === target.topicId ? { ...t, updatedAt: now } : t))
          : prev.topics,
      });
      runCloudMutation((user) => cloudDeleteQuestion(user.uid, id));
      pushToast('success', 'Đã xóa câu hỏi.');
    },
    [persistNext, pushToast, runCloudMutation]
  );

  // --- PRACTICE RECORDING (V2 XP, COMBO BONUS, QUESTS, ACHIEVEMENTS) ---
  const recordQuestionAnswer = useCallback(
    (questionId: string, isCorrect: boolean, comboAfterAnswer: number): AnswerXpFeedback => {
      const now = new Date().toISOString();
      const prev = dataRef.current;
      const prevStat = prev.questionStats[questionId];
      const wasPreviouslyWrong = (prevStat?.wrongCount ?? 0) > 0;

      const updatedStat = applyAnswerToStat(prevStat, questionId, isCorrect, now);
      const nextStats = {
        ...prev.questionStats,
        [questionId]: updatedStat,
      };

      // XP rules: +10 correct, +2 wrong, +10 every 5 consecutive correct answers
      const baseXp = isCorrect ? XP_RULES.CORRECT_ANSWER : XP_RULES.WRONG_ANSWER;
      const streakBonusXp =
        isCorrect && comboAfterAnswer > 0 && comboAfterAnswer % 5 === 0
          ? XP_RULES.STREAK_5_CORRECT_BONUS
          : 0;

      // Daily quests progress for answering a question
      const questResult = applyQuestIncrements(
        prev.dailyQuests,
        {
          dq_answer_5: 1,
          dq_correct_3: isCorrect ? 1 : 0,
          dq_review_wrong_3: wasPreviouslyWrong ? 1 : 0,
        },
        now
      );

      const totalXpGained = baseXp + streakBonusXp + questResult.rewardXpGained;
      const nextXp = prev.xp + totalXpGained;
      const nextLevel = computeLevelInfo(nextXp).level;

      const nextProgress = {
        ...prev.achievementProgress,
        fixedMistakesCount:
          prev.achievementProgress.fixedMistakesCount +
          (wasPreviouslyWrong && isCorrect ? 1 : 0),
      };

      const { nextAchievements, newlyUnlocked } = evaluateAchievements(
        {
          sessionHistory: prev.sessionHistory,
          questionStats: nextStats,
          streak: prev.streak,
          achievementProgress: nextProgress,
          achievements: prev.achievements,
        },
        now
      );

      const next: AppData = {
        ...prev,
        questionStats: nextStats,
        xp: nextXp,
        level: nextLevel,
        dailyQuests: questResult.nextState,
        achievementProgress: nextProgress,
        achievements: nextAchievements,
      };
      persistNext(next);
      runCloudMutation(async (user) => {
        await Promise.all([
          cloudUpdateQuestionStats(user.uid, questionId, updatedStat),
          cloudSyncUserAccount(user, next),
        ]);
      });

      triggerCelebrations(prev.level, nextXp, newlyUnlocked, questResult.newlyCompleted);

      return {
        baseXp,
        streakBonusXp,
        questBonusXp: questResult.rewardXpGained,
        totalXpGained,
      };
    },
    [persistNext, triggerCelebrations, runCloudMutation]
  );

  const recordSessionCompleted = useCallback(
    (
      rawSession: PracticeSessionRecord,
      questionXpEarnedInSession: number,
      maxCombo: number
    ): PracticeSessionRecord => {
      const now = rawSession.completedAt || new Date().toISOString();
      const todayKey = getLocalDateKey(new Date(now));
      const prev = dataRef.current;

      // 1. Session completion bonus XP (+15 normal/mixed, +20 wrong_only/retry_wrong, +10 for >=10 questions)
      const bonus = calculateSessionCompletionBonusXp(
        rawSession.mode,
        rawSession.totalQuestions
      );

      // 2. Daily quests for completing a session & accumulating study time
      const questResult = applyQuestIncrements(
        prev.dailyQuests,
        {
          dq_session_1: 1,
          dq_time_5m: Math.max(0, rawSession.timeSpentSeconds),
        },
        now
      );

      const sessionCompletionXp = bonus.totalBonusXp + questResult.rewardXpGained;
      const totalSessionXpDisplay = questionXpEarnedInSession + sessionCompletionXp;
      const nextXp = prev.xp + sessionCompletionXp;
      const nextLevel = computeLevelInfo(nextXp).level;

      // 3. Update study calendar (local date key, max 1 streak day per calendar day)
      const prevDay = prev.studyCalendar[todayKey] ?? {
        date: todayKey,
        sessionsCount: 0,
        questionsAnswered: 0,
        xpEarned: 0,
        studySeconds: 0,
      };
      const nextCalendar = {
        ...prev.studyCalendar,
        [todayKey]: {
          date: todayKey,
          sessionsCount: prevDay.sessionsCount + 1,
          questionsAnswered: prevDay.questionsAnswered + rawSession.answeredCount,
          xpEarned: prevDay.xpEarned + totalSessionXpDisplay,
          studySeconds: prevDay.studySeconds + rawSession.timeSpentSeconds,
        },
      };
      const nextStreak = computeStreakFromCalendar(nextCalendar, todayKey);

      // 4. Check conquered topic (completed all questions in the topic with >= 80% accuracy)
      const topicTotalQuestions = prev.questions.filter(
        (q) => q.topicId === rawSession.topicId
      ).length;
      const conqueredThisTopic =
        topicTotalQuestions > 0 &&
        rawSession.totalQuestions >= topicTotalQuestions &&
        rawSession.accuracy >= 80;

      const nextConqueredIds = conqueredThisTopic
        ? Array.from(new Set([...prev.achievementProgress.conqueredTopicIds, rawSession.topicId]))
        : prev.achievementProgress.conqueredTopicIds;

      const nextProgress = {
        ...prev.achievementProgress,
        conqueredTopicIds: nextConqueredIds,
      };

      // 5. Detect newly broken personal records (only after at least 1 prior session or meaningful value)
      const hadPriorSessions = prev.sessionHistory.length > 0;
      const newRecordLabels: string[] = [];
      if (hadPriorSessions) {
        if (rawSession.correctCount > prev.personalRecords.bestSessionCorrect) {
          newRecordLabels.push(`Kỷ lục số câu đúng mới: ${rawSession.correctCount} câu`);
        }
        if (
          rawSession.accuracy > prev.personalRecords.highestAccuracy &&
          rawSession.totalQuestions > 0
        ) {
          newRecordLabels.push(`Tỷ lệ chính xác cao nhất mới: ${rawSession.accuracy}%`);
        }
        if (maxCombo >= 3 && maxCombo > prev.personalRecords.bestCombo) {
          newRecordLabels.push(`Combo dài nhất mới: x${maxCombo}`);
        }
        if (nextStreak.longest > prev.personalRecords.longestStreak && nextStreak.longest >= 2) {
          newRecordLabels.push(`Chuỗi ngày học dài nhất: ${nextStreak.longest} ngày`);
        }
      }

      // 6. Evaluate achievements with this completed session included
      const tempRecord: PracticeSessionRecord = {
        ...rawSession,
        xpEarned: totalSessionXpDisplay,
        maxCombo,
        newRecordLabels,
      };
      const nextHistory = [tempRecord, ...prev.sessionHistory];

      const { nextAchievements, newlyUnlocked } = evaluateAchievements(
        {
          sessionHistory: nextHistory,
          questionStats: prev.questionStats,
          streak: nextStreak,
          achievementProgress: nextProgress,
          achievements: prev.achievements,
        },
        now
      );

      const finalRecord: PracticeSessionRecord = {
        ...tempRecord,
        newlyUnlockedAchievementIds: newlyUnlocked.map((b) => b.id),
      };
      const finalHistory = [finalRecord, ...prev.sessionHistory];

      const nextPersonalRecords = computePersonalRecords(
        finalHistory,
        nextStreak,
        prev.personalRecords
      );

      const next: AppData = {
        ...prev,
        xp: nextXp,
        level: nextLevel,
        streak: nextStreak,
        studyCalendar: nextCalendar,
        dailyQuests: questResult.nextState,
        achievementProgress: nextProgress,
        achievements: nextAchievements,
        sessionHistory: finalHistory,
        personalRecords: nextPersonalRecords,
      };
      persistNext(next);
      runCloudMutation(async (user) => {
        await Promise.all([
          cloudCreateSession(user.uid, finalRecord),
          cloudSyncUserAccount(user, next),
        ]);
      });

      triggerCelebrations(prev.level, nextXp, newlyUnlocked, questResult.newlyCompleted);

      return finalRecord;
    },
    [persistNext, triggerCelebrations, runCloudMutation]
  );

  // Ensure daily quests reset automatically when date rolls over
  const refreshDailyQuestsIfNeeded = useCallback(() => {
    const prev = dataRef.current;
    const todayKey = getLocalDateKey();
    if (prev.dailyQuests.date !== todayKey) {
      const next: AppData = {
        ...prev,
        dailyQuests: ensureTodayQuests(prev.dailyQuests, todayKey),
        streak: computeStreakFromCalendar(prev.studyCalendar, todayKey),
      };
      persistNext(next);
      runCloudMutation((user) => cloudSyncUserAccount(user, next));
    }
  }, [persistNext, runCloudMutation]);

  // --- SETTINGS & DATA MANAGEMENT ---
  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      const prev = dataRef.current;
      const next: AppData = {
        ...prev,
        appSettings: {
          ...prev.appSettings,
          ...partial,
        },
      };
      persistNext(next);
      runCloudMutation((user) => cloudSyncUserAccount(user, next));
      pushToast('success', 'Đã cập nhật cài đặt luyện tập mặc định.');
    },
    [persistNext, pushToast, runCloudMutation]
  );

  const exportData = useCallback(
    (scope: ExportScope, targetId?: string, label?: string) => {
      const prev = dataRef.current;
      const payload = buildExportPayload(prev, scope, targetId);
      const safeSlug = (label ?? scope)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const dateStr = getLocalDateKey();
      triggerJsonDownload(payload, `tram-luyen-nhanh-v2-${safeSlug || scope}-${dateStr}.json`);
      pushToast('success', 'Đã xuất tệp JSON thành công.');
    },
    [pushToast]
  );

  const importData = useCallback(
    (incoming: AppData, mode: 'merge' | 'replace') => {
      const prev = dataRef.current;
      const next = mode === 'replace' ? incoming : mergeImportedData(prev, incoming);
      persistNext(next);
      runCloudMutation((user) => clearAndReseedCloudData(user, next));
      pushToast(
        'success',
        mode === 'replace'
          ? 'Đã thay thế toàn bộ dữ liệu từ tệp JSON.'
          : 'Đã nhập thêm dữ liệu từ tệp JSON.'
      );
    },
    [persistNext, pushToast, runCloudMutation]
  );

  const restoreSampleData = useCallback(
    (mode: 'merge' | 'reset') => {
      const sample = createSampleData();
      const prev = dataRef.current;
      const next = mode === 'reset' ? sample : mergeImportedData(prev, sample);
      persistNext(next);
      runCloudMutation((user) => clearAndReseedCloudData(user, next));
      pushToast(
        'success',
        mode === 'reset'
          ? 'Đã đặt lại ứng dụng về bộ dữ liệu mẫu ban đầu.'
          : 'Đã khôi phục các bộ câu hỏi mẫu mà vẫn giữ dữ liệu của bạn.'
      );
    },
    [persistNext, pushToast, runCloudMutation]
  );

  const clearAllData = useCallback(() => {
    const empty = createEmptyAppData();
    persistNext(empty);
    runCloudMutation((user) => clearAndReseedCloudData(user, empty));
    pushToast('info', 'Đã xóa toàn bộ dữ liệu học tập.');
  }, [persistNext, pushToast, runCloudMutation]);

  return {
    data,
    authUser,
    authReady,
    cloudSyncStatus,
    toasts,
    levelUpEvent,
    recentBadgeUnlock,
    pushToast,
    dismissToast,
    dismissLevelUp,
    dismissBadgeBanner,
    signOutUser,
    resendVerificationEmail,
    recheckEmailVerification,
    manualCloudSync,
    updateProfile,
    addSubject,
    updateSubject,
    deleteSubject,
    addTopic,
    updateTopic,
    deleteTopic,
    addQuestion,
    addQuestionsBatch,
    updateQuestion,
    deleteQuestion,
    recordQuestionAnswer,
    recordSessionCompleted,
    refreshDailyQuestsIfNeeded,
    updateSettings,
    exportData,
    importData,
    restoreSampleData,
    clearAllData,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
