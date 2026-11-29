import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { StreakData, StudyDayEntry } from '../../types';
import { buildMonthCalendarGrid } from '../../utils/gamificationEngine';

interface StudyCalendarWidgetProps {
  studyCalendar: Record<string, StudyDayEntry>;
  streak: StreakData;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function StudyCalendarWidget({ studyCalendar, streak }: StudyCalendarWidgetProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const cells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth, studyCalendar),
    [viewYear, viewMonth, studyCalendar]
  );

  const monthLabel = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1);
    return new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(d);
  }, [viewYear, viewMonth]);

  const studiedInMonth = useMemo(
    () => cells.filter((c) => c.inCurrentMonth && c.entry && c.entry.sessionsCount > 0).length,
    [cells]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Lịch học theo tháng</h3>
          <p className="text-xs text-slate-500 mt-0.5 capitalize">
            {monthLabel} · <span className="tabular-nums">{studiedInMonth} ngày đã học</span>
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Tháng trước"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const today = new Date();
              setViewYear(today.getFullYear());
              setViewMonth(today.getMonth());
            }}
            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Tháng sau"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Streak summary row */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 px-3.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
        <div className="flex items-center gap-2 text-slate-700">
          <Flame
            className={`w-4 h-4 shrink-0 ${
              streak.current > 0 ? 'text-amber-500' : 'text-slate-400'
            }`}
          />
          <span>
            Chuỗi hiện tại:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {streak.current} ngày
            </strong>
          </span>
        </div>
        <span className="text-slate-600">
          Dài nhất:{' '}
          <strong className="font-mono tabular-nums text-slate-900">{streak.longest} ngày</strong>
        </span>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className="text-[11px] font-medium text-slate-400 py-1">
            {label}
          </span>
        ))}

        {/* Day cells */}
        {cells.map((cell) => {
          const sessions = cell.entry?.sessionsCount ?? 0;
          const studied = sessions > 0;

          let cellBg = 'bg-slate-50 text-slate-500 border-slate-100';
          if (!cell.inCurrentMonth) {
            cellBg = studied
              ? 'bg-emerald-50 text-emerald-700 border-emerald-100 opacity-60'
              : 'bg-white text-slate-300 border-transparent';
          } else if (studied) {
            cellBg =
              sessions >= 3
                ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                : sessions === 2
                  ? 'bg-emerald-500 text-white border-emerald-500 font-semibold'
                  : 'bg-emerald-100 text-emerald-900 border-emerald-300 font-semibold';
          }

          const todayRing = cell.isToday ? 'ring-2 ring-indigo-500 ring-offset-1' : '';

          const titleText = studied
            ? `${cell.dateKey}: ${sessions} phiên luyện (${cell.entry?.questionsAnswered ?? 0} câu, +${cell.entry?.xpEarned ?? 0} XP)`
            : `${cell.dateKey}: Chưa học`;

          return (
            <div
              key={cell.dateKey}
              title={titleText}
              className={`h-8 sm:h-9 rounded-lg border text-xs font-mono tabular-nums flex items-center justify-center transition-colors ${cellBg} ${todayRing}`}
            >
              {cell.dayOfMonth}
            </div>
          );
        })}
      </div>

      {/* Legend & Gentle Message */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200" />
            Chưa học
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300" />
            1 phiên
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-600" />
            2+ phiên
          </span>
        </div>
        <span>
          {streak.current === 0
            ? 'Hoàn thành 1 phiên luyện tập hôm nay để bắt đầu chuỗi mới nhé.'
            : 'Mỗi ngày chỉ cần 1 phiên ngắn để giữ vững nhịp học.'}
        </span>
      </div>
    </div>
  );
}
