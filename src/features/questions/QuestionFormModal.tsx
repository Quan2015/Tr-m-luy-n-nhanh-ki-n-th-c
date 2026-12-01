import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { QuestionInput } from '../../hooks/useAppStore';
import { OPTION_KEYS, OptionKey, Question, Topic } from '../../types';

interface QuestionFormModalProps {
  open: boolean;
  onClose: () => void;
  topics: Topic[];
  defaultTopicId: string;
  editingQuestion: Question | null;
  onSubmit: (input: QuestionInput) => void;
}

interface ValidationErrors {
  topicId?: string;
  content?: string;
  options?: Partial<Record<OptionKey, string>>;
  correctAnswer?: string;
}

export function QuestionFormModal({
  open,
  onClose,
  topics,
  defaultTopicId,
  editingQuestion,
  onSubmit,
}: QuestionFormModalProps) {
  const [topicId, setTopicId] = useState(defaultTopicId);
  const [content, setContent] = useState('');
  const [options, setOptions] = useState<Record<OptionKey, string>>({
    A: '',
    B: '',
    C: '',
    D: '',
  });
  const [correctAnswer, setCorrectAnswer] = useState<OptionKey | ''>('');
  const [explanation, setExplanation] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (open) {
      setTopicId(editingQuestion?.topicId ?? defaultTopicId);
      setContent(editingQuestion?.content ?? '');
      setOptions(
        editingQuestion
          ? { ...editingQuestion.options }
          : { A: '', B: '', C: '', D: '' }
      );
      setCorrectAnswer(editingQuestion?.correctAnswer ?? '');
      setExplanation(editingQuestion?.explanation ?? '');
      setErrors({});
    }
  }, [open, editingQuestion, defaultTopicId]);

  const validate = (): boolean => {
    const nextErrors: ValidationErrors = {};

    if (!topicId || !topics.some((t) => t.id === topicId)) {
      nextErrors.topicId = 'Câu hỏi phải thuộc một chủ đề hợp lệ.';
    }

    if (!content.trim()) {
      nextErrors.content = 'Vui lòng nhập nội dung câu hỏi.';
    }

    const optErrors: Partial<Record<OptionKey, string>> = {};
    for (const key of OPTION_KEYS) {
      if (!options[key].trim()) {
        optErrors[key] = `Vui lòng nhập nội dung cho đáp án ${key}.`;
      }
    }
    if (Object.keys(optErrors).length > 0) {
      nextErrors.options = optErrors;
    }

    if (!correctAnswer || !(OPTION_KEYS as readonly string[]).includes(correctAnswer)) {
      nextErrors.correctAnswer = 'Vui lòng chọn một đáp án đúng (A, B, C hoặc D).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !correctAnswer) return;

    onSubmit({
      topicId,
      content: content.trim(),
      options: {
        A: options.A.trim(),
        B: options.B.trim(),
        C: options.C.trim(),
        D: options.D.trim(),
      },
      correctAnswer,
      explanation: explanation.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingQuestion ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
      description="Nhập câu hỏi, đầy đủ 4 phương án A–D, chọn đáp án đúng và thêm giải thích ngắn gọn."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Topic selector */}
        <div>
          <label htmlFor="q-topic" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Chủ đề <span className="text-red-500">*</span>
          </label>
          <select
            id="q-topic"
            value={topicId}
            onChange={(e) => {
              setTopicId(e.target.value);
              setErrors((prev) => ({ ...prev, topicId: undefined }));
            }}
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
          {errors.topicId && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors.topicId}</p>}
        </div>

        {/* Question content */}
        <div>
          <label htmlFor="q-content" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Nội dung câu hỏi <span className="text-red-500">*</span>
          </label>
          <textarea
            id="q-content"
            rows={3}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setErrors((prev) => ({ ...prev, content: undefined }));
            }}
            placeholder="Nhập câu hỏi trắc nghiệm rõ ràng, dễ hiểu..."
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y"
          />
          {errors.content && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors.content}</p>}
        </div>

        {/* 4 Options + Select Correct Answer */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              4 đáp án & chọn đáp án đúng <span className="text-red-500">*</span>
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Nhấn vào chữ cái A/B/C/D để đánh dấu đáp án đúng
            </span>
          </div>

          <div className="space-y-2.5">
            {OPTION_KEYS.map((key) => {
              const isSelectedCorrect = correctAnswer === key;
              const optError = errors.options?.[key];
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCorrectAnswer(key);
                        setErrors((prev) => ({ ...prev, correctAnswer: undefined }));
                      }}
                      aria-label={`Chọn ${key} là đáp án đúng`}
                      aria-pressed={isSelectedCorrect}
                      className={`w-10 h-10 rounded-lg border text-sm font-semibold flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        isSelectedCorrect
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/45'
                      }`}
                    >
                      {isSelectedCorrect ? <CheckCircle2 className="w-4 h-4" /> : key}
                    </button>
                    <input
                      type="text"
                      value={options[key]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOptions((prev) => ({ ...prev, [key]: val }));
                        setErrors((prev) => ({
                          ...prev,
                          options: prev.options
                            ? { ...prev.options, [key]: undefined }
                            : undefined,
                        }));
                      }}
                      placeholder={`Nội dung đáp án ${key}...`}
                      className={`flex-1 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        optError
                          ? 'border-red-300 dark:border-red-800 focus:border-red-500'
                          : isSelectedCorrect
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/30'
                            : 'border-slate-300 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  {optError && <p className="pl-12 text-xs text-red-600 dark:text-red-400">{optError}</p>}
                </div>
              );
            })}
          </div>

          {errors.correctAnswer && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">{errors.correctAnswer}</p>
          )}
        </div>

        {/* Explanation */}
        <div>
          <label
            htmlFor="q-explanation"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Giải thích đáp án (khuyên dùng)
          </label>
          <textarea
            id="q-explanation"
            rows={2}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Giải thích ngắn gọn vì sao đáp án này đúng để dễ nhớ hơn khi ôn tập..."
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            {editingQuestion ? 'Lưu câu hỏi' : 'Thêm câu hỏi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
