import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Cloud,
  CloudOff,
  Edit3,
  Flame,
  LogIn,
  LogOut,
  MailCheck,
  RefreshCw,
  Sparkles,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { AuthModalMode } from '../components/auth/AuthModal';
import { AvatarIcon } from '../components/gamification/AvatarIcon';
import { StudyCalendarWidget } from '../components/gamification/StudyCalendarWidget';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { AppStore } from '../hooks/useAppStore';
import { AppView, AvatarId } from '../types';
import {
  ACHIEVEMENT_DEFINITIONS,
  AVATAR_PRESETS,
  computeLevelInfo,
} from '../utils/gamificationEngine';
import { formatDuration, formatShortDate } from '../utils/practiceEngine';

interface ProfilePageProps {
  store: AppStore;
  onNavigate: (view: AppView) => void;
  onOpenAuth: (mode: AuthModalMode) => void;
}

export function ProfilePage({ store, onNavigate, onOpenAuth }: ProfilePageProps) {
  const { data, authUser, cloudSyncStatus } = store;

  const [displayName, setDisplayName] = useState(data.profile.displayName);
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarId>(data.profile.avatarId);
  const [nameError, setNameError] = useState<string | null>(null);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);

  useEffect(() => {
    setDisplayName(data.profile.displayName);
    setSelectedAvatar(data.profile.avatarId);
  }, [data.profile.displayName, data.profile.avatarId]);

  const levelInfo = useMemo(() => computeLevelInfo(data.xp), [data.xp]);

  const totalStudyDays = useMemo(
    () =>
      Object.values(data.studyCalendar).filter((entry) => entry.sessionsCount > 0).length,
    [data.studyCalendar]
  );

  const totalAnswered = useMemo(() => {
    let total = 0;
    for (const stat of Object.values(data.questionStats)) {
      total += stat.totalAttempts;
    }
    return total;
  }, [data.questionStats]);

  const { bestTopicName, worstTopicName } = useMemo(() => {
    const topicPerf = data.topics
      .map((topic) => {
        const qs = data.questions.filter((q) => q.topicId === topic.id);
        let attempts = 0;
        let correct = 0;
        let wrong = 0;
        for (const q of qs) {
          const stat = data.questionStats[q.id];
          if (!stat) continue;
          attempts += stat.totalAttempts;
          correct += stat.correctCount;
          wrong += stat.wrongCount;
        }
        return {
          name: topic.name,
          attempts,
          wrong,
          accuracy: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
        };
      })
      .filter((t) => t.attempts > 0);

    const best =
      topicPerf.length > 0
        ? [...topicPerf].sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0))[0].name
        : 'Chưa có dữ liệu';

    const withWrong = topicPerf.filter((t) => t.wrong > 0);
    const worst =
      withWrong.length > 0
        ? [...withWrong].sort((a, b) => b.wrong - a.wrong)[0].name
        : 'Chưa có câu sai';

    return { bestTopicName: best, worstTopicName: worst };
  }, [data.topics, data.questions, data.questionStats]);

  const unlockedBadges = useMemo(() => {
    return ACHIEVEMENT_DEFINITIONS.filter((def) => Boolean(data.achievements[def.id])).map(
      (def) => ({
        def,
        unlockedAt: data.achievements[def.id].unlockedAt,
      })
    );
  }, [data.achievements]);

  const isDirty =
    displayName.trim() !== data.profile.displayName ||
    selectedAvatar !== data.profile.avatarId;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      setNameError('Vui lòng nhập tên hiển thị của bạn.');
      return;
    }
    store.updateProfile(trimmed, selectedAvatar);
    setNameError(null);
  };

  const personalRecordCards = [
    {
      label: 'Câu đúng nhiều nhất / phiên',
      value: `${data.personalRecords.bestSessionCorrect} câu`,
    },
    {
      label: 'Phiên luyện dài nhất',
      value: formatDuration(data.personalRecords.longestSessionSeconds),
    },
    {
      label: 'Chuỗi ngày cao nhất',
      value: `${data.personalRecords.longestStreak} ngày`,
    },
    {
      label: 'Tổng kinh nghiệm (XP)',
      value: `${data.xp} XP`,
    },
    {
      label: 'Tổng câu đã trả lời',
      value: `${totalAnswered} câu`,
    },
    {
      label: 'Tỷ lệ chính xác cao nhất',
      value: `${data.personalRecords.highestAccuracy}%`,
    },
    {
      label: 'Chủ đề kết quả tốt nhất',
      value: bestTopicName,
      isText: true,
    },
    {
      label: 'Chủ đề cần cải thiện nhất',
      value: worstTopicName,
      isText: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Hồ sơ học tập cá nhân</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tùy chỉnh thông tin cá nhân, quản lý tài khoản đồng bộ đám mây và theo dõi thành tích học
          tập thực tế.
        </p>
      </div>

      {/* Account & Cloud Sync Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              authUser && cloudSyncStatus === 'synced'
                ? 'bg-emerald-50 text-emerald-700'
                : authUser && cloudSyncStatus === 'unverified'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-indigo-50 text-indigo-600'
            }`}
          >
            {authUser && cloudSyncStatus === 'unverified' ? (
              <MailCheck className="w-5 h-5" />
            ) : authUser ? (
              <Cloud className="w-5 h-5" />
            ) : (
              <CloudOff className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              {authUser ? 'Tài khoản & Đồng bộ đám mây' : 'Chưa đăng nhập tài khoản'}
            </h2>
            {authUser ? (
              <div className="mt-1 space-y-0.5">
                <p className="text-sm text-slate-700 truncate">
                  {authUser.email ?? 'Tài khoản đã liên kết'}
                </p>
                <p className="text-xs text-slate-500">
                  {cloudSyncStatus === 'synced' &&
                    'Dữ liệu bộ câu hỏi, XP, chuỗi ngày học và huy hiệu đang được đồng bộ tự động với Firebase.'}
                  {cloudSyncStatus === 'syncing' && 'Đang đồng bộ dữ liệu với đám mây...'}
                  {cloudSyncStatus === 'unverified' &&
                    'Email chưa xác minh. Hãy mở liên kết trong email của bạn để kích hoạt đồng bộ đám mây.'}
                  {cloudSyncStatus === 'error' &&
                    'Tạm thời chưa đồng bộ được lên đám mây. Mọi thay đổi vẫn được lưu an toàn trong trình duyệt.'}
                </p>
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Bạn đang học ở chế độ lưu cục bộ. Đăng nhập hoặc tạo tài khoản mới để tự động sao
                lưu và đồng bộ toàn bộ tiến độ học tập giữa các thiết bị.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!authUser ? (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>Đăng nhập</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                <span>Đăng ký</span>
              </button>
            </>
          ) : (
            <>
              {cloudSyncStatus === 'unverified' ? (
                <>
                  <button
                    type="button"
                    onClick={() => void store.recheckEmailVerification()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Tôi đã xác minh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void store.resendVerificationEmail()}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    Gửi lại email
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={cloudSyncStatus === 'syncing'}
                  onClick={() => void store.manualCloudSync()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  <span>{cloudSyncStatus === 'syncing' ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfirmSignOutOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Top Grid: Profile Overview + Edit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Profile Summary Card */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <AvatarIcon avatarId={selectedAvatar} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-indigo-700">
                Level {levelInfo.level} · {levelInfo.title}
              </p>
              <h2 className="text-xl font-bold text-slate-900 truncate mt-0.5">
                {data.profile.displayName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tham gia từ {formatShortDate(data.profile.createdAt)}
              </p>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/90 to-slate-50 border border-indigo-100 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-900 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Kinh nghiệm hiện tại
              </span>
              <span className="font-mono font-bold tabular-nums text-indigo-700">
                {levelInfo.totalXp} XP
              </span>
            </div>
            <div className="h-2.5 w-full bg-white rounded-full overflow-hidden border border-indigo-100">
              <div
                className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
              <span>
                {levelInfo.xpInCurrentLevel} / {levelInfo.xpNeededForNext} XP
              </span>
              <span>Còn {levelInfo.xpRemaining} XP lên Level {levelInfo.level + 1}</span>
            </div>
          </div>

          {/* Key Counters */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
              <p className="text-[11px] text-slate-500">Ngày học</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {totalStudyDays}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
              <p className="text-[11px] text-slate-500">Chuỗi hiện tại</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-amber-600 inline-flex items-center justify-center gap-1">
                <Flame className="w-4 h-4" />
                {data.streak.current}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
              <p className="text-[11px] text-slate-500">Huy hiệu</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-indigo-700">
                {unlockedBadges.length}/{ACHIEVEMENT_DEFINITIONS.length}
              </p>
            </div>
          </div>
        </section>

        {/* Edit Profile Form */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Edit3 className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Chỉnh sửa hồ sơ cục bộ</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Tên hiển thị
              </label>
              <input
                id="profile-display-name"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Nhập tên hoặc biệt danh học tập của bạn..."
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {nameError && <p className="mt-1.5 text-xs text-red-600">{nameError}</p>}
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2.5">
                Chọn biểu tượng đại diện (Avatar)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {AVATAR_PRESETS.map((preset) => {
                  const active = selectedAvatar === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedAvatar(preset.id)}
                      className={`p-3 rounded-xl border flex items-center gap-2.5 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/60'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <AvatarIcon avatarId={preset.id} size="sm" />
                      <span className="text-xs font-medium text-slate-800 truncate flex-1">
                        {preset.label}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                {authUser && cloudSyncStatus === 'synced'
                  ? 'Hồ sơ được lưu cục bộ và tự động đồng bộ lên tài khoản đám mây.'
                  : 'Hồ sơ được lưu trực tiếp trên trình duyệt, không bắt buộc tài khoản.'}
              </p>
              <button
                type="submit"
                disabled={!isDirty}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                Lưu hồ sơ
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Personal Records Board */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>Bảng thành tích cá nhân</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Các kỷ lục cá nhân ghi nhận từ dữ liệu luyện tập thực tế của bạn.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {personalRecordCards.map((item) => (
            <div
              key={item.label}
              className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80"
            >
              <p className="text-xs text-slate-500">{item.label}</p>
              <p
                className={`mt-1.5 font-bold text-slate-900 truncate ${
                  item.isText ? 'text-sm' : 'text-lg font-mono tabular-nums'
                }`}
                title={item.value}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Grid: Monthly Study Calendar + Unlocked Badges Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6">
          <StudyCalendarWidget studyCalendar={data.studyCalendar} streak={data.streak} />
        </div>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Huy hiệu đã đạt</h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {unlockedBadges.length} / {ACHIEVEMENT_DEFINITIONS.length} huy hiệu đã mở khóa
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              Xem tất cả
            </button>
          </div>

          {unlockedBadges.length === 0 ? (
            <div className="py-10 text-center space-y-2 bg-slate-50 rounded-lg border border-slate-100">
              <Award className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-700">Chưa có huy hiệu nào được mở khóa</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Hoàn thành phiên luyện tập đầu tiên để nhận huy hiệu "Khởi động".
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {unlockedBadges.slice(0, 6).map(({ def, unlockedAt }) => (
                <div key={def.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{def.title}</p>
                    <p className="text-xs text-slate-500 truncate">{def.conditionText}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-emerald-700 shrink-0">
                    {formatShortDate(unlockedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmSignOutOpen}
        onClose={() => setConfirmSignOutOpen(false)}
        title="Đăng xuất khỏi tài khoản?"
        message="Dữ liệu hiện tại vẫn được giữ an toàn trên trình duyệt và bạn có thể đăng nhập lại bất cứ lúc nào để tiếp tục đồng bộ đám mây."
        tone="primary"
        confirmLabel="Đăng xuất"
        onConfirm={() => void store.signOutUser()}
      />
    </div>
  );
}
