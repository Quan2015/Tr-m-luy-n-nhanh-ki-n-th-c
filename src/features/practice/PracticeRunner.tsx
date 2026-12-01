import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Flame,
  LogOut,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { AnswerXpFeedback } from '../../hooks/useAppStore';
import { generateId } from '../../services/storage';
import {
  OPTION_KEYS,
  OptionKey,
  PracticeConfig,
  PracticeSessionRecord,
  Question,
  SessionQuestionResult,
} from '../../types';
import { formatDuration, getModeLabel } from '../../utils/practiceEngine';

interface PracticeRunnerProps {
  topicName: string;
  subjectName: string;
  config: PracticeConfig;
  questions: Question[];
  notice: string | null;
  onRecordAnswer: (
    questionId: string,
    isCorrect: boolean,
    comboAfterAnswer: number
  ) => AnswerXpFeedback;
  onFinishSession: (
    record: PracticeSessionRecord,
    questionXpEarnedInSession: number,
    maxCombo: number
  ) => void;
  onExitSession: () => void;
}

const POSITIVE_FEEDBACK = [
  'Chính xác! Bạn nhớ kiến thức rất tốt.',
  'Đúng rồi! Tiếp tục phát huy nhé.',
  'Tuyệt vời! Câu trả lời hoàn toàn chính xác.',
];

