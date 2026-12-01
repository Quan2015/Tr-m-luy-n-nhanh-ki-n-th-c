import {
  AchievementCategory,
  AchievementDefinition,
  AchievementProgressCounters,
  AppData,
  AvatarId,
  DailyQuestId,
  DailyQuestItem,
  DailyQuestsState,
  PersonalRecords,
  PracticeMode,
  PracticeSessionRecord,
  StreakData,
  StudyDayEntry,
  UnlockedAchievement,
  UserProfile,
} from '../types';

// ==========================================
// 1. LOCAL DATE & CALENDAR UTILITIES
// (Always uses user's local timezone — never fixed UTC!)
// ==========================================

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isoToLocalDateKey(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return getLocalDateKey(d);
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return getLocalDateKey(date);
}

export function formatVietnameseToday(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export interface CalendarCell {
  dateKey: string;
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  entry: StudyDayEntry | null;
}

export function buildMonthCalendarGrid(
  year: number,
  monthIndex: number, // 0-11
  studyCalendar: Record<string, StudyDayEntry>
): CalendarCell[] {
  const todayKey = getLocalDateKey();
  const firstDay = new Date(year, monthIndex, 1);
  // Monday-first grid (0 = Monday ... 6 = Sunday)
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: CalendarCell[] = [];

  // Leading days from previous month
  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const d = new Date(year, monthIndex, -i);
    const key = getLocalDateKey(d);
    cells.push({
      dateKey: key,
      dayOfMonth: d.getDate(),
      inCurrentMonth: false,
      isToday: key === todayKey,
      entry: studyCalendar[key] ?? null,
    });
  }

  // Days in current month
  for (let day = 1; day <= daysInMonth; day += 1) {
    const d = new Date(year, monthIndex, day);
    const key = getLocalDateKey(d);
    cells.push({
      dateKey: key,
      dayOfMonth: day,
      inCurrentMonth: true,
      isToday: key === todayKey,
      entry: studyCalendar[key] ?? null,
    });
  }

  // Trailing days to complete 5 or 6 full rows (multiple of 7)
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let day = 1; day <= needed; day += 1) {
      const d = new Date(year, monthIndex + 1, day);
      const key = getLocalDateKey(d);
      cells.push({
        dateKey: key,
        dayOfMonth: day,
        inCurrentMonth: false,
        isToday: key === todayKey,
        entry: studyCalendar[key] ?? null,
      });
    }
  }

  return cells;
}

// ==========================================
// 2. XP & LEVEL SYSTEM
// ==========================================

export const XP_RULES = {
  CORRECT_ANSWER: 10,
  WRONG_ANSWER: 2,
  SESSION_COMPLETE_NORMAL: 15,
  SESSION_COMPLETE_WRONG_REVIEW: 20,
  STREAK_5_CORRECT_BONUS: 10,
  SESSION_10_QUESTIONS_BONUS: 10,
} as const;

const LEVEL_THRESHOLDS: ReadonlyArray<{ level: number; minXp: number; title: string }> = [
  { level: 1, minXp: 0, title: 'Người mới' },
  { level: 2, minXp: 100, title: 'Tập sự' },
  { level: 3, minXp: 250, title: 'Khám phá' },
  { level: 4, minXp: 450, title: 'Học giả' },
  { level: 5, minXp: 700, title: 'Chuyên gia' },
  { level: 6, minXp: 1000, title: 'Bậc thầy kiến thức' },
];

const EXTRA_LEVEL_STEP_XP = 350;

export function getMinXpForLevel(level: number): number {
  if (level <= 1) return 0;
  const preset = LEVEL_THRESHOLDS.find((t) => t.level === level);
  if (preset) return preset.minXp;
  const baseLevel = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  return baseLevel.minXp + (level - baseLevel.level) * EXTRA_LEVEL_STEP_XP;
}

