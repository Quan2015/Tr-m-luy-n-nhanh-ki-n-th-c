import { CheckCircle2, Circle, Sparkles } from 'lucide-react';
import { DailyQuestsState } from '../../types';
import { formatDuration } from '../../utils/practiceEngine';

interface DailyQuestsWidgetProps {
  dailyQuests: DailyQuestsState;
  compact?: boolean;
  onViewAll?: () => void;
}

export function DailyQuestsWidget({
  dailyQuests,
  compact = false,
  onViewAll,
}: DailyQuestsWidgetProps) {
  const completedCount = dailyQuests.quests.filter((q) => q.completed).length;
  const totalCount = dailyQuests.quests.length;
  const visibleQuests = compact ? dailyQuests.quests.slice(0, 3) : dailyQuests.quests;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Nhiệm vụ hôm nay</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Hoàn thành {completedCount}/{totalCount} nhiệm vụ · Làm mới mỗi ngày
          </p>
        </div>
        {compact && onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
          >
            Xem tất cả ({totalCount})
          </button>
        )}
      </div>

      <div className="space-y-3">
        {visibleQuests.map((quest) => {
          const pct = Math.min(100, Math.round((quest.progress / quest.target) * 100));
          const isTimeQuest = quest.id === 'dq_time_5m';
          const progressText = isTimeQuest
            ? `${formatDuration(quest.progress)} / ${formatDuration(quest.target)}`
            : `${quest.progress} / ${quest.target}`;

          return (
            <div
              key={quest.id}
              className={`p-3.5 rounded-lg border transition-colors space-y-2 ${
                quest.completed
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  {quest.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium leading-snug ${
                        quest.completed ? 'text-emerald-950 dark:text-emerald-100' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {quest.title}
                    </p>
                    {!compact && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {quest.description}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                    quest.completed ? 'text-emerald-700 dark:text-emerald-400' : 'text-indigo-700 dark:text-indigo-300'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />+{quest.xpReward} XP
                </span>
              </div>

              <div className="space-y-1 pl-6">
                <div className="h-1.5 w-full bg-slate-200/80 dark:bg-slate-700/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      quest.completed ? 'bg-emerald-500' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono tabular-nums">{progressText}</span>
                  <span>{quest.completed ? 'Đã nhận thưởng' : `${pct}%`}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
