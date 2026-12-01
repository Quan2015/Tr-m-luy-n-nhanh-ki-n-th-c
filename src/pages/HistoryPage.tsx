import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  History,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { AppData, PracticeMode, PracticeSessionRecord } from '../types';
import { formatDateTime, formatDuration, getModeLabel } from '../utils/practiceEngine';

interface HistoryPageProps {
  data: AppData;
  onStartPracticeSetup: (topicId?: string, mode?: PracticeMode) => void;
  onRetryWrongIds: (topicId: string, questionIds: string[]) => void;
}

export function HistoryPage({
  data,
  onStartPracticeSetup,
  onRetryWrongIds,
}: HistoryPageProps) {
  const [selectedMode, setSelectedMode] = useState<'all' | PracticeMode>('all');
  const [inspectSession, setInspectSession] = useState<PracticeSessionRecord | null>(null);
  const [detailTab, setDetailTab] = useState<'wrong' | 'all'>('wrong');

  const existingTopicIds = useMemo(
    () => new Set(data.topics.map((t) => t.id)),
    [data.topics]
  );

  const filteredSessions = useMemo(() => {
    if (selectedMode === 'all') return data.sessionHistory;
    return data.sessionHistory.filter((s) => s.mode === selectedMode);
  }, [data.sessionHistory, selectedMode]);

  const inspectWrongResults = useMemo(
    () => inspectSession?.questionResults.filter((r) => !r.isCorrect) ?? [],
    [inspectSession]
  );

  const displayedResults =
    inspectSession
      ? detailTab === 'wrong'
        ? inspectWrongResults
        : inspectSession.questionResults
      : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Lịch sử luyện tập</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Xem lại chi tiết từng phiên làm bài, câu trả lời sai và điểm kinh nghiệm đã tích lũy.
          </p>
        </div>

        <button
          type="button"
          disabled={data.questions.length === 0}
          onClick={() => onStartPracticeSetup(undefined, 'normal')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Play className="w-4 h-4" />
          <span>Luyện tập mới</span>
        </button>
      </div>

      {/* Mode Filter */}
      {data.sessionHistory.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: `Tất cả (${data.sessionHistory.length})` },
              { id: 'normal', label: 'Luyện bình thường' },
              { id: 'wrong_only', label: 'Chỉ ôn câu sai' },
              { id: 'mixed', label: 'Hỗn hợp' },
              { id: 'retry_wrong', label: 'Ôn câu vừa sai' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedMode(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedMode === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Sessions List */}
      {data.sessionHistory.length === 0 ? (
        <EmptyState
          icon={<History className="w-6 h-6" />}
          title="Chưa có phiên luyện tập nào"
          description="Mỗi khi bạn hoàn thành một bài luyện tập, kết quả chi tiết cùng số XP kiếm được sẽ được lưu lại tại đây."
          action={
            <button
              type="button"
              disabled={data.questions.length === 0}
              onClick={() => onStartPracticeSetup(undefined, 'normal')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium"
            >
              <Play className="w-4 h-4" />
              <span>Bắt đầu phiên đầu tiên</span>
            </button>
          }
        />
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          icon={<History className="w-6 h-6" />}
          title="Không có phiên nào ở chế độ này"
          description="Chuyển về bộ lọc 'Tất cả' để xem toàn bộ lịch sử luyện tập của bạn."
          action={
            <button
              type="button"
              onClick={() => setSelectedMode('all')}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium"
            >
              Xem tất cả phiên
            </button>
          }
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {filteredSessions.map((session) => {
            const topicExists = existingTopicIds.has(session.topicId);
            const wrongCountInSession = session.questionResults.filter((r) => !r.isCorrect).length;
            return (
              <div
                key={session.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/70 transition-colors"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {formatDateTime(session.completedAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-indigo-700 dark:text-indigo-300">{session.subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getModeLabel(session.mode)}</span>
                  </div>

                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {session.topicName}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-mono tabular-nums">
                      Đúng:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {session.correctCount}/{session.totalQuestions}
                      </strong>
                    </span>
                    <span className="font-mono tabular-nums">
                      Tỷ lệ:{' '}
                      <strong
                        className={
                          session.accuracy >= 80
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : session.accuracy >= 50
                              ? 'text-indigo-700 dark:text-indigo-300'
                              : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {session.accuracy}%
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDuration(session.timeSpentSeconds)}
                    </span>
                    {(session.xpEarned ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums font-medium text-indigo-700 dark:text-indigo-300">
                        <Sparkles className="w-3.5 h-3.5" />+{session.xpEarned} XP
                      </span>
                    )}
                    {(session.maxCombo ?? 0) >= 2 && (
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        <Flame className="w-3.5 h-3.5" />
                        Combo x{session.maxCombo}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setInspectSession(session);
                      setDetailTab(wrongCountInSession > 0 ? 'wrong' : 'all');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>
                      Xem chi tiết{wrongCountInSession > 0 ? ` (${wrongCountInSession} sai)` : ''}
                    </span>
                  </button>

                  {topicExists && (
                    <button
                      type="button"
                      onClick={() => onStartPracticeSetup(session.topicId, 'normal')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Luyện lại</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Session Detail Modal */}
      <Modal
        open={Boolean(inspectSession)}
        onClose={() => setInspectSession(null)}
        title={inspectSession ? inspectSession.topicName : 'Chi tiết phiên luyện'}
        description={
          inspectSession
            ? `${inspectSession.subjectName} · ${getModeLabel(inspectSession.mode)} · ${formatDateTime(inspectSession.completedAt)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {inspectSession && (
          <div className="space-y-5">
            {/* Compact metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Kết quả</p>
                <p className="mt-0.5 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {inspectSession.correctCount}/{inspectSession.totalQuestions}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Chính xác</p>
                <p className="mt-0.5 text-base font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {inspectSession.accuracy}%
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Thời gian</p>
                <p className="mt-0.5 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatDuration(inspectSession.timeSpentSeconds)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/70">
                <p className="text-xs text-indigo-700 dark:text-indigo-300">XP nhận được</p>
                <p className="mt-0.5 text-base font-bold font-mono tabular-nums text-indigo-800 dark:text-indigo-300">
                  +{inspectSession.xpEarned ?? 0} XP
                </p>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setDetailTab('wrong')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    detailTab === 'wrong'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Câu sai / bỏ qua ({inspectWrongResults.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('all')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    detailTab === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Toàn bộ bài ({inspectSession.questionResults.length})
                </button>
              </div>

              {existingTopicIds.has(inspectSession.topicId) && inspectWrongResults.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const topicId = inspectSession.topicId;
                    const ids = inspectWrongResults.map((r) => r.questionId);
                    setInspectSession(null);
                    onRetryWrongIds(topicId, ids);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ôn lại các câu sai này</span>
                </button>
              )}
            </div>

            {/* Question List */}
            {displayedResults.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-100 dark:border-slate-800">
                Không có câu sai trong phiên luyện tập này.
              </div>
            ) : (
              <div className="space-y-3">
                {displayedResults.map((item, idx) => (
                  <div
                    key={`${item.questionId}-${idx}`}
                    className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                  >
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

                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {item.questionContent}
                    </p>

                    <div className="text-xs space-y-1">
                      <p className="text-slate-600 dark:text-slate-300">
                        Bạn chọn:{' '}
                        <strong
                          className={
                            item.isCorrect
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : item.selectedAnswer
                                ? 'text-red-700 dark:text-red-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {item.selectedAnswer
                            ? `${item.selectedAnswer}. ${item.options[item.selectedAnswer]}`
                            : 'Chưa chọn'}
                        </strong>
                      </p>
                      <p className="text-emerald-700 dark:text-emerald-400">
                        Đáp án đúng:{' '}
                        <strong>
                          {item.correctAnswer}. {item.options[item.correctAnswer]}
                        </strong>
                      </p>
                    </div>

                    {item.explanation && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-md leading-relaxed">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">Giải thích: </span>
                        {item.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
