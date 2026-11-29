import React from 'react';
import {
  BarChart3,
  BookOpen,
  FolderKanban,
  Home,
  Play,
  Settings,
  Zap,
} from 'lucide-react';
import { AppView } from '../types';

interface AppLayoutProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenQuickPractice: () => void;
  needsReviewCount: number;
  isPracticing: boolean;
  children: React.ReactNode;
}

interface NavItem {
  id: AppView;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Trang chủ', mobileLabel: 'Trang chủ', icon: Home },
  { id: 'library', label: 'Thư viện câu hỏi', mobileLabel: 'Thư viện', icon: FolderKanban },
  { id: 'statistics', label: 'Thống kê học tập', mobileLabel: 'Thống kê', icon: BarChart3 },
  { id: 'settings', label: 'Cài đặt & Dữ liệu', mobileLabel: 'Cài đặt', icon: Settings },
];

export function AppLayout({
  currentView,
  onNavigate,
  onOpenQuickPractice,
  needsReviewCount,
  isPracticing,
  children,
}: AppLayoutProps) {
  // During an active quiz session, hide distracting navigation chrome and give focus to the practice canvas.
  if (isPracticing) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>
      </div>
    );
  }

  const activeNavId: AppView = currentView === 'questions' ? 'library' : currentView;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 text-[15px] tracking-tight truncate">
            Trạm Luyện Nhanh
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          {needsReviewCount > 0 && (
            <div className="px-3 py-2.5 rounded-lg bg-amber-50/70 border border-amber-200/70">
              <p className="text-xs font-medium text-amber-900">
                <span className="font-mono tabular-nums font-semibold">{needsReviewCount}</span> câu cần ôn lại
              </p>
              <p className="text-xs text-amber-700 mt-0.5 leading-snug">
                Ưu tiên ôn những câu hay nhầm để nhớ chắc hơn.
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenQuickPractice}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>Luyện tập ngay</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Mobile Top Bar (compact, 52px height) */}
        <header className="lg:hidden sticky top-0 z-20 h-13 bg-white/95 backdrop-blur border-b border-slate-200 px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2 min-w-0"
          >
            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm tracking-tight truncate">
              Trạm Luyện Nhanh Kiến Thức
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenQuickPractice}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Luyện ngay</span>
          </button>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (56px height) */}
      <nav
        aria-label="Điều hướng di động"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export { BookOpen };