export function PracticeRunner({
  topicName,
  subjectName,
  config,
  questions,
  notice,
  onRecordAnswer,
  onFinishSession,
  onExitSession,
}: PracticeRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [xpByQuestionId, setXpByQuestionId] = useState<Record<string, AnswerXpFeedback>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // V2 live Combo & XP tracking (strictly once per answered question)
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [sessionQuestionXp, setSessionQuestionXp] = useState(0);

  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);

  const finishedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const elapsedRef = useRef(elapsedSeconds);
  elapsedRef.current = elapsedSeconds;
  const sessionXpRef = useRef(sessionQuestionXp);
  sessionXpRef.current = sessionQuestionXp;
  const maxComboRef = useRef(maxCombo);
  maxComboRef.current = maxCombo;

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const isLastQuestion = currentIndex === questions.length - 1;

  const finalizeSession = useCallback(
    (timedOut: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const finalAnswers = answersRef.current;
      const results: SessionQuestionResult[] = questions.map((q) => {
        const selected = finalAnswers[q.id] ?? null;
        const isCorrect = selected !== null && selected === q.correctAnswer;
        return {
          questionId: q.id,
          questionContent: q.content,
          options: q.options,
          correctAnswer: q.correctAnswer,
          selectedAnswer: selected,
          explanation: q.explanation,
          isCorrect,
        };
      });

      const correctCount = results.filter((r) => r.isCorrect).length;
      const answeredTotal = results.filter((r) => r.selectedAnswer !== null).length;
      const wrongCount = results.filter(
        (r) => r.selectedAnswer !== null && !r.isCorrect
      ).length;
      const unansweredCount = results.length - answeredTotal;
      const accuracy =
        results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0;

      const timeSpent =
        config.timeLimitSeconds > 0 && timedOut
          ? config.timeLimitSeconds
          : elapsedRef.current;

      const record: PracticeSessionRecord = {
        id: generateId('ses'),
        topicId: config.topicId,
        topicName,
        subjectName,
        mode: config.mode,
        totalQuestions: results.length,
        answeredCount: answeredTotal,
        correctCount,
        wrongCount,
        unansweredCount,
        accuracy,
        timeLimitSeconds: config.timeLimitSeconds,
        timeSpentSeconds: timeSpent,
        timedOut,
        completedAt: new Date().toISOString(),
        questionResults: results,
      };

      onFinishSession(record, sessionXpRef.current, maxComboRef.current);
    },
    [questions, config, topicName, subjectName, onFinishSession]
  );

  // Single, leak-free interval timer — never resets when switching questions
  useEffect(() => {
    finishedRef.current = false;
    const intervalId = window.setInterval(() => {
      if (finishedRef.current) {
        window.clearInterval(intervalId);
        return;
      }

      setElapsedSeconds((prev) => {
        const next = prev + 1;
        elapsedRef.current = next;
        if (config.timeLimitSeconds > 0 && next >= config.timeLimitSeconds) {
          window.clearInterval(intervalId);
          window.setTimeout(() => finalizeSession(true), 0);
        }
        return next;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [config.timeLimitSeconds, finalizeSession]);

  const handleSelectOption = useCallback(
    (option: OptionKey) => {
      if (!currentQuestion) return;
      // Lock selection & guarantee XP/combo is NEVER double-counted on revisit
      if (answers[currentQuestion.id]) return;

      const isCorrect = option === currentQuestion.correctAnswer;
      const nextCombo = isCorrect ? combo + 1 : 0;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);

      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      maxComboRef.current = nextMaxCombo;

      const feedback = onRecordAnswer(currentQuestion.id, isCorrect, nextCombo);
      setXpByQuestionId((prev) => ({ ...prev, [currentQuestion.id]: feedback }));
      setSessionQuestionXp((prev) => {
        const nextTotal = prev + feedback.totalXpGained;
        sessionXpRef.current = nextTotal;
        return nextTotal;
      });
    },
    [currentQuestion, answers, combo, maxCombo, onRecordAnswer]
  );

  // Keyboard shortcuts: A/B/C/D or 1/2/3/4 to answer, Enter for next
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (confirmExitOpen || confirmFinishOpen) return;
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = event.key.toUpperCase();
      if (key === 'A' || key === '1') handleSelectOption('A');
      else if (key === 'B' || key === '2') handleSelectOption('B');
      else if (key === 'C' || key === '3') handleSelectOption('C');
      else if (key === 'D' || key === '4') handleSelectOption('D');
      else if (event.key === 'Enter' && currentQuestion && answers[currentQuestion.id]) {
        if (isLastQuestion) {
          finalizeSession(false);
        } else {
          setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmExitOpen,
    confirmFinishOpen,
    handleSelectOption,
    currentQuestion,
    answers,
    isLastQuestion,
    questions.length,
    finalizeSession,
  ]);

  const remainingSeconds =
    config.timeLimitSeconds > 0
      ? Math.max(0, config.timeLimitSeconds - elapsedSeconds)
      : null;
  const isTimeLow = remainingSeconds !== null && remainingSeconds <= 60;

  const progressPercent = useMemo(() => {
    if (questions.length === 0) return 0;
    return Math.round(((currentIndex + 1) / questions.length) * 100);
  }, [currentIndex, questions.length]);

  if (!currentQuestion) return null;

  const selectedAnswer = answers[currentQuestion.id] ?? null;
  const isAnswered = selectedAnswer !== null;
  const isCorrect = isAnswered && selectedAnswer === currentQuestion.correctAnswer;
  const questionXpFeedback = xpByQuestionId[currentQuestion.id];
  const positiveMessage = POSITIVE_FEEDBACK[currentIndex % POSITIVE_FEEDBACK.length];

  const handleRequestFinish = () => {
    if (answeredCount < questions.length) {
      setConfirmFinishOpen(true);
    } else {
      finalizeSession(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Session Bar */}
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-indigo-700 dark:text-indigo-300">{subjectName}</span>
            <span aria-hidden="true">·</span>
            <span>{getModeLabel(config.mode)}</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
            {topicName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Live Session XP */}
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-semibold tabular-nums"
            title="Kinh nghiệm tích lũy trong phiên này"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>+{sessionQuestionXp} XP</span>
          </div>

          {/* Live Combo Indicator */}
          {combo >= 2 && (
            <div
              key={combo}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/45 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-mono text-xs font-bold tabular-nums transition-transform duration-150"
            >
              <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Combo x{combo}</span>
            </div>
          )}

          {/* Timer Display */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${
              isTimeLow
                ? 'bg-amber-50 dark:bg-amber-950/45 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
            }`}
            aria-label={remainingSeconds !== null ? 'Thời gian còn lại' : 'Thời gian đã luyện'}
          >
            <Clock className={`w-4 h-4 ${isTimeLow ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`} />
            <span>
              {remainingSeconds !== null
                ? formatDuration(remainingSeconds)
                : formatDuration(elapsedSeconds)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setConfirmExitOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Thoát</span>
          </button>
        </div>
      </header>

      {notice && (
        <div className="px-4 py-2.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/45 border border-indigo-200/80 dark:border-indigo-800/70 text-xs text-indigo-900 dark:text-indigo-200">
          {notice}
        </div>
      )}

      {/* Progress Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            Câu {currentIndex + 1} / {questions.length}
          </span>
          <span className="tabular-nums">
            Đã trả lời: {answeredCount}/{questions.length}
          </span>
        </div>
        <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>
      </div>

      {/* Main Question Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-6">
        <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
          {currentQuestion.content}
        </h2>

        {/* 4 Answer Options */}
        <div className="space-y-2.5" role="radiogroup" aria-label="Các phương án trả lời">
          {OPTION_KEYS.map((key) => {
            const isChosen = selectedAnswer === key;
            const isOptionCorrect = currentQuestion.correctAnswer === key;

            let optionClasses =
              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/40 cursor-pointer';
            let keyBoxClasses = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800';
            let statusIcon: React.ReactNode = null;

            if (isAnswered) {
              if (isOptionCorrect) {
                optionClasses =
                  'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-medium cursor-default';
                keyBoxClasses = 'bg-emerald-600 text-white border-emerald-600';
                statusIcon = (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Đáp án đúng</span>
                  </span>
                );
              } else if (isChosen) {
                optionClasses = 'bg-red-50 dark:bg-red-950/45 border-red-400 text-red-950 dark:text-red-100 cursor-default';
                keyBoxClasses = 'bg-red-600 text-white border-red-600';
                statusIcon = (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-400 shrink-0">
                    <XCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Bạn đã chọn</span>
                  </span>
                );
              } else {
                optionClasses = 'bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-400 cursor-default';
                keyBoxClasses = 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-800';
              }
            }

            return (
              <button
                key={key}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(key)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-colors flex items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${optionClasses}`}
              >
                <span
                  className={`w-8 h-8 rounded-lg border font-mono text-sm font-semibold flex items-center justify-center shrink-0 ${keyBoxClasses}`}
                >
                  {key}
                </span>
                <span className="flex-1 text-sm sm:text-[15px] leading-snug">
                  {currentQuestion.options[key]}
                </span>
                {statusIcon}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback + XP Breakdown + Explanation */}
        {isAnswered && (
          <div
            className={`rounded-xl p-4 border space-y-2 ${
              isCorrect
                ? 'bg-emerald-50/70 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100'
                : 'bg-red-50/70 dark:bg-red-950/45 border-red-200 dark:border-red-800/70 text-red-950 dark:text-red-100'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{positiveMessage}</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <span>
                      Chưa chính xác. Đáp án đúng là {currentQuestion.correctAnswer}.
                    </span>
                  </>
                )}
              </div>

              {questionXpFeedback && (
                <span className="text-xs font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />+{questionXpFeedback.baseXp} XP
                  {questionXpFeedback.streakBonusXp > 0 && (
                    <span className="text-amber-700 dark:text-amber-400">
                      {' '}
                      (+{questionXpFeedback.streakBonusXp} XP thưởng chuỗi 5 đúng)
                    </span>
                  )}
                </span>
              )}
            </div>

            {currentQuestion.explanation && (
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed pl-6">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Giải thích: </span>
                {currentQuestion.explanation}
              </p>
            )}
          </div>
        )}

        {/* Navigation Controls */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Câu trước</span>
          </button>

          <div className="flex items-center gap-2.5">
            {!isLastQuestion && (
              <button
                type="button"
                onClick={handleRequestFinish}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Flag className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <span>Kết thúc bài</span>
              </button>
            )}

            {isLastQuestion ? (
              <button
                type="button"
                onClick={handleRequestFinish}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Xem kết quả</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Câu tiếp theo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compact Interactive Question Jump Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Điều hướng nhanh câu hỏi</p>
        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const isCurrent = idx === currentIndex;
            let btnClass = 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';
            if (chosen) {
              btnClass =
                chosen === q.correctAnswer
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold'
                  : 'bg-red-50 dark:bg-red-950/45 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300 font-semibold';
            }
            if (isCurrent) {
              btnClass += ' ring-2 ring-indigo-500 ring-offset-1';
            }
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-8 h-8 rounded-lg border font-mono text-xs tabular-nums transition-colors ${btnClass}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        title="Thoát phiên luyện tập?"
        message="Phiên luyện tập hiện tại sẽ dừng lại và không tính vào lịch sử hoàn thành bài. XP và thống kê của các câu bạn đã trả lời vẫn được lưu lại."
        confirmLabel="Thoát phiên"
        onConfirm={() => {
          finishedRef.current = true;
          onExitSession();
        }}
      />

      <ConfirmDialog
        open={confirmFinishOpen}
        onClose={() => setConfirmFinishOpen(false)}
        title="Kết thúc và nộp bài?"
        message={`Bạn còn ${questions.length - answeredCount} câu chưa trả lời. Các câu chưa trả lời sẽ không được tính là đúng. Bạn có muốn xem kết quả ngay không?`}
        confirmLabel="Xem kết quả"
        tone="primary"
        onConfirm={() => finalizeSession(false)}
      />
    </div>
  );
}
