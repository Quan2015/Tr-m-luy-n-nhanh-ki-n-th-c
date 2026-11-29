import { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  FolderKanban,
  Play,
  RotateCcw,
  Settings,
  Zap,
} from 'lucide-react';
import { AppData, AppView, PracticeMode } from '../types';
import { formatShortDate, getQuestionMasteryStatus } from '../utils/practiceEngine';
import { EmptyState } from '../components/ui/EmptyState';

interface DashboardPageProps {
  data: AppData;
  onNavigate: (view: AppView) => void;
  onOpenTopicQuestions: (topicId: string) => void;
  onStartPracticeSetup: (topicId?: string, mode?: PracticeMode) => void;
}

export function DashboardPage({
  data,
  onNavigate,
  onOpenTopicQuestions,
  onStartPracticeSetup,
}: DashboardPageProps) {
  const subjectMap = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s])),
    [data.subjects]
  );

  const metrics = useMemo(() => {
    const totalSubjects = data.subjects.length;
    const totalTopics = data.topics.length;
    const totalQuestions = data.questions.length;

    let practicedQuestions = 0;
    let everWrongQuestions = 0;
    let needsReviewQuestions = 0;

    for (const q of data.questions) {
      const stat = data.questionStats[q.id];
      if (stat && stat.totalAttempts > 0) practicedQuestions += 1;
      if (stat && stat.wrongCount > 0) everWrongQuestions += 1;
      if (getQuestionMasteryStatus(stat) === 'needs_review') {
        needsReviewQuestions += 1;
      }
    }

    return {
      totalSubjects,
      totalTopics,
      totalQuestions,
      practicedQuestions,
      everWrongQuestions,
      needsReviewQuestions,
    };
  }, [data]);

  const topicInsights = useMemo(() => {
    const lastSessionByTopic = new Map<string, string>();
    for (const session of data.sessionHistory) {
      if (!lastSessionByTopic.has(session.topicId)) {
        lastSessionByTopic.set(session.topicId, session.completedAt);
      }
    }

    return data.topics.map((topic) => {
      const topicQuestions = data.questions.filter((q) => q.topicId === topic.id);
      let unpracticedCount = 0;
      let wrongQuestionsCount = 0;
      let needsReviewCount = 0;

      for (const q of topicQuestions) {
        const stat = data.questionStats[q.id];
        if (!stat || stat.totalAttempts === 0) unpracticedCount += 1;
        if (stat && stat.wrongCount > 0) wrongQuestionsCount += 1;
        if (getQuestionMasteryStatus(stat) === 'needs_review') needsReviewCount += 1;
      }

      return {
        topic,
        subjectName: subjectMap.get(topic.subjectId)?.name ?? 'Chưa phân loại',
        questionCount: topicQuestions.length,
        unpracticedCount,
        wrongQuestionsCount,
        needsReviewCount,
        lastPracticedAt: lastSessionByTopic.get(topic.id) ?? null,
      };
    });
  }, [data, subjectMap]);

  // "Tiếp tục học" curated priority list:
  // 1) Topics with questions needing review
  // 2) Recently practiced topics
  // 3) Topics with unpracticed questions
  const continueItems = useMemo(() => {
    const items: Array<{
      reason: string;
      mode: PracticeMode;
      ctaLabel: string;
      info: (typeof topicInsights)[number];
    }> = [];
    const seen = new Set<string>();

    const withWrong = [...topicInsights]
      .filter((i) => i.needsReviewCount > 0 && i.questionCount > 0)
      .sort((a, b) => b.needsReviewCount - a.needsReviewCount);

    for (const info of withWrong) {
      if (items.length >= 3) break;
      seen.add(info.topic.id);
      items.push({
        reason: `${info.needsReviewCount} câu thường sai cần củng cố`,
        mode: 'wrong_only',
        ctaLabel: 'Ôn câu sai',
        info,
      });
    }

    const recent = [...topicInsights]
      .filter((i) => i.lastPracticedAt && !seen.has(i.topic.id) && i.questionCount > 0)
      .sort((a, b) => Date.parse(b.lastPracticedAt!) - Date.parse(a.lastPracticedAt!));

    for (const info of recent) {
      if (items.length >= 3) break;
      seen.add(info.topic.id);
      items.push({
        reason: `Luyện gần nhất ngày ${formatShortDate(info.lastPracticedAt)}`,
        mode: 'normal',
        ctaLabel: 'Luyện ngay',
        info,
      });
    }

    const unpracticed = topicInsights.filter(
      (i) => i.unpracticedCount > 0 && !seen.has(i.topic.id) && i.questionCount > 0
    );

    for (const info of unpracticed) {
      if (items.length >= 3) break;
      seen.add(info.topic.id);
      items.push({
        reason: `${info.unpracticedCount} câu hỏi chưa ôn`,
        mode: 'normal',
        ctaLabel: 'Luyện ngay',
        info,
      });
    }

    return items;
  }, [topicInsights]);

  const statCards = [
    { label: 'Tổng số môn học', value: metrics.totalSubjects, sub: 'Môn đang quản lý' },
    { label: 'Tổng số chủ đề', value: metrics.totalTopics, sub: 'Bộ câu hỏi hiện có' },
    { label: 'Tổng số câu hỏi', value: metrics.totalQuestions, sub: 'Trong thư viện' },
    { label: 'Câu đã luyện', value: metrics.practicedQuestions, sub: 'Đã từng trả lời' },
    { label: 'Câu từng sai', value: metrics.everWrongQuestions, sub: 'Ghi nhận lịch sử' },
    {
      label: 'Cần ôn tập',
      value: metrics.needsReviewQuestions,
      sub: 'Ưu tiên luyện lại',
      highlight: metrics.needsReviewQuestions > 0,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Trạm Luyện Nhanh Kiến Thức
            </h1>
          </div>
          <p className="text-sm sm:text-base text-slate-600">
            Ôn nhanh – Nhớ lâu – Tự tin kiểm tra. Tự quản lý bộ câu hỏi theo môn học và tập trung
            vào những câu bạn dễ nhầm nhất.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onStartPracticeSetup(undefined, 'normal')}
            disabled={metrics.totalQuestions === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Play className="w-4 h-4" />
            <span>Bắt đầu luyện tập</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <FolderKanban className="w-4 h-4 text-slate-500" />
            <span>Thư viện câu hỏi</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Mở cài đặt"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Cài đặt</span>
          </button>
        </div>
      </section>

      {/* 6 KPI Stat Cards */}
      <section aria-label="Tổng quan dữ liệu học tập">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {statCards.map((card) => (
            <div
              key={card.label}
              className={`bg-white border rounded-xl p-4 ${
                card.highlight ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200'
              }`}
            >
              <p className="text-xs font-medium text-slate-500 truncate">{card.label}</p>
              <p
                className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
                  card.highlight ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">{card.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Continue Learning Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Tiếp tục học</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Gợi ý chủ đề nên ôn ngay dựa trên lịch sử trả lời và các câu chưa luyện của bạn.
            </p>
          </div>
          {metrics.needsReviewQuestions > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('statistics')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0"
            >
              <span>Xem phân tích câu sai</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {continueItems.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="Chưa có chủ đề sẵn sàng luyện tập"
            description="Hãy tạo môn học, thêm chủ đề và câu hỏi trong Thư viện hoặc khôi phục bộ câu hỏi mẫu trong Cài đặt."
            action={
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium whitespace-nowrap"
                >
                  Mở thư viện câu hỏi
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="px-4 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium whitespace-nowrap"
                >
                  Khôi phục dữ liệu mẫu
                </button>
              </>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {continueItems.map(({ info, reason, mode, ctaLabel }) => (
              <div
                key={info.topic.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-indigo-700">{info.subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{info.questionCount} câu hỏi</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {info.topic.name}
                  </h3>
                  <p
                    className={`text-xs font-medium ${
                      mode === 'wrong_only' ? 'text-amber-700' : 'text-slate-600'
                    }`}
                  >
                    {reason}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onStartPracticeSetup(info.topic.id, mode)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      mode === 'wrong_only'
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    {mode === 'wrong_only' ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{ctaLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTopicQuestions(info.topic.id)}
                    className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    Câu hỏi
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Topic Library Preview / Sample Sets Ready to Practice */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Bộ câu hỏi ôn tập</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Mở và luyện tập ngay các chủ đề trong thư viện của bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0"
          >
            <span>Quản lý tất cả</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {topicInsights.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {topicInsights.slice(0, 6).map((item) => (
              <div
                key={item.topic.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{item.subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.questionCount} câu hỏi</span>
                    {item.wrongQuestionsCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 font-medium tabular-nums">
                          {item.wrongQuestionsCount} câu từng sai
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>Cập nhật {formatShortDate(item.topic.updatedAt)}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 truncate">
                    {item.topic.name}
                  </h3>
                  {item.topic.description && (
                    <p className="text-sm text-slate-500 line-clamp-1">{item.topic.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenTopicQuestions(item.topic.id)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    Quản lý câu hỏi
                  </button>
                  <button
                    type="button"
                    disabled={item.questionCount === 0}
                    onClick={() => onStartPracticeSetup(item.topic.id, 'normal')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Luyện ngay</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
