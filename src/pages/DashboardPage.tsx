import { useEffect, useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Check,
  Cloud,
  Edit2,
  Flame,
  LogIn,
  MailCheck,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthModalMode } from '../components/auth/AuthModal';
import { ChangeBannerModal } from '../components/dashboard/ChangeBannerModal';
import { DashboardBanner } from '../components/dashboard/DashboardBanner';
import { AvatarIcon } from '../components/gamification/AvatarIcon';
import { DailyQuestsWidget } from '../components/gamification/DailyQuestsWidget';
import { StudyCalendarWidget } from '../components/gamification/StudyCalendarWidget';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { CloudSyncStatus } from '../hooks/useAppStore';
import {
  DashboardBannerConfig,
  loadDashboardBanner,
  saveDashboardBanner,
} from '../services/bannerStorage';
import { AppData, AppView, AvatarId, PracticeMode } from '../types';
import {
  computeLevelInfo,
  formatVietnameseToday,
  getTimeGreeting,
} from '../utils/gamificationEngine';
import { formatShortDate, getQuestionMasteryStatus } from '../utils/practiceEngine';

interface DashboardPageProps {
  data: AppData;
  authUser: FirebaseUser | null;
  cloudSyncStatus: CloudSyncStatus;
  onNavigate: (view: AppView) => void;
  onOpenTopicQuestions: (topicId: string) => void;
  onStartPracticeSetup: (topicId?: string, mode?: PracticeMode) => void;
  onUpdateProfile: (displayName: string, avatarId: AvatarId) => void;
  onOpenAuth: (mode: AuthModalMode) => void;
  onResendVerification: () => void;
  onRecheckVerification: () => void;
}

