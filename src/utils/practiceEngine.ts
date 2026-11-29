import {
  PracticeConfig,
  PracticeMode,
  Question,
  QuestionMasteryStatus,
  QuestionStat,
} from '../types';

export function createEmptyStat(questionId: string): QuestionStat {
  return {
    questionId,
    totalAttempts: 0,
    wrongCount: 0,
    correctCount: 0,
    consecutiveCorrect: 0,
    lastPracticedAt: null,
    lastCorrectAt: null,
    lastWrongAt: null,
    needsReview: false,
  };
}

/**
 * Computes mastery status of a single question based on real LocalStorage attempt history.
 */
export function getQuestionMasteryStatus(stat?: QuestionStat): QuestionMasteryStatus {
  if (!stat || stat.totalAttempts === 0) {
    return 'unpracticed';
  }
  if (stat.wrongCount === 0 && stat.correctCount > 0) {
    return 'mastered';
  }
  if (stat.consecutiveCorrect >= 3) {
    return 'mastered';
  }
  if (stat.consecutiveCorrect === 2) {
    return 'improving';
  }
  return 'needs_review';
}

export function getMasteryLabel(status: QuestionMasteryStatus): string {
  switch (status) {
    case 'unpracticed':
      return 'Chưa luyện';
    case 'needs_review':
      return 'Cần ôn tập';
    case 'improving':
      return 'Đang cải thiện';
    case 'mastered':
      return 'Đã nắm vững';
  }
}

/**
 * Records an attempt on a question without erasing prior mistake history.
 * A question previously missed is only marked no longer needing urgent review
 * after answering it correctly 3 times in a row.
 */
export function applyAnswerToStat(
  existing: QuestionStat | undefined,
  questionId: string,
  isCorrect: boolean,
  timestampIso: string
): QuestionStat {
  const prev = existing ?? createEmptyStat(questionId);
  const totalAttempts = prev.totalAttempts + 1;
  const wrongCount = isCorrect ? prev.wrongCount : prev.wrongCount + 1;
  const correctCount = isCorrect ? prev.correctCount + 1 : prev.correctCount;
  const consecutiveCorrect = isCorrect ? prev.consecutiveCorrect + 1 : 0;
  const lastCorrectAt = isCorrect ? timestampIso : prev.lastCorrectAt;
  const lastWrongAt = isCorrect ? prev.lastWrongAt : timestampIso;
  const needsReview = wrongCount > 0 && consecutiveCorrect < 3;

  return {
    questionId,
    totalAttempts,
    wrongCount,
    correctCount,
    consecutiveCorrect,
    lastPracticedAt: timestampIso,
    lastCorrectAt,
    lastWrongAt,
    needsReview,
  };
}

/**
 * Deterministic priority score for review ordering (no external AI needed).
 * Higher score = higher urgency to review.
 */
