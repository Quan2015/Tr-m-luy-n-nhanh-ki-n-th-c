import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { AchievementCategory, AppData } from '../types';
import {
  ACHIEVEMENT_DEFINITIONS,
  getAchievementCategoryLabel,
  getAchievementCurrentProgress,
} from '../utils/gamificationEngine';
import { formatShortDate } from '../utils/practiceEngine';

interface AchievementsPageProps {
  data: AppData;
}

type CategoryFilter = 'all' | AchievementCategory;
type StatusFilter = 'all' | 'unlocked' | 'locked';

function BadgeIcon({ iconKey, unlocked }: { iconKey: string; unlocked: boolean }) {
  const cls = 'w-5 h-5';
  const wrapClass = unlocked
    ? 'w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white flex items-center justify-center shrink-0'
    : 'w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shrink-0';

  const renderGlyph = () => {
    switch (iconKey) {
      case 'play':
        return <Play className={cls} />;
      case 'target':
        return <Target className={cls} />;
      case 'zap':
        return <Zap className={cls} />;
      case 'trophy':
        return <Trophy className={cls} />;
      case 'check':
        return <CheckCircle2 className={cls} />;
      case 'award':
        return <Award className={cls} />;
      case 'crown':
        return <Crown className={cls} />;
      case 'flame':
        return <Flame className={cls} />;
      case 'compass':
        return <Compass className={cls} />;
      case 'layers':
        return <Layers className={cls} />;
      case 'star':
        return <Star className={cls} />;
      case 'rotate':
        return <RotateCcw className={cls} />;
      default:
        return <Award className={cls} />;
    }
  };

  return <div className={wrapClass}>{unlocked ? renderGlyph() : <Lock className="w-4 h-4" />}</div>;
}

export function AchievementsPage({ data }: AchievementsPageProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const items = useMemo(() => {
    return ACHIEVEMENT_DEFINITIONS.map((def) => {
      const unlockedEntry = data.achievements[def.id] ?? null;
      const progress = getAchievementCurrentProgress(def, data);
      const clampedProgress = Math.min(def.target, progress);
      const percent = Math.min(100, Math.round((clampedProgress / def.target) * 100));
      return {
        def,
        unlocked: Boolean(unlockedEntry),
        unlockedAt: unlockedEntry?.unlockedAt ?? null,
        progress: clampedProgress,
        percent,
      };
    });
  }, [data]);

  const unlockedCount = items.filter((i) => i.unlocked).length;
  const totalCount = items.length;
  const overallPercent = Math.round((unlockedCount / totalCount) * 100);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.def.category !== categoryFilter) return false;
      if (statusFilter === 'unlocked' && !item.unlocked) return false;
      if (statusFilter === 'locked' && item.unlocked) return false;
      return true;
    });
  }, [items, categoryFilter, statusFilter]);

  const categories: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: 'Tất cả nhóm' },
    { id: 'practice', label: 'Luyện tập' },
    { id: 'accuracy', label: 'Chính xác' },
    { id: 'streak', label: 'Chuỗi ngày' },
    { id: 'learning', label: 'Học tập' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Huy hiệu của tôi</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Mở khóa các cột mốc học tập dựa trên tiến độ luyện tập thực tế của bạn.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex items-center gap-4 shrink-0">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Đã mở khóa</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {unlockedCount}/{totalCount}
            </p>
          </div>
          <div className="w-24 space-y-1">
            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 text-right">
              {overallPercent}%
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'unlocked', label: `Đã đạt (${unlockedCount})` },
              { id: 'locked', label: `Chưa đạt (${totalCount - unlockedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Badges Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Không có huy hiệu nào trong bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(({ def, unlocked, unlockedAt, progress, percent }) => (
            <article
              key={def.id}
              className={`bg-white dark:bg-slate-900 border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                unlocked ? 'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/15 dark:bg-indigo-950/25' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <BadgeIcon iconKey={def.iconKey} unlocked={unlocked} />
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{getAchievementCategoryLabel(def.category)}</span>
                  </div>
                  <h2
                    className={`text-base font-semibold leading-snug ${
                      unlocked ? 'text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {def.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{def.description}</p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{def.conditionText}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200 shrink-0">
                    {progress}/{def.target}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      unlocked ? 'bg-emerald-500' : 'bg-indigo-400'
                    }`}
                    style={{ width: `${unlocked ? 100 : percent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  {unlocked ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã mở khóa ngày {formatShortDate(unlockedAt)}
                    </span>
                  ) : (
                    <span className="text-slate-400">Chưa mở khóa</span>
                  )}
                  <span className="font-mono tabular-nums text-slate-400">
                    {unlocked ? '100%' : `${percent}%`}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
