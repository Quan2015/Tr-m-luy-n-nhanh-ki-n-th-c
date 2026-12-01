export interface BannerPreset {
  id: string;
  label: string;
  description: string;
  url: string;
}

export interface DashboardBannerConfig {
  source: 'preset' | 'upload' | 'link';
  presetId?: string;
  url: string;
  label?: string;
}

export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: 'minimal_study',
    label: 'Góc học tập sáng sớm',
    description: 'Bàn học tối giản ngập ánh nắng ban mai',
    url: '/src/assets/images/banner_minimal_study_1795921533798.jpg',
  },
  {
    id: 'modern_library',
    label: 'Thư viện hiện đại',
    description: 'Không gian đọc sách rộng rãi, yên tĩnh',
    url: '/src/assets/images/banner_modern_library_1795921535121.jpg',
  },
  {
    id: 'evening_focus',
    label: 'Tập trung buổi tối',
    description: 'Ánh đèn bàn ấm áp cho những giờ ôn bài sâu',
    url: '/src/assets/images/banner_evening_focus_1795921536394.jpg',
  },
  {
    id: 'mountain_horizon',
    label: 'Chân trời bình minh',
    description: 'Khung cảnh tĩnh lặng giúp thư giãn đầu óc',
    url: '/src/assets/images/banner_mountain_horizon_1795921536567.jpg',
  },
];

const BANNER_STORAGE_KEY = 'tram_luyen_nhanh_dashboard_banner_v1';
const USER_BANNER_STORAGE_PREFIX = 'tram_luyen_nhanh_dashboard_banner_user_';

function getBannerStorageKey(uid?: string | null): string {
  const cleanUid = typeof uid === 'string' ? uid.trim() : '';
  return cleanUid ? `${USER_BANNER_STORAGE_PREFIX}${cleanUid}` : BANNER_STORAGE_KEY;
}

export const DEFAULT_BANNER_CONFIG: DashboardBannerConfig = {
  source: 'preset',
  presetId: BANNER_PRESETS[0].id,
  url: BANNER_PRESETS[0].url,
  label: BANNER_PRESETS[0].label,
};

export function isSafeHttpImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function loadDashboardBanner(uid?: string | null): DashboardBannerConfig {
  try {
    const raw = window.localStorage.getItem(getBannerStorageKey(uid));
    if (!raw) return DEFAULT_BANNER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<DashboardBannerConfig>;

    if (parsed.source === 'preset' && parsed.presetId) {
      const preset = BANNER_PRESETS.find((p) => p.id === parsed.presetId);
      if (preset) {
        return {
          source: 'preset',
          presetId: preset.id,
          url: preset.url,
          label: preset.label,
        };
      }
    }

    if (parsed.source === 'link' && typeof parsed.url === 'string' && isSafeHttpImageUrl(parsed.url)) {
      return {
        source: 'link',
        url: parsed.url.trim(),
        label: 'Ảnh từ liên kết',
      };
    }

    if (
      parsed.source === 'upload' &&
      typeof parsed.url === 'string' &&
      parsed.url.startsWith('data:image/jpeg;base64,')
    ) {
      return {
        source: 'upload',
        url: parsed.url,
        label: parsed.label || 'Ảnh tải lên',
      };
    }

    return DEFAULT_BANNER_CONFIG;
  } catch {
    return DEFAULT_BANNER_CONFIG;
  }
}

export function saveDashboardBanner(config: DashboardBannerConfig, uid?: string | null): boolean {
  try {
    window.localStorage.setItem(getBannerStorageKey(uid), JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

const ALLOWED_UPLOAD_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

/**
 * Validates and compresses a user-uploaded image file to a clean JPEG data URL
 * (max width 1600px) so it loads cleanly and fits comfortably in localStorage.
 */
export function processUploadedBannerFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_UPLOAD_MIME.has(file.type)) {
      reject(new Error('Chỉ hỗ trợ định dạng ảnh JPG, PNG, WebP hoặc GIF.'));
      return;
    }

    const maxBytes = 8 * 1024 * 1024;
    if (file.size > maxBytes) {
      reject(new Error('Dung lượng ảnh tối đa 8MB. Vui lòng chọn ảnh nhẹ hơn.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const maxWidth = 1600;
        const maxHeight = 900;
        let width = img.naturalWidth || 1280;
        let height = img.naturalHeight || 720;

        const scale = Math.min(1, maxWidth / width, maxHeight / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Trình duyệt không hỗ trợ xử lý hình ảnh.'));
          return;
        }

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Không thể xử lý tệp ảnh này. Vui lòng thử ảnh khác.'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc tệp ảnh. Tệp có thể bị hỏng.'));
    };

    img.src = objectUrl;
  });
}