export function calculateReviewPriority(stat?: QuestionStat, nowMs: number = Date.now()): number {
  if (!stat || stat.wrongCount === 0) {
    return 0;
  }

  let score = 0;

  // 1. Frequency of mistakes
  score += stat.wrongCount * 30;

  // 2. Error ratio
  const errorRate = stat.totalAttempts > 0 ? stat.wrongCount / stat.totalAttempts : 0;
  score += Math.round(errorRate * 40);

  // 3. Most recent attempt was wrong (or never answered correctly after last mistake)
  const lastWrongMs = stat.lastWrongAt ? Date.parse(stat.lastWrongAt) : 0;
  const lastCorrectMs = stat.lastCorrectAt ? Date.parse(stat.lastCorrectAt) : 0;
  if (lastWrongMs > lastCorrectMs) {
    score += 35;
  }

  // 4. Never reviewed correctly after making a mistake
  if (stat.lastWrongAt && !stat.lastCorrectAt) {
    score += 25;
  }

  // 5. Recent mistake boost (within last 7 days)
  if (lastWrongMs > 0) {
    const daysSinceWrong = Math.max(0, (nowMs - lastWrongMs) / (1000 * 60 * 60 * 24));
    if (daysSinceWrong <= 7) {
      score += Math.round((7 - daysSinceWrong) * 3);
    }
  }

  // 6. Improvement decay when user gets consecutive correct answers
  if (stat.consecutiveCorrect >= 3) {
    score = Math.max(5, score - 60);
  } else if (stat.consecutiveCorrect === 2) {
    score = Math.max(10, score - 30);
  } else if (stat.consecutiveCorrect === 1) {
    score = Math.max(15, score - 12);
  }

  return score;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export interface SessionSelectionResult {
  questions: Question[];
  notice: string | null;
  emptyReason: string | null;
}

export function selectQuestionsForSession(
  topicQuestions: Question[],
  questionStats: Record<string, QuestionStat>,
  config: PracticeConfig
): SessionSelectionResult {
  if (topicQuestions.length === 0) {
    return {
      questions: [],
      notice: null,
      emptyReason: 'Chủ đề này chưa có câu hỏi nào. Hãy thêm câu hỏi trước khi bắt đầu luyện tập.',
    };
  }

  // Special mode: immediately retry specific wrong questions from a finished session
  if (config.mode === 'retry_wrong' && config.customQuestionIds && config.customQuestionIds.length > 0) {
    const idSet = new Set(config.customQuestionIds);
    const matched = topicQuestions.filter((q) => idSet.has(q.id));
    if (matched.length === 0) {
      return {
        questions: [],
        notice: null,
        emptyReason: 'Không tìm thấy các câu sai tương ứng trong chủ đề này.',
      };
    }
    return {
      questions: matched,
      notice: null,
      emptyReason: null,
    };
  }

  const desiredCount =
    config.questionCount === 'all' ? topicQuestions.length : config.questionCount;

  if (config.mode === 'wrong_only') {
    const wrongQuestions = topicQuestions.filter((q) => {
      const stat = questionStats[q.id];
      return stat && stat.wrongCount > 0;
    });

    if (wrongQuestions.length === 0) {
      return {
        questions: [],
        notice: null,
        emptyReason:
          'Bạn chưa có câu hỏi sai trong chủ đề này. Hãy thử luyện tập bình thường để bắt đầu!',
      };
    }

    const sorted = [...wrongQuestions].sort((a, b) => {
      const scoreB = calculateReviewPriority(questionStats[b.id]);
      const scoreA = calculateReviewPriority(questionStats[a.id]);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (questionStats[b.id]?.wrongCount ?? 0) - (questionStats[a.id]?.wrongCount ?? 0);
    });

    const sliced = sorted.slice(0, desiredCount);
    const notice =
      config.questionCount !== 'all' && wrongQuestions.length < config.questionCount
        ? `Chủ đề hiện có ${wrongQuestions.length} câu từng trả lời sai, hệ thống đã tự động điều chỉnh từ ${config.questionCount} xuống ${wrongQuestions.length} câu.`
        : null;

    return {
      questions: sliced,
      notice,
      emptyReason: null,
    };
  }

  if (config.mode === 'mixed') {
    const reviewPool = topicQuestions
      .filter((q) => (questionStats[q.id]?.wrongCount ?? 0) > 0)
      .sort(
        (a, b) =>
          calculateReviewPriority(questionStats[b.id]) -
          calculateReviewPriority(questionStats[a.id])
      );

    const unpracticedPool = shuffleArray(
      topicQuestions.filter((q) => (questionStats[q.id]?.totalAttempts ?? 0) === 0)
    );
    const otherPool = shuffleArray(
      topicQuestions.filter(
        (q) =>
          (questionStats[q.id]?.totalAttempts ?? 0) > 0 &&
          (questionStats[q.id]?.wrongCount ?? 0) === 0
      )
    );

    const targetReviewCount = Math.min(reviewPool.length, Math.ceil(desiredCount * 0.6));
    const selected: Question[] = [...reviewPool.slice(0, targetReviewCount)];
    const selectedIds = new Set(selected.map((q) => q.id));

    const remainingSources = [
      ...unpracticedPool,
      ...reviewPool.slice(targetReviewCount),
      ...otherPool,
    ];

    for (const q of remainingSources) {
      if (selected.length >= desiredCount) break;
      if (!selectedIds.has(q.id)) {
        selected.push(q);
        selectedIds.add(q.id);
      }
    }

    const notice =
      config.questionCount !== 'all' && topicQuestions.length < config.questionCount
        ? `Bộ câu hỏi hiện có ${topicQuestions.length} câu, đã tự động điều chỉnh từ ${config.questionCount} xuống ${topicQuestions.length} câu.`
        : null;

    return {
      questions: selected,
      notice,
      emptyReason: null,
    };
  }

  // Normal mode
  const shuffled = shuffleArray(topicQuestions);
  const sliced = shuffled.slice(0, desiredCount);
  const notice =
    config.questionCount !== 'all' && topicQuestions.length < config.questionCount
      ? `Bộ câu hỏi hiện có ${topicQuestions.length} câu, đã tự động điều chỉnh từ ${config.questionCount} xuống ${topicQuestions.length} câu.`
      : null;

  return {
    questions: sliced,
    notice,
    emptyReason: null,
  };
}

export function getEvaluationMessage(accuracy: number): {
  title: string;
  message: string;
  tone: 'success' | 'indigo' | 'warning' | 'neutral';
} {
  if (accuracy >= 90) {
    return {
      title: 'Thành tích xuất sắc',
      message: 'Xuất sắc! Bạn đã nắm rất tốt chủ đề này.',
      tone: 'success',
    };
  }
  if (accuracy >= 70) {
    return {
      title: 'Kết quả khá tốt',
      message: 'Khá tốt! Hãy ôn thêm một chút để chắc chắn.',
      tone: 'indigo',
    };
  }
  if (accuracy >= 50) {
    return {
      title: 'Đang trên đà tiến bộ',
      message: 'Bạn đang tiến bộ. Hãy thử ôn lại những câu sai.',
      tone: 'warning',
    };
  }
  return {
    title: 'Cần củng cố thêm',
    message: 'Đừng lo! Hãy xem lời giải và luyện lại từng câu nhé.',
    tone: 'neutral',
  };
}

export function getModeLabel(mode: PracticeMode): string {
  switch (mode) {
    case 'normal':
      return 'Luyện tập bình thường';
    case 'wrong_only':
      return 'Chỉ ôn câu sai';
    case 'mixed':
      return 'Luyện tập hỗn hợp';
    case 'retry_wrong':
      return 'Ôn lại câu vừa sai';
  }
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'Chưa có';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Không rõ';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Chưa có';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Không rõ';
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