export function getLevelTitle(level: number): string {
  const preset = LEVEL_THRESHOLDS.find((t) => t.level === level);
  if (preset) return preset.title;
  if (level === 7) return 'Hiền triết trẻ';
  if (level === 8) return 'Nhà thông thái';
  return `Bậc thầy tri thức cấp ${level}`;
}

export interface LevelInfo {
  level: number;
  title: string;
  totalXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  xpInCurrentLevel: number;
  xpNeededForNext: number;
  xpRemaining: number;
  progressPercent: number;
}

export function computeLevelInfo(rawXp: number): LevelInfo {
  const totalXp = Math.max(0, Math.floor(rawXp));
  let level = 1;

  for (const item of LEVEL_THRESHOLDS) {
    if (totalXp >= item.minXp) {
      level = item.level;
    }
  }

  const lastPreset = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  if (totalXp >= lastPreset.minXp + EXTRA_LEVEL_STEP_XP) {
    const extraLevels = Math.floor((totalXp - lastPreset.minXp) / EXTRA_LEVEL_STEP_XP);
    level = lastPreset.level + extraLevels;
  }

  const levelStartXp = getMinXpForLevel(level);
  const nextLevelXp = getMinXpForLevel(level + 1);
  const xpInCurrentLevel = totalXp - levelStartXp;
  const xpNeededForNext = Math.max(1, nextLevelXp - levelStartXp);
  const xpRemaining = Math.max(0, nextLevelXp - totalXp);
  const progressPercent = Math.min(100, Math.round((xpInCurrentLevel / xpNeededForNext) * 100));

  return {
    level,
    title: getLevelTitle(level),
    totalXp,
    levelStartXp,
    nextLevelXp,
    xpInCurrentLevel,
    xpNeededForNext,
    xpRemaining,
    progressPercent,
  };
}

export function calculateSessionCompletionBonusXp(
  mode: PracticeMode,
  totalQuestions: number
): { baseCompletionXp: number; tenQuestionBonusXp: number; totalBonusXp: number } {
  const isWrongReview = mode === 'wrong_only' || mode === 'retry_wrong';
  const baseCompletionXp = isWrongReview
    ? XP_RULES.SESSION_COMPLETE_WRONG_REVIEW
    : XP_RULES.SESSION_COMPLETE_NORMAL;
  const tenQuestionBonusXp =
    totalQuestions >= 10 ? XP_RULES.SESSION_10_QUESTIONS_BONUS : 0;

  return {
    baseCompletionXp,
    tenQuestionBonusXp,
    totalBonusXp: baseCompletionXp + tenQuestionBonusXp,
  };
}

// ==========================================
// 3. STREAK CALCULATION
// ==========================================

export function computeStreakFromCalendar(
  studyCalendar: Record<string, StudyDayEntry>,
  todayKey: string = getLocalDateKey()
): StreakData {
  const studiedDates = Object.values(studyCalendar)
    .filter((entry) => entry.sessionsCount > 0)
    .map((entry) => entry.date)
    .sort();

  if (studiedDates.length === 0) {
    return { current: 0, longest: 0, lastStudyDate: null };
  }

  const studiedSet = new Set(studiedDates);
  const lastStudyDate = studiedDates[studiedDates.length - 1];

  // Longest streak across all historical studied dates
  let longest = 0;
  let running = 0;
  let prevDate: string | null = null;

  for (const dateKey of studiedDates) {
    if (prevDate && addDaysToDateKey(prevDate, 1) === dateKey) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longest) longest = running;
    prevDate = dateKey;
  }

  // Current streak: active if studied today OR yesterday (gentle rule)
  let current = 0;
  let cursor = studiedSet.has(todayKey)
    ? todayKey
    : studiedSet.has(addDaysToDateKey(todayKey, -1))
      ? addDaysToDateKey(todayKey, -1)
      : null;

  while (cursor && studiedSet.has(cursor)) {
    current += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  return {
    current,
    longest,
    lastStudyDate,
  };
}

