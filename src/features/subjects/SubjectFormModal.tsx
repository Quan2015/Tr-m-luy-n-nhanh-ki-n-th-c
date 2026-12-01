import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Subject } from '../../types';

interface SubjectFormModalProps {
  open: boolean;
  onClose: () => void;
  editingSubject: Subject | null;
  existingNames: string[];
  onSubmit: (name: string, description: string) => void;
}

export function SubjectFormModal({
  open,
  onClose,
  editingSubject,
  existingNames,
  onSubmit,
}: SubjectFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(editingSubject?.name ?? '');
      setDescription(editingSubject?.description ?? '');
      setError(null);
    }
  }, [open, editingSubject]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Vui lòng nhập tên môn học.');
      return;
    }

    const isDuplicate = existingNames.some(
      (n) =>
        n.trim().toLowerCase() === trimmed.toLowerCase() &&
        (!editingSubject || editingSubject.name.trim().toLowerCase() !== trimmed.toLowerCase())
    );
    if (isDuplicate) {
      setError('Tên môn học này đã tồn tại. Vui lòng chọn tên khác.');
      return;
    }

    onSubmit(trimmed, description.trim());
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSubject ? 'Chỉnh sửa môn học' : 'Tạo môn học mới'}
      description="Phân loại các chủ đề và bộ câu hỏi theo từng môn học để dễ tìm kiếm và ôn tập."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="subject-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Tên môn học <span className="text-red-500">*</span>
          </label>
          <input
            id="subject-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Ví dụ: Toán học, Địa lý, Tin học..."
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
          {error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <div>
          <label
            htmlFor="subject-description"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Mô tả ngắn (không bắt buộc)
          </label>
          <textarea
            id="subject-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ghi chú phạm vi kiến thức hoặc mục tiêu ôn tập cho môn học này."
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
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            {editingSubject ? 'Lưu thay đổi' : 'Tạo môn học'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
