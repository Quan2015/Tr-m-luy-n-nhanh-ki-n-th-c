import { Award, Sparkles } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { LevelUpEvent } from '../../types';

interface LevelUpModalProps {
  event: LevelUpEvent | null;
  onClose: () => void;
}

export function LevelUpModal({ event, onClose }: LevelUpModalProps) {
  if (!event) return null;

  return (
    <Modal open={Boolean(event)} onClose={onClose} title="Chúc mừng thăng cấp!" maxWidthClass="max-w-md">
      <div className="text-center space-y-5 py-2">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center mx-auto shadow-md">
          <Award className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 justify-center">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Level {event.previousLevel} → Level {event.newLevel}
            </span>
          </p>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{event.newTitle}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
            Sự kiên trì của bạn đã mang lại kết quả xứng đáng. Tổng kinh nghiệm hiện tại đạt{' '}
            <strong className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300">{event.totalXp} XP</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
        >
          Tiếp tục học tập
        </button>
      </div>
    </Modal>
  );
}