export function buildCalendarFromSessions(
  sessions: PracticeSessionRecord[]
): Record<string, StudyDayEntry> {
  const calendar: Record<string, StudyDayEntry> = {};
  for (const session of sessions) {
    const key = isoToLocalDateKey(session.completedAt);
    if (!key) continue;
    const prev = calendar[key] ?? {
      date: key,
      sessionsCount: 0,
      questionsAnswered: 0,
      xpEarned: 0,
      studySeconds: 0,
    };
    calendar[key] = {
      date: key,
      sessionsCount: prev.sessionsCount + 1,
      questionsAnswered: prev.questionsAnswered + session.answeredCount,
      xpEarned: prev.xpEarned + (session.xpEarned ?? 0),
      studySeconds: prev.studySeconds + session.timeSpentSeconds,
    };
  }
  return calendar;
}

// ==========================================
// 4. ACHIEVEMENTS SYSTEM (15 Real Badges)
// ==========================================

export const ACHIEVEMENT_DEFINITIONS: readonly AchievementDefinition[] = [
  // Luyện tập
  {
    id: 'practice_1',
    title: 'Khởi động',
    description: 'Bước đầu tiên trên hành trình ôn luyện kiến thức.',
    conditionText: 'Hoàn thành phiên luyện tập đầu tiên',
    category: 'practice',
    target: 1,
    iconKey: 'play',
  },
  {
    id: 'practice_10',
    title: 'Bền bỉ',
    description: 'Duy trì nhịp độ luyện tập đều đặn qua nhiều phiên.',
    conditionText: 'Hoàn thành 10 phiên luyện tập',
    category: 'practice',
    target: 10,
    iconKey: 'target',
  },
  {
    id: 'practice_50',
    title: 'Siêu chăm',
    description: 'Tinh thần tự học đáng nể qua 50 chặng luyện tập.',
    conditionText: 'Hoàn thành 50 phiên luyện tập',
    category: 'practice',
    target: 50,
    iconKey: 'zap',
  },
  {
    id: 'practice_100',
    title: 'Marathon',
    description: 'Chinh phục cột mốc 100 phiên luyện tập kiên trì.',
    conditionText: 'Hoàn thành 100 phiên luyện tập',
    category: 'practice',
    target: 100,
    iconKey: 'trophy',
  },
  // Chính xác
  {
    id: 'correct_5',
    title: 'Chính xác 5',
    description: 'Bắt đầu ghi điểm chắc chắn với 5 câu trả lời đúng.',
    conditionText: 'Trả lời đúng 5 câu hỏi',
    category: 'accuracy',
    target: 5,
    iconKey: 'check',
  },
  {
    id: 'correct_20',
    title: 'Chính xác 20',
    description: 'Nắm vững nhiều đơn vị kiến thức quan trọng.',
    conditionText: 'Trả lời đúng 20 câu hỏi',
    category: 'accuracy',
    target: 20,
    iconKey: 'award',
  },
  {
    id: 'correct_100',
    title: 'Chính xác 100',
    description: 'Đạt cột mốc 100 câu trả lời chính xác.',
    conditionText: 'Trả lời đúng 100 câu hỏi',
    category: 'accuracy',
    target: 100,
    iconKey: 'crown',
  },
  // Streak
  {
    id: 'streak_3',
    title: '3 ngày liên tiếp',
    description: 'Bắt đầu hình thành thói quen ôn tập hằng ngày.',
    conditionText: 'Đạt chuỗi 3 ngày học liên tiếp',
    category: 'streak',
    target: 3,
    iconKey: 'flame',
  },
  {
    id: 'streak_7',
    title: '7 ngày liên tiếp',
    description: 'Trọn vẹn một tuần học tập không gián đoạn.',
    conditionText: 'Đạt chuỗi 7 ngày học liên tiếp',
    category: 'streak',
    target: 7,
    iconKey: 'flame',
  },
  {
    id: 'streak_14',
    title: '14 ngày liên tiếp',
    description: 'Hai tuần liên tiếp giữ vững phong độ học tập.',
    conditionText: 'Đạt chuỗi 14 ngày học liên tiếp',
    category: 'streak',
    target: 14,
    iconKey: 'flame',
  },
  {
    id: 'streak_30',
    title: '30 ngày liên tiếp',
    description: 'Thói quen học tập bền vững suốt một tháng.',
    conditionText: 'Đạt chuỗi 30 ngày học liên tiếp',
    category: 'streak',
    target: 30,
    iconKey: 'flame',
  },
  // Học tập
  {
    id: 'study_first_topic',
    title: 'Nhà khám phá',
    description: 'Chủ động xây dựng không gian kiến thức của riêng bạn.',
    conditionText: 'Tạo chủ đề đầu tiên',
    category: 'learning',
    target: 1,
    iconKey: 'compass',
  },
  {
    id: 'study_create_20',
    title: 'Người xây dựng',
    description: 'Đóng góp kho câu hỏi phong phú cho việc tự ôn.',
    conditionText: 'Tạo 20 câu hỏi mới',
    category: 'learning',
    target: 20,
    iconKey: 'layers',
  },
  {
    id: 'study_master_topic',
    title: 'Chinh phục chủ đề',
    description: 'Hoàn thành trọn vẹn một chủ đề với kết quả tốt.',
    conditionText: 'Hoàn thành toàn bộ 1 chủ đề (từ 80% trở lên)',
    category: 'learning',
    target: 1,
    iconKey: 'star',
  },
  {
    id: 'study_fix_10',
    title: 'Khắc phục sai lầm',
    description: 'Biến lỗi sai thành điểm mạnh nhờ ôn tập có trọng tâm.',
    conditionText: 'Trả lời đúng 10 câu từng trả lời sai',
    category: 'learning',
    target: 10,
    iconKey: 'rotate',
  },
] as const;

