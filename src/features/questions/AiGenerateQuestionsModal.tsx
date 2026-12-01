import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { QuestionInput } from '../../hooks/useAppStore';
import { OPTION_KEYS, OptionKey, QuestionOptions, Subject, Topic } from '../../types';

type DifficultyOption = 'easy' | 'medium' | 'hard' | 'mixed';

interface GeneratedDraft {
  id: string;
  selected: boolean;
  content: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  explanation: string;
}

interface AiGenerateQuestionsModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  topics: Topic[];
  defaultTopicId?: string;
  onSaveQuestions: (inputs: QuestionInput[]) => void;
}

const COUNT_CHOICES = [3, 5, 8, 10] as const;

const DIFFICULTY_CHOICES: Array<{ value: DifficultyOption; label: string }> = [
  { value: 'mixed', label: 'Hỗn hợp' },
  { value: 'easy', label: 'Cơ bản' },
  { value: 'medium', label: 'Trung bình' },
  { value: 'hard', label: 'Nâng cao' },
];

export function AiGenerateQuestionsModal({
  open,
  onClose,
  subjects,
  topics,
  defaultTopicId,
  onSaveQuestions,
}: AiGenerateQuestionsModalProps) {
  const [topicId, setTopicId] = useState(defaultTopicId ?? topics[0]?.id ?? '');
  const [notes, setNotes] = useState('');
  const [count, setCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<DifficultyOption>('mixed');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<GeneratedDraft[]>([]);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  useEffect(() => {
    if (open) {
      setTopicId(defaultTopicId && topics.some((t) => t.id === defaultTopicId)
        ? defaultTopicId
        : topics[0]?.id ?? '');
      setError(null);
      setDrafts([]);
      setNotes('');
      setCount(5);
      setDifficulty('mixed');
    }
  }, [open, defaultTopicId, topics]);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === topicId) ?? null,
    [topics, topicId]
  );

  const selectedSubject = useMemo(
    () => (selectedTopic ? subjectMap.get(selectedTopic.subjectId) ?? null : null),
    [selectedTopic, subjectMap]
  );

  const selectedCount = useMemo(
    () => drafts.filter((d) => d.selected).length,
    [drafts]
  );

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic) {
      setError('Vui lòng chọn chủ đề để lưu câu hỏi.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/ai/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: selectedSubject?.name ?? '',
          topicName: selectedTopic.name,
          topicDescription: selectedTopic.description,
          notes: notes.trim(),
          count,
          difficulty,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        questions?: Array<{
          content: string;
          options: QuestionOptions;
          correctAnswer: OptionKey;
          explanation: string;
        }>;
        error?: string;
      };

      if (!response.ok || !Array.isArray(payload.questions) || payload.questions.length === 0) {
        setError(
          payload.error || 'Không thể tạo câu hỏi bằng AI lúc này. Vui lòng thử lại.'
        );
        return;
      }

      setDrafts(
        payload.questions.map((q, idx) => ({
          id: `draft_${Date.now()}_${idx}`,
          selected: true,
          content: q.content,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        }))
      );
    } catch {
      setError('Không thể kết nối đến máy chủ tạo câu hỏi AI. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const toggleDraft = (id: string) => {
    setDrafts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleSaveSelected = () => {
    if (!selectedTopic) return;
    const chosen = drafts.filter((d) => d.selected);
    if (chosen.length === 0) return;

    onSaveQuestions(
      chosen.map((item) => ({
        topicId: selectedTopic.id,
        content: item.content,
        options: item.options,
        correctAnswer: item.correctAnswer,
        explanation: item.explanation,
      }))
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tạo câu hỏi trắc nghiệm bằng AI"
      description="AI tự động biên soạn câu hỏi 4 đáp án kèm lời giải thích theo chủ đề hoặc nội dung bài học của bạn."
      maxWidthClass="max-w-2xl"
    >
      {topics.length === 0 ? (
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
          Bạn cần tạo ít nhất một môn học và một chủ đề trước khi dùng AI tạo câu hỏi.
        </div>
      ) : drafts.length === 0 ? (
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label
              htmlFor="ai-topic-select"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Chủ đề đích <span className="text-red-500">*</span>
            </label>
            <select
              id="ai-topic-select"
              value={topicId}
              disabled={loading}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {topics.map((t) => {
                const subName = subjectMap.get(t.subjectId)?.name;
                return (
                  <option key={t.id} value={t.id}>
                    {subName ? `${subName} — ${t.name}` : t.name}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Số lượng câu hỏi
              </span>
              <div className="grid grid-cols-4 gap-2">
                {COUNT_CHOICES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    disabled={loading}
                    onClick={() => setCount(c)}
                    className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors tabular-nums ${
                      count === c
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {c} câu
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Độ khó</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DIFFICULTY_CHOICES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={loading}
                    onClick={() => setDifficulty(opt.value)}
                    className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      difficulty === opt.value
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="ai-notes-input"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Nội dung kiến thức / ghi chú trọng tâm (không bắt buộc)
            </label>
            <textarea
              id="ai-notes-input"
              rows={4}
              maxLength={4000}
              disabled={loading}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Tập trung vào công thức định luật Ohm, bài tập tính cường độ dòng điện, hoặc dán trực tiếp đoạn tóm tắt bài học vào đây..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Nếu để trống, AI sẽ tự động tạo câu hỏi bám sát tên môn học và chủ đề bạn đã chọn.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/45 border border-red-200 dark:border-red-800/70 text-xs text-red-800 dark:text-red-300 flex items-start gap-2 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang biên soạn câu hỏi...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Tạo {count} câu hỏi với AI</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Xem trước {drafts.length} câu hỏi AI đề xuất
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chủ đề: <span className="font-medium text-slate-700 dark:text-slate-300">{selectedTopic?.name}</span> ·
                Đã chọn <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">{selectedCount}</span>/{drafts.length} câu
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrafts([])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Tạo lại</span>
            </button>
          </div>

          <div className="space-y-3 max-h-[52vh] overflow-y-auto pr-1">
            {drafts.map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-xl border p-4 space-y-3 transition-colors ${
                  item.selected
                    ? 'border-indigo-200 dark:border-indigo-800/70 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 opacity-65'
                }`}
              >
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={() => toggleDraft(item.id)}
                    className="mt-1 rounded border-slate-300 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Câu {idx + 1}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug mt-0.5">
                      {item.content}
                    </p>
                  </div>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-6">
                  {OPTION_KEYS.map((key) => {
                    const isCorrect = item.correctAnswer === key;
                    return (
                      <div
                        key={key}
                        className={`px-3 py-1.5 rounded-lg border text-xs flex items-start gap-2 ${
                          isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100 font-medium'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="font-mono font-semibold shrink-0">{key}.</span>
                        <span className="flex-1">{item.options[key]}</span>
                        {isCorrect && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />}
                      </div>
                    );
                  })}
                </div>

                {item.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 pl-6 leading-relaxed">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Giải thích: </span>
                    {item.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={handleSaveSelected}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>Lưu {selectedCount} câu hỏi vào chủ đề</span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
