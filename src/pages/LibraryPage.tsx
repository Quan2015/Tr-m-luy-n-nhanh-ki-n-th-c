import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Edit3,
  FolderPlus,
  ListChecks,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { AiGenerateQuestionsModal } from '../features/questions/AiGenerateQuestionsModal';
import { SubjectFormModal } from '../features/subjects/SubjectFormModal';
import { TopicFormModal } from '../features/topics/TopicFormModal';
import { AppStore } from '../hooks/useAppStore';
import { PracticeMode, Subject, Topic } from '../types';
import { formatShortDate, getQuestionMasteryStatus } from '../utils/practiceEngine';

interface LibraryPageProps {
  store: AppStore;
  onOpenTopicQuestions: (topicId: string) => void;
  onStartPracticeSetup: (topicId: string, mode?: PracticeMode) => void;
}

export function LibraryPage({
  store,
  onOpenTopicQuestions,
  onStartPracticeSetup,
}: LibraryPageProps) {
  const { data, authUser, cloudSyncStatus } = store;

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Reset filters whenever active account changes
  useEffect(() => {
    setSelectedSubjectId('all');
    setSearchQuery('');
  }, [authUser?.uid]);

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);

  // Topic modal state
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null);

  // AI question generation modal state
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiTargetTopicId, setAiTargetTopicId] = useState<string | undefined>(undefined);

  const subjectMap = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s])),
    [data.subjects]
  );

  // Reset selected filter if subject was deleted
  const activeSubjectFilter =
    selectedSubjectId === 'all' || subjectMap.has(selectedSubjectId)
      ? selectedSubjectId
      : 'all';

  const topicStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { total: number; wrongCount: number; needsReviewCount: number }
    >();
    for (const topic of data.topics) {
      map.set(topic.id, { total: 0, wrongCount: 0, needsReviewCount: 0 });
    }
    for (const q of data.questions) {
      const entry = map.get(q.topicId);
      if (!entry) continue;
      entry.total += 1;
      const stat = data.questionStats[q.id];
      if (stat && stat.wrongCount > 0) entry.wrongCount += 1;
      if (getQuestionMasteryStatus(stat) === 'needs_review') entry.needsReviewCount += 1;
    }
    return map;
  }, [data.topics, data.questions, data.questionStats]);

  const subjectCountsMap = useMemo(() => {
    const map = new Map<string, { topicCount: number; questionCount: number }>();
    for (const s of data.subjects) {
      map.set(s.id, { topicCount: 0, questionCount: 0 });
    }
    for (const t of data.topics) {
      const entry = map.get(t.subjectId);
      if (entry) {
        entry.topicCount += 1;
        entry.questionCount += topicStatsMap.get(t.id)?.total ?? 0;
      }
    }
    return map;
  }, [data.subjects, data.topics, topicStatsMap]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.topics.filter((topic) => {
      if (activeSubjectFilter !== 'all' && topic.subjectId !== activeSubjectFilter) {
        return false;
      }
      if (!q) return true;
      const subjectName = subjectMap.get(topic.subjectId)?.name.toLowerCase() ?? '';
      return (
        topic.name.toLowerCase().includes(q) ||
        topic.description.toLowerCase().includes(q) ||
        subjectName.includes(q)
      );
    });
  }, [data.topics, activeSubjectFilter, searchQuery, subjectMap]);

  const activeSubjectObj =
    activeSubjectFilter !== 'all' ? subjectMap.get(activeSubjectFilter) ?? null : null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Thư viện môn học & chủ đề
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {authUser ? (
              <>
                Thư viện riêng của{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {authUser.email || data.profile.displayName}
                </span>
                {' · '}
                {cloudSyncStatus === 'syncing'
                  ? 'Đang tải dữ liệu từ đám mây...'
                  : cloudSyncStatus === 'synced'
                    ? 'Tự động đồng bộ riêng biệt theo tài khoản'
                    : cloudSyncStatus === 'unverified'
                      ? 'Lưu riêng trên trình duyệt (chờ xác minh email để đồng bộ)'
                      : 'Đang lưu riêng trên trình duyệt'}
              </>
            ) : (
              'Thư viện cục bộ trên trình duyệt · Mỗi tài khoản đăng nhập sẽ có danh sách môn học và câu hỏi riêng biệt.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={data.topics.length === 0}
            onClick={() => {
              setAiTargetTopicId(filteredTopics[0]?.id ?? data.topics[0]?.id);
              setAiModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/70 disabled:opacity-50 disabled:cursor-not-allowed text-indigo-700 dark:text-indigo-300 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Tạo câu hỏi bằng AI</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingSubject(null);
              setSubjectModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Thêm môn học</span>
          </button>
          <button
            type="button"
            disabled={data.subjects.length === 0}
            onClick={() => {
              setEditingTopic(null);
              setTopicModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo chủ đề mới</span>
          </button>
        </div>
      </div>

      {/* Subject Filter Bar & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Interactive Subject Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setSelectedSubjectId('all')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeSubjectFilter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              Tất cả ({data.topics.length})
            </button>
            {data.subjects.map((subject) => {
              const count = subjectCountsMap.get(subject.id)?.topicCount ?? 0;
              const isSelected = activeSubjectFilter === subject.id;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(subject.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                  }`}
                >
                  {subject.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm môn học hoặc chủ đề..."
              className="w-full pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Selected Subject Management Strip */}
        {activeSubjectObj && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Môn học đang chọn</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {subjectCountsMap.get(activeSubjectObj.id)?.topicCount ?? 0} chủ đề
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {subjectCountsMap.get(activeSubjectObj.id)?.questionCount ?? 0} câu hỏi
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                {activeSubjectObj.name}
                {activeSubjectObj.description ? ` — ${activeSubjectObj.description}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  store.exportData('subject', activeSubjectObj.id, activeSubjectObj.name)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất môn này</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingSubject(activeSubjectObj);
                  setSubjectModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Sửa môn</span>
              </button>
              <button
                type="button"
                onClick={() => setDeletingSubject(activeSubjectObj)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-800/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/60 text-xs font-medium text-red-600 dark:text-red-400 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa môn</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Subjects Empty State */}
      {data.subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="Chưa có môn học nào"
          description="Bắt đầu bằng việc tạo môn học đầu tiên (ví dụ: Toán học, Lịch sử, Tiếng Anh), sau đó thêm các chủ đề và câu hỏi."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingSubject(null);
                setSubjectModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Tạo môn học đầu tiên</span>
            </button>
          }
        />
      ) : filteredTopics.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title={searchQuery.trim() ? 'Không tìm thấy chủ đề phù hợp' : 'Chưa có chủ đề nào'}
          description={
            searchQuery.trim()
              ? `Không có chủ đề nào khớp với từ khóa "${searchQuery.trim()}".`
              : 'Hãy tạo chủ đề đầu tiên cho môn học này để bắt đầu thêm câu hỏi trắc nghiệm.'
          }
          action={
            searchQuery.trim() ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium"
              >
                Xóa từ khóa tìm kiếm
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingTopic(null);
                  setTopicModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo chủ đề mới</span>
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTopics.map((topic) => {
            const subjectName = subjectMap.get(topic.subjectId)?.name ?? 'Chưa phân loại';
            const stats = topicStatsMap.get(topic.id) ?? {
              total: 0,
              wrongCount: 0,
              needsReviewCount: 0,
            };

            return (
              <article
                key={topic.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-indigo-700 dark:text-indigo-300">{subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{stats.total} câu hỏi</span>
                    {stats.wrongCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                          {stats.wrongCount} câu từng sai
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>Cập nhật {formatShortDate(topic.updatedAt)}</span>
                  </div>

                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {topic.name}
                  </h2>

                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {topic.description || 'Chưa có mô tả cho chủ đề này.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={stats.total === 0}
                      onClick={() => onStartPracticeSetup(topic.id, 'normal')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Luyện tập</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTopicQuestions(topic.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <ListChecks className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Quản lý câu hỏi</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Tạo câu hỏi bằng AI cho chủ đề này"
                      aria-label={`Tạo câu hỏi bằng AI cho ${topic.name}`}
                      onClick={() => {
                        setAiTargetTopicId(topic.id);
                        setAiModalOpen(true);
                      }}
                      className="p-2 rounded-lg text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Xuất chủ đề ra JSON"
                      aria-label={`Xuất chủ đề ${topic.name}`}
                      onClick={() => store.exportData('topic', topic.id, topic.name)}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Chỉnh sửa chủ đề"
                      aria-label={`Chỉnh sửa chủ đề ${topic.name}`}
                      onClick={() => {
                        setEditingTopic(topic);
                        setTopicModalOpen(true);
                      }}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Xóa chủ đề"
                      aria-label={`Xóa chủ đề ${topic.name}`}
                      onClick={() => setDeletingTopic(topic)}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <SubjectFormModal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        editingSubject={editingSubject}
        existingNames={data.subjects.map((s) => s.name)}
        onSubmit={(name, description) => {
          if (editingSubject) {
            store.updateSubject(editingSubject.id, name, description);
          } else {
            const created = store.addSubject(name, description);
            if (created) setSelectedSubjectId(created.id);
          }
        }}
      />

      <TopicFormModal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        subjects={data.subjects}
        defaultSubjectId={activeSubjectFilter !== 'all' ? activeSubjectFilter : data.subjects[0]?.id}
        editingTopic={editingTopic}
        onSubmit={(subjectId, name, description) => {
          if (editingTopic) {
            store.updateTopic(editingTopic.id, subjectId, name, description);
          } else {
            store.addTopic(subjectId, name, description);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        title="Xóa môn học?"
        message={
          deletingSubject
            ? `Bạn có chắc chắn muốn xóa môn "${deletingSubject.name}"? Tất cả chủ đề và câu hỏi thuộc môn học này cũng sẽ bị xóa vĩnh viễn.`
            : ''
        }
        confirmLabel="Xóa môn học"
        onConfirm={() => {
          if (deletingSubject) {
            store.deleteSubject(deletingSubject.id);
            setSelectedSubjectId('all');
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingTopic)}
        onClose={() => setDeletingTopic(null)}
        title="Xóa chủ đề?"
        message={
          deletingTopic
            ? `Bạn có chắc chắn muốn xóa chủ đề "${deletingTopic.name}" và toàn bộ câu hỏi bên trong? Thao tác này không thể hoàn tác.`
            : ''
        }
        confirmLabel="Xóa chủ đề"
        onConfirm={() => {
          if (deletingTopic) {
            store.deleteTopic(deletingTopic.id);
          }
        }}
      />
      <AiGenerateQuestionsModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        subjects={data.subjects}
        topics={data.topics}
        defaultTopicId={aiTargetTopicId}
        onSaveQuestions={(inputs) => store.addQuestionsBatch(inputs)}
      />
    </div>
  );
}