export function getAchievementCategoryLabel(category: AchievementCategory): string {
  switch (category) {
    case 'practice':
      return 'Huy hiệu luyện tập';
    case 'accuracy':
      return 'Huy hiệu chính xác';
    case 'streak':
      return 'Huy hiệu chuỗi ngày';
    case 'learning':
      return 'Huy hiệu học tập';
  }
}

export function getAchievementCurrentProgress(
  def: AchievementDefinition,
  data: Pick<
    AppData,
    'sessionHistory' | 'questionStats' | 'streak' | 'achievementProgress'
  >
): number {
  const totalSessions = data.sessionHistory.length;
  let totalCorrect = 0;
  for (const stat of Object.values(data.questionStats)) {
    totalCorrect += stat.correctCount;
  }
  const bestStreak = Math.max(data.streak.current, data.streak.longest);

  switch (def.id) {
    case 'practice_1':
    case 'practice_10':
    case 'practice_50':
    case 'practice_100':
      return totalSessions;
    case 'correct_5':
    case 'correct_20':
    case 'correct_100':
      return totalCorrect;
    case 'streak_3':
    case 'streak_7':
    case 'streak_14':
    case 'streak_30':
      return bestStreak;
    case 'study_first_topic':
      return data.achievementProgress.userCreatedTopicsCount;
    case 'study_create_20':
      return data.achievementProgress.userCreatedQuestionsCount;
    case 'study_master_topic':
      return data.achievementProgress.conqueredTopicIds.length;
    case 'study_fix_10':
      return data.achievementProgress.fixedMistakesCount;
    default:
      return 0;
  }
}

