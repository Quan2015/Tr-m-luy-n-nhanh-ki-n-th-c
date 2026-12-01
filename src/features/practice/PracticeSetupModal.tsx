import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Clock, Layers, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import {
  AppData,
  PracticeConfig,
  PracticeMode,
  QuestionCountOption,
  TimeLimitOption,
} from '../../types';
import { selectQuestionsForSession } from '../../utils/practiceEngine';

interface PracticeSetupModalProps {
  open: boolean;
  onClose: () => void;
  data: AppData;
  initialTopicId?: string;
  initialMode?: PracticeMode;
  onStartSession: (config: PracticeConfig) => void;
}

const COUNT_OPTIONS: Array<{ value: QuestionCountOption; label: string }> = [
  { value: 5, label: '5 câu' },
  { value: 10, label: '10 câu' },
  { value: 15, label: '15 câu' },
  { value: 'all', label: 'Tất cả' },
];

const TIME_OPTIONS: Array<{ value: TimeLimitOption; label: string }> = [
  { value: 0, label: 'Không giới hạn' },
  { value: 180, label: '3 phút' },
  { value: 300, label: '5 phút' },
  { value: 600, label: '10 phút' },
];

export function PracticeSetupModal({
  open,
  onClose,
  data,
  initialTopicId,
  initialMode,
  onStartSession,
}: PracticeSetupModalProps) {
  const [topicId, setTopicId] = useState('');
  const [mode, setMode] = useState<PracticeMode>('normal');
  const [questionCount, setQuestionCount] = useState<QuestionCountOption>(
    data.appSettings.defaultQuestionCount
  );
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<TimeLimitOption>(
    data.appSettings.defaultTimeLimit
  );

  const subjectMap = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s.name])),
    [data.subjects]
  );

  useEffect(() => {
    if (open) {
      const validInitial =
        initialTopicId && data.topics.some((t) => t.id === initialTopicId)
          ? initialTopicId
          : data.topics[0]?.id ?? '';
      setTopicId(validInitial);
      setMode(initialMode && initialMode !== 'retry_wrong' ? initialMode : 'normal');
      setQuestionCount(data.appSettings.defaultQuestionCount);
      setTimeLimitSeconds(data.appSettings.defaultTimeLimit);
    }
  }, [open, initialTopicId, initialMode, data.topics, data.appSettings]);

  const topicQuestions = useMemo(
    () => data.questions.filter((q) => q.topicId === topicId),
    [data.questions, topicId]
  );

  const wrongQuestionsCount = useMemo(
    () => topicQuestions.filter((q) => (data.questionStats[q.id]?.wrongCount ?? 0) > 0).length,
    [topicQuestions, data.questionStats]
  );

  const previewSelection = useMemo(
    () =>
      selectQuestionsForSession(topicQuestions, data.questionStats, {
        topicId,
        mode,
        questionCount,
        timeLimitSeconds,
      }),
    [topicQuestions, data.questionStats, topicId, mode, questionCount, timeLimitSeconds]
  );

  const canStart = Boolean(topicId) && previewSelection.questions.length > 0;

  const modes: Array<{
    id: PracticeMode;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'normal',
      title: 'Luyện tập bình thường',
      desc: `Lấy ngẫu nhiên từ ${topicQuestions.length} câu hỏi trong chủ đề.`,
      icon: Layers,
    },
    {
      id: 'wrong_only',
      title: 'Chỉ ôn câu sai',
      desc: `Ưu tiên câu hay sai nhất (${wrongQuestionsCount} câu từng sai).`,
      icon: RotateCcw,
    },
    {
      id: 'mixed',
      title: 'Luyện tập hỗn hợp',
      desc: 'Kết hợp câu cần ôn tập cùng câu hỏi mới chưa luyện.',
      icon: Shuffle,
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thiết lập phiên luyện tập"
      description="Chọn chủ đề, chế độ ôn tập, số câu hỏi và thời gian phù hợp trước khi bắt đầu."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Topic selector */}
        <div>
          <label htmlFor="practice-topic" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Chủ đề ôn tập
          </label>
          <select
            id="practice-topic"
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {data.topics.length === 0 && <option value="">Chưa có chủ đề nào</option>}
            {data.topics.map((t) => {
              const count = data.questions.filter((q) => q.topicId === t.id).length;
              const subj = subjectMap.get(t.subjectId) ?? 'Môn học';
              return (
                <option key={t.id} value={t.id}>
                  {subj} — {t.name} ({count} câu)
                </option>
              );
            })}
          </select>
        </div>

        {/* Mode selection */}
        <div>
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Chế độ luyện tập</span>
          <div className="grid grid-cols-1 gap-2">
            {modes.map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/45 border-indigo-500 text-slate-900 dark:text-slate-100'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      active ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Question count */}
        <div>
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Số lượng câu hỏi</span>
          <div className="grid grid-cols-4 gap-2">
            {COUNT_OPTIONS.map((opt) => {
              const active = questionCount === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setQuestionCount(opt.value)}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Time limit */}
        <div>
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Giới hạn thời gian
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TIME_OPTIONS.map((opt) => {
              const active = timeLimitSeconds === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTimeLimitSeconds(opt.value)}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.value > 0 && <Clock className="w-3.5 h-3.5 shrink-0" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Notice / Empty Validation Banner */}
        {previewSelection.emptyReason && (
          <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="leading-relaxed">{previewSelection.emptyReason}</p>
              {mode === 'wrong_only' && topicQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMode('normal')}
                  className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-300 underline"
                >
                  Chuyển sang Luyện tập bình thường
                </button>
              )}
            </div>
          </div>
        )}

        {!previewSelection.emptyReason && previewSelection.notice && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
            {previewSelection.notice}
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {canStart
              ? `Sẵn sàng: ${previewSelection.questions.length} câu hỏi`
              : 'Chưa thể bắt đầu phiên'}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!canStart}
              onClick={() => {
                if (!canStart) return;
                onStartSession({
                  topicId,
                  mode,
                  questionCount,
                  timeLimitSeconds,
                });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>Bắt đầu ngay</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
