import { useCallback, useEffect, useState } from 'react';
import { createSampleData } from '../data/sampleData';
import {
  buildExportPayload,
  createEmptyAppData,
  generateId,
  loadAppData,
  mergeImportedData,
  saveAppData,
  triggerJsonDownload,
} from '../services/storage';
import {
  AppData,
  AppSettings,
  ExportScope,
  OptionKey,
  PracticeSessionRecord,
  Question,
  QuestionOptions,
  Subject,
  ToastMessage,
  ToastType,
  Topic,
} from '../types';
import { applyAnswerToStat } from '../utils/practiceEngine';

export interface QuestionInput {
  topicId: string;
  content: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  explanation: string;
}

export function useAppStore() {
  const [initResult] = useState(() => loadAppData());
  const [data, setData] = useState<AppData>(initResult.data);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastType, message: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    if (initResult.recoveredFromError) {
      pushToast(
        'info',
        'Dữ liệu lưu trữ trước đó bị lỗi định dạng nên hệ thống đã khôi phục bộ dữ liệu mẫu.'
      );
    }
  }, [initResult.recoveredFromError, pushToast]);

  const commit = useCallback(
    (updater: (prev: AppData) => AppData) => {
      setData((prev) => {
        const next = updater(prev);
        const saved = saveAppData(next);
        if (!saved) {
          pushToast('error', 'Không thể lưu dữ liệu vào bộ nhớ trình duyệt (LocalStorage).');
        }
        return next;
      });
    },
    [pushToast]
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
      commit((prev) => ({
        ...prev,
        subjects: [...prev.subjects, subject],
      }));
      pushToast('success', `Đã tạo môn học "${cleanName}".`);
      return subject;
    },
    [commit, pushToast]
  );

  const updateSubject = useCallback(
    (id: string, name: string, description: string) => {
      const cleanName = name.trim();
      if (!cleanName) return;
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === id
            ? { ...s, name: cleanName, description: description.trim(), updatedAt: now }
            : s
        ),
      }));
      pushToast('success', `Đã cập nhật môn học "${cleanName}".`);
    },
    [commit, pushToast]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      commit((prev) => {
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
        return {
          ...prev,
          subjects: prev.subjects.filter((s) => s.id !== id),
          topics: prev.topics.filter((t) => t.subjectId !== id),
          questions: prev.questions.filter((q) => !removedTopicIds.has(q.topicId)),
          questionStats: nextStats,
        };
      });
      pushToast('success', 'Đã xóa môn học và các chủ đề liên quan.');
    },
    [commit, pushToast]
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
      commit((prev) => ({
        ...prev,
        topics: [topic, ...prev.topics],
      }));
      pushToast('success', `Đã tạo chủ đề "${cleanName}".`);
      return topic;
    },
    [commit, pushToast]
  );

  const updateTopic = useCallback(
    (id: string, subjectId: string, name: string, description: string) => {
      const cleanName = name.trim();
      if (!cleanName || !subjectId) return;
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === id
            ? { ...t, subjectId, name: cleanName, description: description.trim(), updatedAt: now }
            : t
        ),
      }));
      pushToast('success', `Đã cập nhật chủ đề "${cleanName}".`);
    },
    [commit, pushToast]
  );

  const deleteTopic = useCallback(
    (id: string) => {
      commit((prev) => {
        const removedQuestionIds = new Set(
          prev.questions.filter((q) => q.topicId === id).map((q) => q.id)
        );
        const nextStats = { ...prev.questionStats };
        for (const qid of removedQuestionIds) {
          delete nextStats[qid];
        }
        return {
          ...prev,
          topics: prev.topics.filter((t) => t.id !== id),
          questions: prev.questions.filter((q) => q.topicId !== id),
          questionStats: nextStats,
        };
      });
      pushToast('success', 'Đã xóa chủ đề và toàn bộ câu hỏi trong chủ đề.');
    },
    [commit, pushToast]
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
      commit((prev) => ({
        ...prev,
        questions: [...prev.questions, question],
        topics: prev.topics.map((t) =>
          t.id === input.topicId ? { ...t, updatedAt: now } : t
        ),
      }));
      pushToast('success', 'Đã thêm câu hỏi mới.');
      return question;
    },
    [commit, pushToast]
  );

  const updateQuestion = useCallback(
    (id: string, input: QuestionInput) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === id
            ? {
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
              }
            : q
        ),
        topics: prev.topics.map((t) =>
          t.id === input.topicId ? { ...t, updatedAt: now } : t
        ),
      }));
      pushToast('success', 'Đã lưu chỉnh sửa câu hỏi.');
    },
    [commit, pushToast]
  );

  const deleteQuestion = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const target = prev.questions.find((q) => q.id === id);
        const nextStats = { ...prev.questionStats };
        delete nextStats[id];
        return {
          ...prev,
          questions: prev.questions.filter((q) => q.id !== id),
          questionStats: nextStats,
          topics: target
            ? prev.topics.map((t) => (t.id === target.topicId ? { ...t, updatedAt: now } : t))
            : prev.topics,
        };
      });
      pushToast('success', 'Đã xóa câu hỏi.');
    },
    [commit, pushToast]
  );

  // --- PRACTICE RECORDING ---
  const recordQuestionAnswer = useCallback(
    (questionId: string, isCorrect: boolean) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        questionStats: {
          ...prev.questionStats,
          [questionId]: applyAnswerToStat(
            prev.questionStats[questionId],
            questionId,
            isCorrect,
            now
          ),
        },
      }));
    },
    [commit]
  );

  const recordSessionCompleted = useCallback(
    (session: PracticeSessionRecord) => {
      commit((prev) => ({
        ...prev,
        sessionHistory: [session, ...prev.sessionHistory],
      }));
    },
    [commit]
  );

  // --- SETTINGS & DATA MANAGEMENT ---
  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      commit((prev) => ({
        ...prev,
        appSettings: {
          ...prev.appSettings,
          ...partial,
        },
      }));
      pushToast('success', 'Đã cập nhật cài đặt luyện tập mặc định.');
    },
    [commit, pushToast]
  );

  const exportData = useCallback(
    (scope: ExportScope, targetId?: string, label?: string) => {
      const payload = buildExportPayload(data, scope, targetId);
      const safeSlug = (label ?? scope)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const dateStr = new Date().toISOString().slice(0, 10);
      triggerJsonDownload(payload, `tram-luyen-nhanh-${safeSlug || scope}-${dateStr}.json`);
      pushToast('success', 'Đã xuất tệp JSON thành công.');
    },
    [data, pushToast]
  );

  const importData = useCallback(
    (incoming: AppData, mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        commit(() => incoming);
        pushToast('success', 'Đã thay thế toàn bộ dữ liệu từ tệp JSON.');
      } else {
        commit((prev) => mergeImportedData(prev, incoming));
        pushToast('success', 'Đã nhập thêm dữ liệu từ tệp JSON.');
      }
    },
    [commit, pushToast]
  );

  const restoreSampleData = useCallback(
    (mode: 'merge' | 'reset') => {
      const sample = createSampleData();
      if (mode === 'reset') {
        commit(() => sample);
        pushToast('success', 'Đã đặt lại ứng dụng về bộ dữ liệu mẫu ban đầu.');
      } else {
        commit((prev) => mergeImportedData(prev, sample));
        pushToast('success', 'Đã khôi phục các bộ câu hỏi mẫu mà vẫn giữ dữ liệu của bạn.');
      }
    },
    [commit, pushToast]
  );

  const clearAllData = useCallback(() => {
    commit(() => createEmptyAppData());
    pushToast('info', 'Đã xóa toàn bộ dữ liệu học tập khỏi trình duyệt.');
  }, [commit, pushToast]);

  return {
    data,
    toasts,
    pushToast,
    dismissToast,
    addSubject,
    updateSubject,
    deleteSubject,
    addTopic,
    updateTopic,
    deleteTopic,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    recordQuestionAnswer,
    recordSessionCompleted,
    updateSettings,
    exportData,
    importData,
    restoreSampleData,
    clearAllData,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