export function evaluateAchievements(
  data: Pick<
    AppData,
    'sessionHistory' | 'questionStats' | 'streak' | 'achievementProgress' | 'achievements'
  >,
  nowIso: string = new Date().toISOString()
): {
  nextAchievements: Record<string, UnlockedAchievement>;
  newlyUnlocked: AchievementDefinition[];
} {
  const nextAchievements: Record<string, UnlockedAchievement> = { ...data.achievements };
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const def of ACHIEVEMENT_DEFINITIONS) {
    // Never unlock twice
    if (nextAchievements[def.id]) continue;
    const progress = getAchievementCurrentProgress(def, data);
    if (progress >= def.target) {
      nextAchievements[def.id] = {
        id: def.id,
        unlockedAt: nowIso,
      };
      newlyUnlocked.push(def);
    }
  }

  return { nextAchievements, newlyUnlocked };
}

// ==========================================
// 5. DAILY QUESTS SYSTEM
// ==========================================

export function createDailyQuestsForDate(dateKey: string = getLocalDateKey()): DailyQuestsState {
  const quests: DailyQuestItem[] = [
    {
      id: 'dq_answer_5',
      title: 'Trả lời 5 câu hỏi',
      description: 'Luyện tập và trả lời ít nhất 5 câu hỏi bất kỳ trong hôm nay.',
      target: 5,
      progress: 0,
      xpReward: 15,
      completed: false,
      rewardClaimed: false,
      completedAt: null,
    },
    {
      id: 'dq_correct_3',
      title: 'Trả lời đúng 3 câu',
      description: 'Ghi nhận ít nhất 3 câu trả lời chính xác trong ngày.',
      target: 3,
      progress: 0,
      xpReward: 20,
      completed: false,
      rewardClaimed: false,
      completedAt: null,
    },
    {
      id: 'dq_session_1',
      title: 'Hoàn thành 1 phiên luyện tập',
      description: 'Hoàn tất ít nhất một lượt luyện tập và xem màn hình tổng kết.',
      target: 1,
      progress: 0,
      xpReward: 20,
      completed: false,
      rewardClaimed: false,
      completedAt: null,
    },
    {
      id: 'dq_review_wrong_3',
      title: 'Ôn lại 3 câu sai',
      description: 'Trả lời lại 3 câu hỏi mà bạn từng làm sai trước đây.',
      target: 3,
      progress: 0,
      xpReward: 25,
      completed: false,
      rewardClaimed: false,
      completedAt: null,
    },
    {
      id: 'dq_time_5m',
      title: 'Luyện tập trong 5 phút',
      description: 'Tích lũy tổng thời gian làm bài từ 5 phút (300 giây) trong hôm nay.',
      target: 300,
      progress: 0,
      xpReward: 25,
      completed: false,
      rewardClaimed: false,
      completedAt: null,
    },
  ];

  return { date: dateKey, quests };
}

export function ensureTodayQuests(
  current: DailyQuestsState | undefined,
  todayKey: string = getLocalDateKey()
): DailyQuestsState {
  if (!current || current.date !== todayKey || !Array.isArray(current.quests) || current.quests.length === 0) {
    return createDailyQuestsForDate(todayKey);
  }
  return current;
}

export function applyQuestIncrements(
  state: DailyQuestsState,
  increments: Partial<Record<DailyQuestId, number>>,
  nowIso: string = new Date().toISOString()
): {
  nextState: DailyQuestsState;
  newlyCompleted: DailyQuestItem[];
  rewardXpGained: number;
} {
  const todayKey = getLocalDateKey();
  const base = ensureTodayQuests(state, todayKey);
  const newlyCompleted: DailyQuestItem[] = [];
  let rewardXpGained = 0;

  const nextQuests = base.quests.map((quest) => {
    const delta = increments[quest.id] ?? 0;
    if (delta <= 0) return quest;

    const nextProgress = Math.min(quest.target, quest.progress + delta);
    const isNowComplete = nextProgress >= quest.target;

    if (isNowComplete && !quest.rewardClaimed) {
      rewardXpGained += quest.xpReward;
      const updated: DailyQuestItem = {
        ...quest,
        progress: nextProgress,
        completed: true,
        rewardClaimed: true,
        completedAt: nowIso,
      };
      newlyCompleted.push(updated);
      return updated;
    }

    return {
      ...quest,
      progress: nextProgress,
      completed: quest.completed || isNowComplete,
    };
  });

  return {
    nextState: { date: todayKey, quests: nextQuests },
    newlyCompleted,
    rewardXpGained,
  };
}

