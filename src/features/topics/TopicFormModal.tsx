import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Subject, Topic } from '../../types';

interface TopicFormModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  defaultSubjectId?: string;
  editingTopic: Topic | null;
  onSubmit: (subjectId: string, name: string, description: string) => void;
}

export function TopicFormModal({
  open,
  onClose,
  subjects,
  defaultSubjectId,
  editingTopic,
  onSubmit,
}: TopicFormModalProps) {
  const [name, setName] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<{ name?: string; subjectId?: string }>({});

  useEffect(() => {
    if (open) {
      setName(editingTopic?.name ?? '');
      setSubjectId(editingTopic?.subjectId ?? defaultSubjectId ?? subjects[0]?.id ?? '');
      setDescription(editingTopic?.description ?? '');
      setErrors({});
    }
  }, [open, editingTopic, defaultSubjectId, subjects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; subjectId?: string } = {};

    if (!name.trim()) {
      nextErrors.name = 'Vui lòng nhập tên chủ đề.';
    }
    if (!subjectId || !subjects.some((s) => s.id === subjectId)) {
      nextErrors.subjectId = 'Vui lòng chọn môn học hợp lệ.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit(subjectId, name.trim(), description.trim());
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTopic ? 'Chỉnh sửa chủ đề' : 'Tạo chủ đề / bộ câu hỏi mới'}
      description="Mỗi chủ đề chứa một tập hợp các câu hỏi trắc nghiệm cùng mảng kiến thức."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="topic-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Môn học <span className="text-red-500">*</span>
          </label>
          <select
            id="topic-subject"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setErrors((prev) => ({ ...prev, subjectId: undefined }));
            }}
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {subjects.length === 0 && <option value="">Chưa có môn học nào</option>}
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
          {errors.subjectId && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors.subjectId}</p>}
        </div>

        <div>
          <label htmlFor="topic-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Tên chủ đề <span className="text-red-500">*</span>
          </label>
          <input
            id="topic-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder="Ví dụ: Chương 2 – Phương trình bậc nhất, Thì quá khứ đơn..."
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
          {errors.name && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
        </div>

        <div>
          <label
            htmlFor="topic-description"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Mô tả chủ đề (không bắt buộc)
          </label>
          <textarea
            id="topic-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tóm tắt kiến thức chính hoặc phạm vi bài kiểm tra của chủ đề này."
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={subjects.length === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {editingTopic ? 'Lưu thay đổi' : 'Tạo chủ đề'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
