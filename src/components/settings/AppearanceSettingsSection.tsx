import { useEffect, useState } from 'react';
import {
  Check,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  AccentColorId,
  AppearancePreferences,
  applyAppearanceToDocument,
  DEFAULT_APPEARANCE,
  FontSizeScale,
  isDefaultAppearance,
  loadAppearance,
  RadiusStyle,
  saveAppearance,
  ThemeMode,
} from '../../services/appearanceStorage';

interface AppearanceSettingsSectionProps {
  onNotify?: (message: string) => void;
}

export function AppearanceSettingsSection({ onNotify }: AppearanceSettingsSectionProps) {
  const [prefs, setPrefs] = useState<AppearancePreferences>(() => loadAppearance());

  useEffect(() => {
    applyAppearanceToDocument(prefs);
    saveAppearance(prefs);
  }, [prefs]);

  const updatePrefs = (patch: Partial<AppearancePreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setPrefs(DEFAULT_APPEARANCE);
    onNotify?.('Đã khôi phục giao diện về mặc định.');
  };

  const themeOptions: Array<{
    id: ThemeMode;
    label: string;
    hint: string;
    icon: typeof Sun;
  }> = [
    { id: 'light', label: 'Sáng', hint: 'Nền trắng sáng, rõ nét ban ngày', icon: Sun },
    { id: 'dark', label: 'Tối', hint: 'Nền tối dịu mắt khi ôn bài buổi tối', icon: Moon },
    { id: 'system', label: 'Theo hệ thống', hint: 'Tự động khớp giao diện thiết bị', icon: Monitor },
  ];

  const fontSizeOptions: Array<{ id: FontSizeScale; label: string; sampleClass: string }> = [
    { id: 'sm', label: 'Nhỏ gọn', sampleClass: 'text-xs' },
    { id: 'md', label: 'Tiêu chuẩn', sampleClass: 'text-sm' },
    { id: 'lg', label: 'Lớn dễ đọc', sampleClass: 'text-base' },
  ];

  const radiusOptions: Array<{ id: RadiusStyle; label: string; previewRadius: string }> = [
    { id: 'sharp', label: 'Sắc nét', previewRadius: 'rounded-[4px]' },
    { id: 'default', label: 'Tiêu chuẩn', previewRadius: 'rounded-lg' },
    { id: 'soft', label: 'Mềm mại', previewRadius: 'rounded-2xl' },
  ];

  const isDefault = isDefaultAppearance(prefs);

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Tùy chỉnh giao diện
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Chọn chế độ sáng/tối, màu nhấn chủ đạo, cỡ chữ và độ bo góc. Mọi thay đổi áp dụng ngay
              lập tức và tự động lưu trên thiết bị.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isDefault}
          onClick={handleReset}
          className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Mặc định</span>
        </button>
      </div>

      {/* 1. Theme Mode (Light / Dark / System) */}
      <div className="space-y-2.5">
        <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
          Chế độ hiển thị
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themeOptions.map((option) => {
            const Icon = option.icon;
            const active = prefs.themeMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => updatePrefs({ themeMode: option.id })}
                aria-pressed={active}
                className={`cursor-pointer text-left p-3.5 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 ring-1 ring-indigo-600/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
                }`}
              >
                {/* Mini Visual Surface Preview */}
                <div
                  aria-hidden="true"
                  className={`h-14 rounded-lg border overflow-hidden mb-3 flex ${
                    option.id === 'dark'
                      ? 'bg-slate-950 border-slate-800'
                      : option.id === 'light'
                        ? 'bg-slate-50 border-slate-200'
                        : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {option.id === 'system' ? (
                    <>
                      <div className="w-1/2 bg-slate-50 p-2 flex flex-col justify-between border-r border-slate-200">
                        <div className="h-2 w-8 rounded bg-indigo-500/80" />
                        <div className="space-y-1">
                          <div className="h-1.5 w-full rounded bg-slate-200" />
                          <div className="h-1.5 w-3/4 rounded bg-slate-200" />
                        </div>
                      </div>
                      <div className="w-1/2 bg-slate-950 p-2 flex flex-col justify-between">
                        <div className="h-2 w-8 rounded bg-indigo-400/90" />
                        <div className="space-y-1">
                          <div className="h-1.5 w-full rounded bg-slate-800" />
                          <div className="h-1.5 w-3/4 rounded bg-slate-800" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div
                        className={`w-1/4 p-1.5 space-y-1 border-r ${
                          option.id === 'dark'
                            ? 'bg-slate-900 border-slate-800'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="h-1.5 w-full rounded bg-indigo-500" />
                        <div
                          className={`h-1.5 w-3/4 rounded ${
                            option.id === 'dark' ? 'bg-slate-700' : 'bg-slate-200'
                          }`}
                        />
                        <div
                          className={`h-1.5 w-2/3 rounded ${
                            option.id === 'dark' ? 'bg-slate-800' : 'bg-slate-100'
                          }`}
                        />
                      </div>
                      <div className="flex-1 p-2 flex flex-col justify-between">
                        <div
                          className={`h-2 w-12 rounded ${
                            option.id === 'dark' ? 'bg-slate-700' : 'bg-slate-300'
                          }`}
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <div
                            className={`h-5 rounded border ${
                              option.id === 'dark'
                                ? 'bg-slate-900 border-slate-800'
                                : 'bg-white border-slate-200'
                            }`}
                          />
                          <div
                            className={`h-5 rounded border ${
                              option.id === 'dark'
                                ? 'bg-slate-900 border-slate-800'
                                : 'bg-white border-slate-200'
                            }`}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {option.label}
                    </span>
                  </div>
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {option.hint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Accent Color */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
        <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
          Màu nhấn chủ đạo
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {ACCENT_OPTIONS.map((accent) => {
            const active = prefs.accent === accent.id;
            return (
              <button
                key={accent.id}
                type="button"
                onClick={() => updatePrefs({ accent: accent.id as AccentColorId })}
                aria-pressed={active}
                className={`cursor-pointer flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-xs"
                  style={{ backgroundColor: accent.swatchHex }}
                >
                  {active && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                </span>
                <span className="truncate text-xs sm:text-sm">{accent.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Font Size & 4. Corner Radius */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <span className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
            Cỡ chữ hiển thị
          </span>
          <div className="grid grid-cols-3 gap-2">
            {fontSizeOptions.map((opt) => {
              const active = prefs.fontSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updatePrefs({ fontSize: opt.id })}
                  aria-pressed={active}
                  className={`cursor-pointer py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={opt.sampleClass}>Aa</span> · {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
            Bo góc giao diện
          </span>
          <div className="grid grid-cols-3 gap-2">
            {radiusOptions.map((opt) => {
              const active = prefs.radius === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updatePrefs({ radius: opt.id })}
                  aria-pressed={active}
                  className={`cursor-pointer py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 border-2 shrink-0 ${opt.previewRadius} ${
                      active ? 'border-white' : 'border-slate-400 dark:border-slate-500'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Reduced Motion Toggle */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Giảm hiệu ứng chuyển động
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tắt các hiệu ứng chuyển cảnh để tập trung tối đa khi luyện trắc nghiệm nhanh.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={prefs.reduceMotion}
          aria-label="Bật hoặc tắt giảm hiệu ứng chuyển động"
          onClick={() => updatePrefs({ reduceMotion: !prefs.reduceMotion })}
          className={`cursor-pointer relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
            prefs.reduceMotion ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              prefs.reduceMotion ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </section>
  );
}
