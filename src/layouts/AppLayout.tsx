import React, { useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Award,
  BarChart3,
  Cloud,
  CloudOff,
  FolderKanban,
  History,
  Home,
  LogIn,
  LogOut,
  Menu,
  Play,
  Settings,
  User,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { AuthModalMode } from '../components/auth/AuthModal';
import { AvatarIcon } from '../components/gamification/AvatarIcon';
import { CloudSyncStatus } from '../hooks/useAppStore';
import { AppData, AppView } from '../types';
import { computeLevelInfo } from '../utils/gamificationEngine';

interface AppLayoutProps {
  data: AppData;
  authUser: FirebaseUser | null;
  cloudSyncStatus: CloudSyncStatus;
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenQuickPractice: () => void;
  onOpenAuth: (mode: AuthModalMode) => void;
  onSignOut: () => void;
  isPracticing: boolean;
  children: React.ReactNode;
}

interface SidebarItem {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function AppLayout({
  data,
  authUser,
  cloudSyncStatus,
  currentView,
  onNavigate,
  onOpenQuickPractice,
  onOpenAuth,
  onSignOut,
  isPracticing,
  children,
}: AppLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  // During an active quiz session, hide navigation chrome for focused studying
  if (isPracticing) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-8">{children}</main>
      </div>
    );
  }

  const levelInfo = computeLevelInfo(data.xp);
  const activeNavId: AppView = currentView === 'questions' ? 'library' : currentView;

  const sidebarItems: SidebarItem[] = [
    { id: 'dashboard', label: 'Tổng quan', icon: Home },
    { id: 'library', label: 'Thư viện', icon: FolderKanban },
    { id: 'statistics', label: 'Thống kê', icon: BarChart3 },
    { id: 'achievements', label: 'Huy hiệu', icon: Award },
    { id: 'history', label: 'Lịch sử', icon: History },
    { id: 'profile', label: 'Hồ sơ', icon: User },
    { id: 'settings', label: 'Cài đặt', icon: Settings },
  ];

  const handleSidebarClick = (id: AppView) => {
    setDrawerOpen(false);
    onNavigate(id);
  };

  const renderSidebarNav = () => (
    <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto" aria-label="Điều hướng chính">
      {sidebarItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeNavId === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSidebarClick(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isActive
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  const syncStatusLabel =
    cloudSyncStatus === 'synced'
      ? 'Đã đồng bộ đám mây'
      : cloudSyncStatus === 'syncing'
        ? 'Đang đồng bộ...'
        : cloudSyncStatus === 'unverified'
          ? 'Chờ xác minh email'
          : cloudSyncStatus === 'error'
            ? 'Lưu cục bộ (lỗi đồng bộ)'
            : 'Chế độ ngoại tuyến';

  const renderAccountFooter = (closeDrawer?: () => void) => (
    <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 shrink-0 space-y-2.5">
      <button
        type="button"
        onClick={() => {
          closeDrawer?.();
          onNavigate('profile');
        }}
        className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100/90 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 transition-colors flex items-center gap-3 text-left"
      >
        <AvatarIcon avatarId={data.profile.avatarId} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            {data.profile.displayName}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            Lv.{levelInfo.level} · {levelInfo.totalXp} XP
          </p>
        </div>
      </button>

      {authUser ? (
        <div className="px-1 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p
              className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate"
              title={authUser.email ?? ''}
            >
              {authUser.email ?? 'Tài khoản đã đăng nhập'}
            </p>
            <p
              className={`text-[11px] flex items-center gap-1 mt-0.5 ${
                cloudSyncStatus === 'synced'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : cloudSyncStatus === 'unverified'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {cloudSyncStatus === 'synced' || cloudSyncStatus === 'syncing' ? (
                <Cloud className="w-3 h-3 shrink-0" />
              ) : (
                <CloudOff className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">{syncStatusLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              closeDrawer?.();
              onSignOut();
            }}
            title="Đăng xuất"
            aria-label="Đăng xuất tài khoản"
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              closeDrawer?.();
              onOpenAuth('login');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span>Đăng nhập</span>
          </button>
          <button
            type="button"
            onClick={() => {
              closeDrawer?.();
              onOpenAuth('signup');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Đăng ký</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 dark:text-slate-100 text-[15px] tracking-tight truncate">
            Trạm Luyện Nhanh
          </span>
        </div>

        {renderSidebarNav()}

        {renderAccountFooter()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-slate-900/50 dark:bg-black/65 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-xl flex flex-col">
            <div className="px-4 h-14 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                  Trạm Luyện Nhanh
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng menu"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderSidebarNav()}

            {renderAccountFooter(() => setDrawerOpen(false))}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Mobile Compact Top Header (52px) */}
        <header className="lg:hidden sticky top-0 z-20 h-13 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
              className="p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2 min-w-0"
            >
              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight truncate">
                Trạm Luyện Nhanh
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!authUser && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Đăng nhập</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenQuickPractice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Luyện ngay</span>
            </button>
          </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation (56px, 5 items) */}
      <nav
        aria-label="Điều hướng nhanh di động"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {(
          [
            { id: 'dashboard', label: 'Tổng quan', icon: Home },
            { id: 'library', label: 'Thư viện', icon: FolderKanban },
            { id: 'achievements', label: 'Huy hiệu', icon: Award },
            { id: 'history', label: 'Lịch sử', icon: History },
            { id: 'profile', label: 'Hồ sơ', icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activeNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
