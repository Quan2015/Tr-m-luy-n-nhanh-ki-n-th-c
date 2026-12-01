import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  FileQuestion,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { AiGenerateQuestionsModal } from '../features/questions/AiGenerateQuestionsModal';
import { QuestionFormModal } from '../features/questions/QuestionFormModal';
import { AppStore } from '../hooks/useAppStore';
import { OPTION_KEYS, PracticeMode, Question, QuestionMasteryStatus } from '../types';
import {
  formatShortDate,
  getMasteryLabel,
  getQuestionMasteryStatus,
} from '../utils/practiceEngine';

interface QuestionManagerPageProps {
  store: AppStore;
  topicId: string;
  onSelectTopic: (topicId: string) => void;
  onBackToLibrary: () => void;
  onStartPracticeSetup: (topicId: string, mode?: PracticeMode) => void;
}

type StatusFilter = 'all' | QuestionMasteryStatus;

export function QuestionManagerPage({
  store,
  topicId,
  onSelectTopic,
  onBackToLibrary,
  onStartPracticeSetup,
}: QuestionManagerPageProps) {
  const { data } = store;

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [deletingQuestion, setDeletingQuestion] = useState<Question | null>(null);

  const topic = useMemo(
    () => data.topics.find((t) => t.id === topicId) ?? data.topics[0] ?? null,
    [data.topics, topicId]
  );

  const subject = useMemo(
    () => (topic ? data.subjects.find((s) => s.id === topic.subjectId) ?? null : null),
    [data.subjects, topic]
  );

  const topicQuestions = useMemo(() => {
    if (!topic) return [];
    return data.questions.filter((q) => q.topicId === topic.id);
  }, [data.questions, topic]);

  const countsByStatus = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: topicQuestions.length,
      unpracticed: 0,
      needs_review: 0,
      improving: 0,
      mastered: 0,
    };
    for (const q of topicQuestions) {
      const status = getQuestionMasteryStatus(data.questionStats[q.id]);
      counts[status] += 1;
    }
    return counts;
  }, [topicQuestions, data.questionStats]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topicQuestions.filter((item) => {
      const status = getQuestionMasteryStatus(data.questionStats[item.id]);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.content.toLowerCase().includes(q) ||
        item.options.A.toLowerCase().includes(q) ||
        item.options.B.toLowerCase().includes(q) ||
        item.options.C.toLowerCase().includes(q) ||
        item.options.D.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q)
      );
    });
  }, [topicQuestions, searchQuery, statusFilter, data.questionStats]);

  if (!topic) {
    return (
      <EmptyState
        icon={<FileQuestion className="w-6 h-6" />}
        title="Chưa có chủ đề để quản lý câu hỏi"
        description="Vui lòng tạo ít nhất một môn học và chủ đề trong Thư viện trước khi thêm câu hỏi."
        action={
          <button
            type="button"
            onClick={onBackToLibrary}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            Quay về thư viện
          </button>
        }
      />
    );
  }

  const filterOptions: Array<{ key: StatusFilter; label: string }> = [
    { key: 'all', label: `Tất cả (${countsByStatus.all})` },
    { key: 'needs_review', label: `Cần ôn (${countsByStatus.needs_review})` },
    { key: 'unpracticed', label: `Chưa luyện (${countsByStatus.unpracticed})` },
    { key: 'improving', label: `Đang cải thiện (${countsByStatus.improving})` },
    { key: 'mastered', label: `Đã nắm vững (${countsByStatus.mastered})` },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại Thư viện</span>
          </button>

          {data.topics.length > 1 && (
            <div className="flex items-center gap-2">
              <label htmlFor="switch-topic" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Chuyển chủ đề:
              </label>
              <select
                id="switch-topic"
                value={topic.id}
                onChange={(e) => onSelectTopic(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {data.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-indigo-700 dark:text-indigo-300">{subject?.name ?? 'Môn học'}</span>
              <span aria-hidden="true">/</span>
              <span className="tabular-nums">{topicQuestions.length} câu hỏi</span>
              {countsByStatus.needs_review > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                    {countsByStatus.needs_review} câu cần ôn
                  </span>
                </>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">{topic.name}</h1>
            {topic.description && (
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">{topic.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={topicQuestions.length === 0}
              onClick={() => onStartPracticeSetup(topic.id, 'normal')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Luyện chủ đề này</span>
            </button>
            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Tạo bằng AI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingQuestion(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm câu hỏi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatusFilter(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === opt.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm nội dung câu hỏi hoặc đáp án..."
            className="w-full pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Question List */}
      {topicQuestions.length === 0 ? (
        <EmptyState
          icon={<FileQuestion className="w-6 h-6" />}
          title="Chủ đề này chưa có câu hỏi nào"
          description="Hãy thêm câu hỏi trắc nghiệm đầu tiên để bắt đầu ôn tập và theo dõi kết quả."
          action={
            <>
              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-sm font-medium"
              >
                <Sparkles className="w-4 h-4" />
                <span>Tạo câu hỏi bằng AI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm câu hỏi đầu tiên</span>
              </button>
            </>
          }
        />
      ) : filteredQuestions.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="Không có câu hỏi khớp bộ lọc"
          description="Thử xóa từ khóa tìm kiếm hoặc chuyển sang bộ lọc 'Tất cả' để xem đầy đủ danh sách câu hỏi."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium"
            >
              Đặt lại bộ lọc
            </button>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {filteredQuestions.map((question, index) => {
            const stat = data.questionStats[question.id];
            const status = getQuestionMasteryStatus(stat);
            const statusColorClass =
              status === 'needs_review'
                ? 'text-amber-700 dark:text-amber-400 font-medium'
                : status === 'mastered'
                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                  : status === 'improving'
                    ? 'text-indigo-700 dark:text-indigo-300 font-medium'
                    : 'text-slate-500 dark:text-slate-400';

            return (
              <article
                key={question.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                        Câu {index + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={statusColorClass}>{getMasteryLabel(status)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Đã luyện: {stat?.totalAttempts ?? 0}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`tabular-nums ${
                          (stat?.wrongCount ?? 0) > 0 ? 'text-red-600 dark:text-red-400 font-medium' : ''
                        }`}
                      >
                        Trả lời sai: {stat?.wrongCount ?? 0}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Cập nhật {formatShortDate(question.updatedAt)}</span>
                    </div>

                    <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                      {question.content}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title="Chỉnh sửa câu hỏi"
                      aria-label="Chỉnh sửa câu hỏi"
                      onClick={() => {
                        setEditingQuestion(question);
                        setFormOpen(true);
                      }}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Xóa câu hỏi"
                      aria-label="Xóa câu hỏi"
                      onClick={() => setDeletingQuestion(question)}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 4 Options grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPTION_KEYS.map((key) => {
                    const isCorrect = question.correctAnswer === key;
                    return (
                      <div
                        key={key}
                        className={`px-3.5 py-2 rounded-lg border text-sm flex items-start gap-2.5 ${
                          isCorrect
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100 font-medium'
                            : 'bg-slate-50/60 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`font-mono text-xs font-semibold mt-0.5 shrink-0 ${
                            isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {key}.
                        </span>
                        <span className="flex-1 leading-snug">{question.options[key]}</span>
                        {isCorrect && (
                          <Check
                            className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                            aria-label="Đáp án đúng"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {question.explanation && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-lg px-3.5 py-2.5 leading-relaxed">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Giải thích: </span>
                    {question.explanation}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <QuestionFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        topics={data.topics}
        defaultTopicId={topic.id}
        editingQuestion={editingQuestion}
        onSubmit={(input) => {
          if (editingQuestion) {
            store.updateQuestion(editingQuestion.id, input);
          } else {
            store.addQuestion(input);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingQuestion)}
        onClose={() => setDeletingQuestion(null)}
        title="Xóa câu hỏi?"
        message="Bạn có chắc chắn muốn xóa câu hỏi này khỏi chủ đề? Lịch sử ôn tập của câu hỏi cũng sẽ bị xóa."
        confirmLabel="Xóa câu hỏi"
        onConfirm={() => {
          if (deletingQuestion) {
            store.deleteQuestion(deletingQuestion.id);
          }
        }}
      />
      <AiGenerateQuestionsModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        subjects={data.subjects}
        topics={data.topics}
        defaultTopicId={topic.id}
        onSaveQuestions={(inputs) => store.addQuestionsBatch(inputs)}
      />
    </div>
  );
}