// ==========================================
// 6. PERSONAL RECORDS & PROFILE PRESETS
// ==========================================

export function createDefaultProfile(): UserProfile {
  return {
    displayName: 'Bạn học chăm chỉ',
    avatarId: 'scholar',
    createdAt: new Date().toISOString(),
  };
}

export function createDefaultAchievementProgress(): AchievementProgressCounters {
  return {
    userCreatedTopicsCount: 0,
    userCreatedQuestionsCount: 0,
    fixedMistakesCount: 0,
    conqueredTopicIds: [],
  };
}

export function computePersonalRecords(
  sessions: PracticeSessionRecord[],
  streak: StreakData,
  existing?: Partial<PersonalRecords>
): PersonalRecords {
  let bestSessionCorrect = existing?.bestSessionCorrect ?? 0;
  let longestSessionSeconds = existing?.longestSessionSeconds ?? 0;
  let highestAccuracy = existing?.highestAccuracy ?? 0;
  let bestCombo = existing?.bestCombo ?? 0;

  for (const s of sessions) {
    if (s.correctCount > bestSessionCorrect) bestSessionCorrect = s.correctCount;
    if (s.timeSpentSeconds > longestSessionSeconds) longestSessionSeconds = s.timeSpentSeconds;
    if (s.totalQuestions > 0 && s.accuracy > highestAccuracy) highestAccuracy = s.accuracy;
    if ((s.maxCombo ?? 0) > bestCombo) bestCombo = s.maxCombo ?? 0;
  }

  const longestStreak = Math.max(
    existing?.longestStreak ?? 0,
    streak.longest,
    streak.current
  );

  return {
    bestSessionCorrect,
    longestSessionSeconds,
    longestStreak,
    highestAccuracy,
    bestCombo,
  };
}

export interface AvatarPreset {
  id: AvatarId;
  label: string;
  bgClass: string;
  textClass: string;
}

export const AVATAR_PRESETS: readonly AvatarPreset[] = [
  { id: 'scholar', label: 'Học giả', bgClass: 'bg-indigo-100 dark:bg-indigo-950/70', textClass: 'text-indigo-700 dark:text-indigo-300' },
  { id: 'rocket', label: 'Khám phá', bgClass: 'bg-sky-100 dark:bg-sky-950/70', textClass: 'text-sky-700 dark:text-sky-300' },
  { id: 'compass', label: 'Định hướng', bgClass: 'bg-emerald-100 dark:bg-emerald-950/70', textClass: 'text-emerald-700 dark:text-emerald-300' },
  { id: 'brain', label: 'Tư duy', bgClass: 'bg-violet-100 dark:bg-violet-950/70', textClass: 'text-violet-700 dark:text-violet-300' },
  { id: 'flame', label: 'Nhiệt huyết', bgClass: 'bg-amber-100 dark:bg-amber-950/70', textClass: 'text-amber-700 dark:text-amber-300' },
  { id: 'trophy', label: 'Chinh phục', bgClass: 'bg-yellow-100 dark:bg-yellow-950/70', textClass: 'text-yellow-700 dark:text-yellow-300' },
  { id: 'book', label: 'Tri thức', bgClass: 'bg-teal-100 dark:bg-teal-950/70', textClass: 'text-teal-700 dark:text-teal-300' },
  { id: 'spark', label: 'Sáng tạo', bgClass: 'bg-rose-100 dark:bg-rose-950/70', textClass: 'text-rose-700 dark:text-rose-300' },
] as const;
