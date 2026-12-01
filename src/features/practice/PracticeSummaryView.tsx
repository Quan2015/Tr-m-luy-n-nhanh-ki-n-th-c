import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PracticeSessionRecord } from '../../types';
import { ACHIEVEMENT_DEFINITIONS } from '../../utils/gamificationEngine';
import {
  formatDateTime,
  formatDuration,
  getEvaluationMessage,
  getModeLabel,
} from '../../utils/practiceEngine';

interface PracticeSummaryViewProps {
  record: PracticeSessionRecord;
  onRetryWrongQuestions: (questionIds: string[]) => void;
  onPracticeTopicAgain: () => void;
  onGoHome: () => void;
}

export function PracticeSummaryView({
  record,
  onRetryWrongQuestions,
  onPracticeTopicAgain,
  onGoHome,
}: PracticeSummaryViewProps) {
  const [reviewFilter, setReviewFilter] = useState<'wrong' | 'all'>('wrong');

  const wrongResults = record.questionResults.filter((item) => !item.isCorrect);
  const wrongQuestionIds = wrongResults.map((item) => item.questionId);
  const evaluation = getEvaluationMessage(record.accuracy);

  const unlockedBadges = (record.newlyUnlockedAchievementIds ?? [])
    .map((id) => ACHIEVEMENT_DEFINITIONS.find((def) => def.id === id))
    .filter((def): def is (typeof ACHIEVEMENT_DEFINITIONS)[number] => Boolean(def));

  const newRecords = record.newRecordLabels ?? [];

  const displayedResults =
    reviewFilter === 'wrong' ? wrongResults : record.questionResults;

  // SVG accuracy ring math
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (record.accuracy / 100) * circumference;

  const ringColor =
    record.accuracy >= 90
      ? '#16a34a'
      : record.accuracy >= 70
        ? '#4f46e5'
        : record.accuracy >= 50
          ? '#d97706'
          : '#dc2626';

  return (
    <div className="space-y-6">
      {/* Summary Hero Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-indigo-700 dark:text-indigo-300">{record.subjectName}</span>
              <span aria-hidden="true">·</span>
              <span>{record.topicName}</span>
              <span aria-hidden="true">·</span>
              <span>{getModeLabel(record.mode)}</span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {record.timedOut ? 'Hết thời gian — Tổng kết bài luyện' : evaluation.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              {evaluation.message}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Hoàn thành lúc {formatDateTime(record.completedAt)} · Thời gian sử dụng:{' '}
                <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {formatDuration(record.timeSpentSeconds)}
                </strong>
                {record.timeLimitSeconds > 0 && (
                  <> / {formatDuration(record.timeLimitSeconds)}</>
                )}
              </span>
            </p>
          </div>

          {/* Accuracy Ring */}
          <div className="flex items-center gap-5 shrink-0">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {record.accuracy}%
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Chính xác</span>
              </div>
            </div>
          </div>
        </div>

        {/* V2 Gamification Highlights: XP + Combo + Breakdown */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
            {record.correctCount > 0 && (
              <div
                className="bg-emerald-500 h-full"
                style={{ width: `${(record.correctCount / record.totalQuestions) * 100}%` }}
                title={`Đúng: ${record.correctCount}`}
              />
            )}
            {record.wrongCount > 0 && (
              <div
                className="bg-red-500 h-full"
                style={{ width: `${(record.wrongCount / record.totalQuestions) * 100}%` }}
                title={`Sai: ${record.wrongCount}`}
              />
            )}
            {record.unansweredCount > 0 && (
              <div
                className="bg-slate-300 dark:bg-slate-700 h-full"
                style={{ width: `${(record.unansweredCount / record.totalQuestions) * 100}%` }}
                title={`Chưa trả lời: ${record.unansweredCount}`}
              />
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
            <div className="p-3.5 rounded-lg bg-gradient-to-br from-indigo-50 dark:from-indigo-950/60 to-slate-50 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-800/70">
              <p className="text-xs text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                XP kiếm được
              </p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-indigo-800 dark:text-indigo-300">
                +{record.xpEarned ?? 0}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70">
              <p className="text-xs text-amber-800 dark:text-amber-300 inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                Combo cao nhất
              </p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-800 dark:text-amber-300">
                x{record.maxCombo ?? 0}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Điểm số</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {record.correctCount}/{record.totalQuestions}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70">
              <p className="text-xs text-emerald-700 dark:text-emerald-400">Số câu đúng</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-800 dark:text-emerald-300">
                {record.correctCount}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-red-50/60 dark:bg-red-950/40 border border-red-200/80 dark:border-red-800/70">
              <p className="text-xs text-red-700 dark:text-red-400">Số câu sai</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-red-800 dark:text-red-300">
                {record.wrongCount}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Chưa trả lời</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {record.unansweredCount}
              </p>
            </div>
          </div>
        </div>

        {/* New Records & Unlocked Badges Celebration Strip */}
        {(unlockedBadges.length > 0 || newRecords.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {unlockedBadges.length > 0 && (
              <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/45 border border-indigo-200 dark:border-indigo-800/70 space-y-2">
                <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300 inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Huy hiệu mới mở khóa</span>
                </p>
                <div className="space-y-1.5">
                  {unlockedBadges.map((badge) => (
                    <div key={badge.id} className="text-sm">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{badge.title}</span>
                      <span className="text-xs text-slate-600 dark:text-slate-300"> — {badge.conditionText}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {newRecords.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 space-y-2">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Thành tích cá nhân mới</span>
                </p>
                <ul className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
                  {newRecords.map((label) => (
                    <li key={label} className="font-medium">
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {wrongQuestionIds.length > 0 ? (
            <button
              type="button"
              onClick={() => onRetryWrongQuestions(wrongQuestionIds)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ôn lại ngay các câu vừa sai ({wrongQuestionIds.length})</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-sm font-medium">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Tuyệt vời! Bạn không sai câu nào trong lượt này.</span>
            </div>
          )}

          <button
            type="button"
            onClick={onPracticeTopicAgain}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Luyện lại chủ đề</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setReviewFilter('all');
              const el = document.getElementById('session-review-section');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Eye className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Xem lại bài</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Quay về trang chủ</span>
          </button>
        </div>
      </section>

      {/* Detailed Review List */}
      <section id="session-review-section" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {reviewFilter === 'wrong' ? 'Danh sách câu chưa đúng' : 'Chi tiết toàn bộ bài làm'}
          </h2>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-700/70 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setReviewFilter('wrong')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                reviewFilter === 'wrong'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Câu sai / bỏ qua ({wrongResults.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                reviewFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Tất cả câu hỏi ({record.questionResults.length})
            </button>
          </div>
        </div>

        {displayedResults.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Không có câu hỏi nào trả lời sai trong phiên luyện tập này!
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Bạn có thể chuyển sang tab "Tất cả câu hỏi" để xem lại lời giải chi tiết.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedResults.map((item, idx) => (
              <article
                key={`${item.questionId}-${idx}`}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-slate-500 dark:text-slate-400">Câu {idx + 1}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      {item.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đúng
                        </span>
                      ) : item.selectedAnswer ? (
                        <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-medium">
                          <XCircle className="w-3.5 h-3.5" />
                          Sai
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 font-medium">Chưa trả lời</span>
                      )}
                    </div>
                    <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                      {item.questionContent}
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  <div
                    className={`p-3 rounded-lg border ${
                      item.isCorrect
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100'
                        : item.selectedAnswer
                          ? 'bg-red-50/70 dark:bg-red-950/45 border-red-200 dark:border-red-800/70 text-red-950 dark:text-red-100'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <p className="text-xs font-medium opacity-75">Đáp án bạn chọn</p>
                    <p className="mt-0.5 font-medium">
                      {item.selectedAnswer
                        ? `${item.selectedAnswer}. ${item.options[item.selectedAnswer]}`
                        : 'Chưa chọn đáp án'}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border bg-emerald-50/70 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100">
                    <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">Đáp án đúng</p>
                    <p className="mt-0.5 font-medium">
                      {item.correctAnswer}. {item.options[item.correctAnswer]}
                    </p>
                  </div>
                </div>

                {item.explanation && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-lg px-3.5 py-2.5 leading-relaxed">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Giải thích: </span>
                    {item.explanation}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
