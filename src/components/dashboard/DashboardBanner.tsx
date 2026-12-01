import { useEffect, useState } from 'react';
import { Image as ImageIcon, Settings, Zap } from 'lucide-react';
import { DashboardBannerConfig } from '../../services/bannerStorage';

interface DashboardBannerProps {
  banner: DashboardBannerConfig;
  greeting: string;
  displayName: string;
  todayLabel: string;
  onOpenChangeBanner: () => void;
  onOpenSettings: () => void;
}

export function DashboardBanner({
  banner,
  greeting,
  displayName,
  todayLabel,
  onOpenChangeBanner,
  onOpenSettings,
}: DashboardBannerProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [banner.url]);

  return (
    <section
      aria-label="Banner chào mừng"
      className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 h-48 sm:h-56 lg:h-60"
    >
      {/* Background Banner Media with Resilient Fallback */}
      {!imageError ? (
        <img
          src={banner.url}
          alt={banner.label || 'Banner Trạm Luyện Nhanh Kiến Thức'}
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800"
        />
      )}

      {/* Measured Scrim for WCAG AA Legibility Across Any Photo Luminance */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-slate-950/20"
      />

      {/* Bottom-Left Hero Greeting Copy */}
      <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-6 pointer-events-none">
        <div className="space-y-1 max-w-2xl pointer-events-auto">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-200/95">
            <span className="inline-flex items-center gap-1 font-semibold text-white">
              <Zap className="w-3.5 h-3.5 text-indigo-300" />
              Trạm Luyện Nhanh Kiến Thức
            </span>
            <span aria-hidden="true" className="text-slate-300/70">
              ·
            </span>
            <span className="capitalize">{todayLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight text-balance">
            {greeting}, {displayName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200/90 max-w-xl">
            Ôn nhanh – Nhớ lâu – Tự tin kiểm tra. Dành vài phút mỗi ngày để giữ vững chuỗi học tập.
          </p>
        </div>
      </div>

      {/* Top-Right Controls */}
      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenChangeBanner}
          className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/90 hover:bg-white text-slate-900 text-xs font-medium backdrop-blur-sm border border-white/60 shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
          <span>Change Banner</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Mở cài đặt"
          title="Cài đặt & Dữ liệu"
          className="cursor-pointer p-2 rounded-lg bg-white/90 hover:bg-white text-slate-700 backdrop-blur-sm border border-white/60 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
