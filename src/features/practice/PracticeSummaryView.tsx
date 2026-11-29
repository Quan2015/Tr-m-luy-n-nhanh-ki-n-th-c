import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Home,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { PracticeSessionRecord } from '../../types';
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

  const wrongResults = record.questionResults.filter(
    (item) => !item.isCorrect
  );
  const wrongQuestionIds = wrongResults.map((item) => item.questionId);
  const evaluation = getEvaluationMessage(record.accuracy);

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
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span className="font-medium text-indigo-700">{record.subjectName}</span>
              <span aria-hidden="true">·</span>
              <span>{record.topicName}</span>
              <span aria-hidden="true">·</span>
              <span>{getModeLabel(record.mode)}</span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {record.timedOut ? 'Hết thời gian — Tổng kết bài luyện' : evaluation.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
              {evaluation.message}
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Hoàn thành lúc {formatDateTime(record.completedAt)} · Thời gian sử dụng:{' '}
                <strong className="font-mono tabular-nums text-slate-700">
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
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {record.accuracy}%
                </span>
                <span className="text-[11px] text-slate-500">Chính xác</span>
              </div>
            </div>
          </div>
        </div>

        {/* Breakdown Bar & 4 Metrics */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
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
                className="bg-slate-300 h-full"
                style={{ width: `${(record.unansweredCount / record.totalQuestions) * 100}%` }}
                title={`Chưa trả lời: ${record.unansweredCount}`}
              />
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <p className="text-xs text-slate-500">Điểm số</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                {record.correctCount}/{record.totalQuestions}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-emerald-50/60 border border-emerald-200/80">
              <p className="text-xs text-emerald-700">Số câu đúng</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-800">
                {record.correctCount}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-red-50/60 border border-red-200/80">
              <p className="text-xs text-red-700">Số câu sai</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-red-800">
                {record.wrongCount}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <p className="text-xs text-slate-500">Chưa trả lời</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-700">
                {record.unansweredCount}
              </p>
            </div>
          </div>
        </div>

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
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
              <Sparkles className="w-4 h-4 text-emerald-600" />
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span>Xem lại bài</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-slate-500" />
            <span>Quay về trang chủ</span>
          </button>
        </div>
      </section>

      {/* Detailed Review List */}
      <section id="session-review-section" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            {reviewFilter === 'wrong' ? 'Danh sách câu chưa đúng' : 'Chi tiết toàn bộ bài làm'}
          </h2>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setReviewFilter('wrong')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                reviewFilter === 'wrong'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Câu sai / bỏ qua ({wrongResults.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                reviewFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả câu hỏi ({record.questionResults.length})
            </button>
          </div>
        </div>

        {displayedResults.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900">
              Không có câu hỏi nào trả lời sai trong phiên luyện tập này!
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Bạn có thể chuyển sang tab "Tất cả câu hỏi" để xem lại lời giải chi tiết.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedResults.map((item, idx) => (
              <article
                key={`${item.questionId}-${idx}`}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-slate-500">Câu {idx + 1}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      {item.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đúng
                        </span>
                      ) : item.selectedAnswer ? (
                        <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                          <XCircle className="w-3.5 h-3.5" />
                          Sai
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium">Chưa trả lời</span>
                      )}
                    </div>
                    <h3 className="text-[15px] font-semibold text-slate-900 leading-relaxed">
                      {item.questionContent}
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  <div
                    className={`p-3 rounded-lg border ${
                      item.isCorrect
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : item.selectedAnswer
                          ? 'bg-red-50/70 border-red-200 text-red-950'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <p className="text-xs font-medium opacity-75">Đáp án bạn chọn</p>
                    <p className="mt-0.5 font-medium">
                      {item.selectedAnswer
                        ? `${item.selectedAnswer}. ${item.options[item.selectedAnswer]}`
                        : 'Chưa chọn đáp án'}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border bg-emerald-50/70 border-emerald-200 text-emerald-950">
                    <p className="text-xs font-medium text-emerald-800">Đáp án đúng</p>
                    <p className="mt-0.5 font-medium">
                      {item.correctAnswer}. {item.options[item.correctAnswer]}
                    </p>
                  </div>
                </div>

                {item.explanation && (
                  <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-3.5 py-2.5 leading-relaxed">
                    <span className="font-semibold text-slate-800">Giải thích: </span>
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