export function DashboardPage({
  data,
  authUser,
  cloudSyncStatus,
  onNavigate,
  onOpenTopicQuestions,
  onStartPracticeSetup,
  onUpdateProfile,
  onOpenAuth,
  onResendVerification,
  onRecheckVerification,
}: DashboardPageProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(data.profile.displayName);
  const [questsModalOpen, setQuestsModalOpen] = useState(false);
  const [banner, setBanner] = useState<DashboardBannerConfig>(() =>
    loadDashboardBanner(authUser?.uid)
  );
  const [bannerModalOpen, setBannerModalOpen] = useState(false);

  useEffect(() => {
    setBanner(loadDashboardBanner(authUser?.uid));
  }, [authUser?.uid]);

  const handleApplyBanner = (next: DashboardBannerConfig) => {
    setBanner(next);
    saveDashboardBanner(next, authUser?.uid);
  };

  const subjectMap = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s])),
    [data.subjects]
  );

  const levelInfo = useMemo(() => computeLevelInfo(data.xp), [data.xp]);

  const totalStudyDays = useMemo(
    () =>
      Object.values(data.studyCalendar).filter((entry) => entry.sessionsCount > 0).length,
    [data.studyCalendar]
  );

  const metrics = useMemo(() => {
    const totalQuestions = data.questions.length;
    const totalSessions = data.sessionHistory.length;

    let totalAttempts = 0;
    let totalCorrect = 0;
    let needsReviewQuestions = 0;

    for (const q of data.questions) {
      const stat = data.questionStats[q.id];
      if (stat) {
        totalAttempts += stat.totalAttempts;
        totalCorrect += stat.correctCount;
      }
      if (getQuestionMasteryStatus(stat) === 'needs_review') {
        needsReviewQuestions += 1;
      }
    }

    const accuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

    return {
      totalQuestions,
      totalSessions,
      accuracy,
      needsReviewQuestions,
    };
  }, [data]);

  const topicInsights = useMemo(() => {
    const lastSessionByTopic = new Map<string, string>();
    for (const session of data.sessionHistory) {
      if (!lastSessionByTopic.has(session.topicId)) {
        lastSessionByTopic.set(session.topicId, session.completedAt);
      }
    }

    return data.topics.map((topic) => {
      const topicQuestions = data.questions.filter((q) => q.topicId === topic.id);
      let unpracticedCount = 0;
      let wrongQuestionsCount = 0;
      let needsReviewCount = 0;

      for (const q of topicQuestions) {
        const stat = data.questionStats[q.id];
        if (!stat || stat.totalAttempts === 0) unpracticedCount += 1;
        if (stat && stat.wrongCount > 0) wrongQuestionsCount += 1;
        if (getQuestionMasteryStatus(stat) === 'needs_review') needsReviewCount += 1;
      }

      return {
        topic,
        subjectName: subjectMap.get(topic.subjectId)?.name ?? 'Chưa phân loại',
        questionCount: topicQuestions.length,
        unpracticedCount,
        wrongQuestionsCount,
        needsReviewCount,
        lastPracticedAt: lastSessionByTopic.get(topic.id) ?? null,
      };
    });
  }, [data, subjectMap]);

  const recentTopics = useMemo(
    () =>
      [...topicInsights]
        .filter((i) => i.lastPracticedAt && i.questionCount > 0)
        .sort((a, b) => Date.parse(b.lastPracticedAt!) - Date.parse(a.lastPracticedAt!))
        .slice(0, 3),
    [topicInsights]
  );

  const topicsToImprove = useMemo(
    () =>
      [...topicInsights]
        .filter((i) => i.needsReviewCount > 0 && i.questionCount > 0)
        .sort((a, b) => b.needsReviewCount - a.needsReviewCount)
        .slice(0, 3),
    [topicInsights]
  );

  const greeting = getTimeGreeting();
  const todayLabel = formatVietnameseToday();

  const handleSaveInlineName = () => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onUpdateProfile(trimmed, data.profile.avatarId);
    } else {
      setDraftName(data.profile.displayName);
    }
    setEditingName(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Customizable Banner (replaces old header & removes "Bắt đầu luyện tập" button) */}
      <DashboardBanner
        banner={banner}
        greeting={greeting}
        displayName={data.profile.displayName}
        todayLabel={todayLabel}
        onOpenChangeBanner={() => setBannerModalOpen(true)}
        onOpenSettings={() => onNavigate('settings')}
      />

      {/* Cloud Account / Email Verification Strip */}
      {!authUser ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Đồng bộ dữ liệu học tập với tài khoản cá nhân
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Đăng nhập để sao lưu câu hỏi, XP, chuỗi ngày học và huy hiệu trên nhiều thiết bị
                (bạn vẫn có thể học ngoại tuyến mà không cần tài khoản).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Đăng ký</span>
            </button>
          </div>
        </section>
      ) : cloudSyncStatus === 'unverified' ? (
        <section className="bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <MailCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                Xác minh email để kích hoạt đồng bộ đám mây
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                Chúng tôi đã gửi liên kết xác minh tới{' '}
                <span className="font-medium">{authUser.email}</span>. Dữ liệu học tập vẫn đang
                được lưu an toàn trên trình duyệt của bạn.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRecheckVerification}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tôi đã xác minh</span>
            </button>
            <button
              type="button"
              onClick={onResendVerification}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <span>Gửi lại email</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* Personal Learning Profile Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Avatar + Editable Name + Level */}
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              title="Mở trang hồ sơ để đổi biểu tượng đại diện"
              className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <AvatarIcon avatarId={data.profile.avatarId} size="lg" />
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                {editingName ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftName}
                      maxLength={40}
                      autoFocus
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveInlineName();
                        if (e.key === 'Escape') {
                          setDraftName(data.profile.displayName);
                          setEditingName(false);
                        }
                      }}
                      className="px-2.5 py-1 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-indigo-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48 sm:w-56"
                    />
                    <button
                      type="button"
                      onClick={handleSaveInlineName}
                      aria-label="Lưu tên"
                      className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(data.profile.displayName);
                        setEditingName(false);
                      }}
                      aria-label="Hủy sửa tên"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                      {data.profile.displayName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(data.profile.displayName);
                        setEditingName(true);
                      }}
                      aria-label="Chỉnh sửa tên hồ sơ"
                      title="Sửa tên hiển thị"
                      className="p-1 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                  Level {levelInfo.level} · {levelInfo.title}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="tabular-nums">Tổng {totalStudyDays} ngày học</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400 tabular-nums">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  Streak {data.streak.current} ngày
                </span>
              </div>
            </div>
          </div>

          {/* Right: XP Progress Bar */}
          <div className="lg:w-[360px] shrink-0 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Tiến độ lên Level {levelInfo.level + 1}
              </span>
              <span className="font-mono font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                {levelInfo.totalXp} XP
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span>
                {levelInfo.xpInCurrentLevel}/{levelInfo.xpNeededForNext} XP
              </span>
              <span>Còn {levelInfo.xpRemaining} XP nữa</span>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Core Dashboard Metric Widgets */}
      <section aria-label="Chỉ số học tập thực tế">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tổng câu hỏi</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.totalQuestions}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {data.topics.length} chủ đề
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tổng lượt luyện</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.totalSessions}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Phiên hoàn thành</p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tỷ lệ chính xác</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {metrics.accuracy !== null ? `${metrics.accuracy}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {metrics.accuracy !== null ? 'Trung bình thực tế' : 'Chưa có lượt trả lời'}
            </p>
          </div>

          <div
            className={`bg-white dark:bg-slate-900 border rounded-xl p-4 ${
              metrics.needsReviewQuestions > 0
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50/25 dark:bg-amber-950/25'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Câu cần ôn</p>
            <p
              className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
                metrics.needsReviewQuestions > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {metrics.needsReviewQuestions}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ưu tiên ôn lại</p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">XP hiện tại</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
              {data.xp}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Level {levelInfo.level}</p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Streak hiện tại</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
              {data.streak.current}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Dài nhất: {data.streak.longest} ngày
            </p>
          </div>
        </div>
      </section>

      {/* Daily Quests + Study Calendar Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6">
          <DailyQuestsWidget
            dailyQuests={data.dailyQuests}
            compact
            onViewAll={() => setQuestsModalOpen(true)}
          />
        </div>
        <div className="lg:col-span-6">
          <StudyCalendarWidget studyCalendar={data.studyCalendar} streak={data.streak} />
        </div>
      </section>

      {/* Recent Topics & Topics Needing Improvement */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chủ đề cần cải thiện */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Chủ đề cần cải thiện</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ưu tiên ôn lại những chủ đề còn câu trả lời sai.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('statistics')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap"
            >
              Thống kê
            </button>
          </div>

          {topicsToImprove.length === 0 ? (
            <div className="p-5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
              Hiện chưa có chủ đề nào tồn đọng câu sai. Hãy luyện tập một bộ câu hỏi để hệ thống
              theo dõi điểm cần củng cố cho bạn.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {topicsToImprove.map((item) => (
                <div
                  key={item.topic.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.subjectName} ·{' '}
                      <span className="text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                        {item.needsReviewCount} câu cần ôn
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {item.topic.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartPracticeSetup(item.topic.id, 'wrong_only')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Ôn câu sai</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chủ đề gần đây */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Chủ đề luyện gần đây</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tiếp tục nhanh các chủ đề bạn vừa ôn tập.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap"
            >
              Xem lịch sử
            </button>
          </div>

          {recentTopics.length === 0 ? (
            <div className="p-5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
              Bạn chưa hoàn thành phiên luyện nào gần đây. Chọn một bộ câu hỏi bên dưới để bắt đầu
              ngay nhé!
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTopics.map((item) => (
                <div
                  key={item.topic.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.subjectName} · Luyện ngày {formatShortDate(item.lastPracticedAt)}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {item.topic.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartPracticeSetup(item.topic.id, 'normal')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Luyện tiếp</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Ready-to-practice Study Sets */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Bộ câu hỏi sẵn sàng luyện tập</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Mở luyện tập ngay hoặc chỉnh sửa câu hỏi trong thư viện của bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
          >
            <span>Mở thư viện</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {topicInsights.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="Chưa có bộ câu hỏi nào"
            description="Hãy tạo môn học và chủ đề mới trong Thư viện hoặc khôi phục bộ câu hỏi mẫu trong Cài đặt."
            action={
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
                >
                  Tạo chủ đề mới
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium"
                >
                  Khôi phục dữ liệu mẫu
                </button>
              </>
            }
          />
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {topicInsights.slice(0, 6).map((item) => (
              <div
                key={item.topic.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{item.subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.questionCount} câu hỏi</span>
                    {item.wrongQuestionsCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                          {item.wrongQuestionsCount} câu từng sai
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>Cập nhật {formatShortDate(item.topic.updatedAt)}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {item.topic.name}
                  </h3>
                  {item.topic.description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-1">{item.topic.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenTopicQuestions(item.topic.id)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    Câu hỏi
                  </button>
                  <button
                    type="button"
                    disabled={item.questionCount === 0}
                    onClick={() => onStartPracticeSetup(item.topic.id, 'normal')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Luyện ngay</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Full Daily Quests Modal */}
      <Modal
        open={questsModalOpen}
        onClose={() => setQuestsModalOpen(false)}
        title="Nhiệm vụ học tập hôm nay"
        description="Hoàn thành các mục tiêu nhỏ mỗi ngày để nhận thưởng XP một lần duy nhất trong ngày."
        maxWidthClass="max-w-xl"
      >
        <DailyQuestsWidget dailyQuests={data.dailyQuests} compact={false} />
      </Modal>

      <ChangeBannerModal
        open={bannerModalOpen}
        currentBanner={banner}
        onClose={() => setBannerModalOpen(false)}
        onApplyBanner={handleApplyBanner}
      />
    </div>
  );
}
