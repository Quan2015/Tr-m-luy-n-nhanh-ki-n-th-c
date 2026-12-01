import { useMemo } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Clock,
  Play,
  RotateCcw,
} from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { AppData, PracticeMode } from '../types';
import {
  calculateReviewPriority,
  formatDateTime,
  formatDuration,
  getMasteryLabel,
  getModeLabel,
  getQuestionMasteryStatus,
} from '../utils/practiceEngine';

interface StatisticsPageProps {
  data: AppData;
  onStartPracticeSetup: (topicId?: string, mode?: PracticeMode) => void;
}

export function StatisticsPage({ data, onStartPracticeSetup }: StatisticsPageProps) {
  const subjectMap = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s.name])),
    [data.subjects]
  );
  const topicMap = useMemo(
    () => new Map(data.topics.map((t) => [t.id, t])),
    [data.topics]
  );

  // Aggregate real stats from questionStats & sessionHistory
  const summary = useMemo(() => {
    const totalSessions = data.sessionHistory.length;
    let totalAnswered = 0;
    let totalCorrect = 0;
    let totalWrong = 0;

    for (const stat of Object.values(data.questionStats)) {
      totalAnswered += stat.totalAttempts;
      totalCorrect += stat.correctCount;
      totalWrong += stat.wrongCount;
    }

    const overallAccuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    const practicedTopicIds = new Set(data.sessionHistory.map((s) => s.topicId));

    return {
      totalSessions,
      totalAnswered,
      totalCorrect,
      totalWrong,
      overallAccuracy,
      practicedTopicsCount: practicedTopicIds.size,
    };
  }, [data.questionStats, data.sessionHistory]);

  // Per-topic analytics (real data only)
  const topicAnalytics = useMemo(() => {
    return data.topics
      .map((topic) => {
        const questions = data.questions.filter((q) => q.topicId === topic.id);
        let attempts = 0;
        let correct = 0;
        let wrong = 0;
        let wrongQuestionCount = 0;
        let needsReviewCount = 0;

        for (const q of questions) {
          const stat = data.questionStats[q.id];
          if (!stat) continue;
          attempts += stat.totalAttempts;
          correct += stat.correctCount;
          wrong += stat.wrongCount;
          if (stat.wrongCount > 0) wrongQuestionCount += 1;
          if (getQuestionMasteryStatus(stat) === 'needs_review') needsReviewCount += 1;
        }

        const sessions = data.sessionHistory.filter((s) => s.topicId === topic.id);
        const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : null;

        return {
          topic,
          subjectName: subjectMap.get(topic.subjectId) ?? 'Chưa phân loại',
          questionCount: questions.length,
          attempts,
          correct,
          wrong,
          wrongQuestionCount,
          needsReviewCount,
          sessionCount: sessions.length,
          accuracy,
        };
      })
      .filter((t) => t.attempts > 0 || t.sessionCount > 0);
  }, [data.topics, data.questions, data.questionStats, data.sessionHistory, subjectMap]);

  const bestTopic = useMemo(() => {
    const eligible = topicAnalytics.filter((t) => t.accuracy !== null);
    if (eligible.length === 0) return null;
    return [...eligible].sort((a, b) => {
      if ((b.accuracy ?? 0) !== (a.accuracy ?? 0)) return (b.accuracy ?? 0) - (a.accuracy ?? 0);
      return b.attempts - a.attempts;
    })[0];
  }, [topicAnalytics]);

  const mostWrongTopic = useMemo(() => {
    const eligible = topicAnalytics.filter((t) => t.wrong > 0);
    if (eligible.length === 0) return null;
    return [...eligible].sort((a, b) => {
      if (b.wrong !== a.wrong) return b.wrong - a.wrong;
      return b.wrongQuestionCount - a.wrongQuestionCount;
    })[0];
  }, [topicAnalytics]);

  const priorityReviewQuestions = useMemo(() => {
    return data.questions
      .map((q) => {
        const stat = data.questionStats[q.id];
        const priority = calculateReviewPriority(stat);
        const topic = topicMap.get(q.topicId);
        return {
          question: q,
          stat,
          priority,
          status: getQuestionMasteryStatus(stat),
          topicName: topic?.name ?? 'Chủ đề',
          subjectName: topic ? subjectMap.get(topic.subjectId) ?? 'Môn học' : 'Môn học',
        };
      })
      .filter((item) => item.stat && item.stat.wrongCount > 0)
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 12);
  }, [data.questions, data.questionStats, topicMap, subjectMap]);

  const recentChartSessions = useMemo(
    () => [...data.sessionHistory].slice(0, 10).reverse(),
    [data.sessionHistory]
  );

  const hasAnyData = summary.totalSessions > 0 || summary.totalAnswered > 0;

  if (!hasAnyData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Thống kê học tập</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Theo dõi tỷ lệ chính xác, chủ đề đã luyện và danh sách câu cần ưu tiên ôn lại.
          </p>
        </div>

        <EmptyState
          icon={<BarChart3 className="w-6 h-6" />}
          title="Chưa có dữ liệu thống kê"
          description="Hãy hoàn thành ít nhất một lượt luyện tập để hệ thống ghi nhận kết quả thực tế, phân tích tỷ lệ chính xác và gợi ý câu hỏi cần ôn."
          action={
            <button
              type="button"
              disabled={data.questions.length === 0}
              onClick={() => onStartPracticeSetup(undefined, 'normal')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium"
            >
              <Play className="w-4 h-4" />
              <span>Bắt đầu phiên luyện đầu tiên</span>
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Thống kê học tập</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tổng hợp dữ liệu thực tế từ các phiên luyện tập đã lưu trên thiết bị của bạn.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartPracticeSetup(undefined, 'normal')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Play className="w-4 h-4" />
          <span>Luyện tập thêm</span>
        </button>
      </div>

      {/* Overview KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tổng lượt luyện</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.totalSessions}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Phiên hoàn thành</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tổng lượt trả lời</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.totalAnswered}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Câu đã làm</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Trả lời đúng</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {summary.totalCorrect}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Lượt chính xác</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Trả lời sai</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
            {summary.totalWrong}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Lượt cần lưu ý</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tỷ lệ chính xác</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
            {summary.overallAccuracy}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Trung bình chung</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Chủ đề đã luyện</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.practicedTopicsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Trên {data.topics.length} chủ đề</p>
        </div>
      </section>

      {/* Highlights: Best & Most Wrong Topics */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Award className="w-4 h-4 shrink-0" />
              <span>Chủ đề kết quả tốt nhất</span>
            </div>
            {bestTopic ? (
              <>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {bestTopic.topic.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {bestTopic.subjectName} · Chính xác{' '}
                  <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {bestTopic.accuracy}%
                  </strong>{' '}
                  ({bestTopic.correct}/{bestTopic.attempts} lượt)
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có chủ đề nào đủ lượt trả lời.</p>
            )}
          </div>
          {bestTopic && (
            <button
              type="button"
              onClick={() => onStartPracticeSetup(bestTopic.topic.id, 'normal')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0"
            >
              Luyện thêm
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Chủ đề có nhiều câu sai nhất</span>
            </div>
            {mostWrongTopic ? (
              <>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {mostWrongTopic.topic.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {mostWrongTopic.subjectName} ·{' '}
                  <strong className="font-mono tabular-nums text-red-600 dark:text-red-400">
                    {mostWrongTopic.wrong} lượt sai
                  </strong>{' '}
                  ({mostWrongTopic.wrongQuestionCount} câu từng sai)
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Tuyệt vời! Chưa có chủ đề nào ghi nhận câu trả lời sai.
              </p>
            )}
          </div>
          {mostWrongTopic && (
            <button
              type="button"
              onClick={() => onStartPracticeSetup(mostWrongTopic.topic.id, 'wrong_only')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-xs font-medium text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ôn câu sai</span>
            </button>
          )}
        </div>
      </section>

      {/* Personal Records Board */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Bảng thành tích cá nhân</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tổng hợp các cột mốc tốt nhất đạt được trên thiết bị này.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800/80">
            <p className="text-xs text-slate-500 dark:text-slate-400">Đúng nhiều nhất / phiên</p>
            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {data.personalRecords.bestSessionCorrect} câu
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800/80">
            <p className="text-xs text-slate-500 dark:text-slate-400">Phiên dài nhất</p>
            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatDuration(data.personalRecords.longestSessionSeconds)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800/80">
            <p className="text-xs text-slate-500 dark:text-slate-400">Streak cao nhất</p>
            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
              {data.personalRecords.longestStreak} ngày
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800/80">
            <p className="text-xs text-slate-500 dark:text-slate-400">Tổng XP tích lũy</p>
            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
              {data.xp} XP
            </p>
          </div>
        </div>
      </section>

      {/* Charts Grid: Recent Accuracy Bar Chart + Topic Mastery Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Sessions Accuracy Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Tỷ lệ chính xác các lượt gần đây
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hiển thị tối đa 10 phiên luyện tập gần nhất.
            </p>
          </div>

          {recentChartSessions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Chưa có phiên luyện tập hoàn chỉnh nào được ghi nhận.
            </p>
          ) : (
            <div className="pt-2">
              <div className="h-48 flex items-end gap-2 sm:gap-3 border-b border-slate-200 dark:border-slate-800 pb-2 px-1">
                {recentChartSessions.map((session, idx) => {
                  const barHeight = Math.max(8, session.accuracy);
                  const barColor =
                    session.accuracy >= 80
                      ? 'bg-emerald-500'
                      : session.accuracy >= 50
                        ? 'bg-indigo-500'
                        : 'bg-amber-500';
                  return (
                    <div
                      key={session.id}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 min-w-0"
                      title={`${session.topicName}: ${session.correctCount}/${session.totalQuestions} (${session.accuracy}%)`}
                    >
                      <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {session.accuracy}%
                      </span>
                      <div className="w-full max-w-[38px] flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-md ${barColor} transition-all`}
                          style={{ height: `${barHeight}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">#{idx + 1}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5">
                Cột bên phải là phiên luyện tập mới nhất.
              </p>
            </div>
          )}
        </div>

        {/* Topic Accuracy Breakdown */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Hiệu suất theo chủ đề</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tỷ lệ trả lời đúng thực tế của các chủ đề bạn đã luyện.
            </p>
          </div>

          {topicAnalytics.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Chưa có dữ liệu theo chủ đề.
            </p>
          ) : (
            <div className="space-y-4">
              {topicAnalytics.map((item) => {
                const pct = item.accuracy ?? 0;
                const fillClass =
                  pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-indigo-500' : 'bg-amber-500';
                return (
                  <div key={item.topic.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="min-w-0">
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate block">
                          {item.topic.name}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {item.subjectName} · {item.attempts} lượt trả lời · {item.wrong} lượt sai
                        </span>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${fillClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Priority Review Questions */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Những câu hỏi cần ưu tiên ôn tập</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Sắp xếp theo số lần sai, tần suất nhầm gần đây và mức độ chưa nắm vững.
          </p>
        </div>

        {priorityReviewQuestions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            Hiện tại bạn chưa có câu hỏi nào trả lời sai. Hãy tiếp tục duy trì phong độ tốt nhé!
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {priorityReviewQuestions.map(({ question, stat, status, topicName, subjectName }) => (
              <div
                key={question.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-indigo-700 dark:text-indigo-300">{subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{topicName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-red-600 dark:text-red-400 font-medium tabular-nums">
                      Sai {stat?.wrongCount ?? 0}/{stat?.totalAttempts ?? 0} lượt
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        status === 'needs_review'
                          ? 'text-amber-700 dark:text-amber-400 font-medium'
                          : 'text-emerald-700 dark:text-emerald-400 font-medium'
                      }
                    >
                      {getMasteryLabel(status)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                    {question.content}
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    Đáp án đúng: {question.correctAnswer}. {question.options[question.correctAnswer]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onStartPracticeSetup(question.topicId, 'wrong_only')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Ôn chủ đề này</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Practice Session History */}
      {data.sessionHistory.length > 0 && (
        <section className="space-y-3.5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Lịch sử phiên luyện tập</h2>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/60">
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Chủ đề</th>
                  <th className="py-3 px-4">Chế độ</th>
                  <th className="py-3 px-4 text-right">Kết quả</th>
                  <th className="py-3 px-4 text-right">Chính xác</th>
                  <th className="py-3 px-4 text-right">Thời lượng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {data.sessionHistory.slice(0, 15).map((session) => (
                  <tr key={session.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/70 transition-colors">
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap font-mono tabular-nums">
                      {formatDateTime(session.completedAt)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{session.topicName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{session.subjectName}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {getModeLabel(session.mode)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {session.correctCount}/{session.totalQuestions}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          session.accuracy >= 80
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : session.accuracy >= 50
                              ? 'text-indigo-700 dark:text-indigo-300'
                              : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {session.accuracy}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDuration(session.timeSpentSeconds)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
