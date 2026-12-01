export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColorId = 'indigo' | 'blue' | 'emerald' | 'violet' | 'rose';
export type FontSizeScale = 'sm' | 'md' | 'lg';
export type RadiusStyle = 'sharp' | 'default' | 'soft';

export interface AppearancePreferences {
  themeMode: ThemeMode;
  accent: AccentColorId;
  fontSize: FontSizeScale;
  radius: RadiusStyle;
  reduceMotion: boolean;
}

export interface AccentOption {
  id: AccentColorId;
  label: string;
  swatchHex: string;
  softHex: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'indigo', label: 'Chàm', swatchHex: '#4f46e5', softHex: '#eef2ff' },
  { id: 'blue', label: 'Xanh dương', swatchHex: '#2563eb', softHex: '#eff6ff' },
  { id: 'emerald', label: 'Xanh ngọc', swatchHex: '#059669', softHex: '#ecfdf5' },
  { id: 'violet', label: 'Tím', swatchHex: '#7c3aed', softHex: '#f5f3ff' },
  { id: 'rose', label: 'San hô', swatchHex: '#e11d48', softHex: '#fff1f2' },
];

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  themeMode: 'light',
  accent: 'indigo',
  fontSize: 'md',
  radius: 'default',
  reduceMotion: false,
};

const APPEARANCE_STORAGE_KEY = 'tram_luyen_nhanh_appearance_v1';

const VALID_THEME_MODES = new Set<ThemeMode>(['light', 'dark', 'system']);
const VALID_ACCENTS = new Set<AccentColorId>(['indigo', 'blue', 'emerald', 'violet', 'rose']);
const VALID_FONT_SIZES = new Set<FontSizeScale>(['sm', 'md', 'lg']);
const VALID_RADIUS = new Set<RadiusStyle>(['sharp', 'default', 'soft']);

export function loadAppearance(): AppearancePreferences {
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearancePreferences>;

    return {
      themeMode:
        parsed.themeMode && VALID_THEME_MODES.has(parsed.themeMode)
          ? parsed.themeMode
          : DEFAULT_APPEARANCE.themeMode,
      accent:
        parsed.accent && VALID_ACCENTS.has(parsed.accent)
          ? parsed.accent
          : DEFAULT_APPEARANCE.accent,
      fontSize:
        parsed.fontSize && VALID_FONT_SIZES.has(parsed.fontSize)
          ? parsed.fontSize
          : DEFAULT_APPEARANCE.fontSize,
      radius:
        parsed.radius && VALID_RADIUS.has(parsed.radius)
          ? parsed.radius
          : DEFAULT_APPEARANCE.radius,
      reduceMotion: Boolean(parsed.reduceMotion),
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveAppearance(prefs: AppearancePreferences): void {
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export function applyAppearanceToDocument(prefs: AppearancePreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = resolveIsDark(prefs.themeMode);

  root.classList.toggle('dark', isDark);
  root.dataset.accent = prefs.accent;
  root.dataset.fontSize = prefs.fontSize;
  root.dataset.radius = prefs.radius;
  root.dataset.reducedMotion = prefs.reduceMotion ? 'true' : 'false';
}

export function isDefaultAppearance(prefs: AppearancePreferences): boolean {
  return (
    prefs.themeMode === DEFAULT_APPEARANCE.themeMode &&
    prefs.accent === DEFAULT_APPEARANCE.accent &&
    prefs.fontSize === DEFAULT_APPEARANCE.fontSize &&
    prefs.radius === DEFAULT_APPEARANCE.radius &&
    prefs.reduceMotion === DEFAULT_APPEARANCE.reduceMotion
  );
}
