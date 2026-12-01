import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Images,
  Link2,
  Upload,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import {
  BANNER_PRESETS,
  DashboardBannerConfig,
  isSafeHttpImageUrl,
  processUploadedBannerFile,
} from '../../services/bannerStorage';

interface ChangeBannerModalProps {
  open: boolean;
  currentBanner: DashboardBannerConfig;
  onClose: () => void;
  onApplyBanner: (next: DashboardBannerConfig) => void;
}

type BannerModalTab = 'upload' | 'library';

export function ChangeBannerModal({
  open,
  currentBanner,
  onClose,
  onApplyBanner,
}: ChangeBannerModalProps) {
  const [activeTab, setActiveTab] = useState<BannerModalTab>('upload');

  // Upload file state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Paste link state
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkPreviewBroken, setLinkPreviewBroken] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab('upload');
      setUploadedPreview(null);
      setUploadedFileName('');
      setUploadError(null);
      setLinkInput(currentBanner.source === 'link' ? currentBanner.url : '');
      setLinkError(null);
      setLinkPreviewBroken(false);
    }
  }, [open, currentBanner]);

  const handleSelectedFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadingFile(true);
    try {
      const dataUrl = await processUploadedBannerFile(file);
      setUploadedPreview(dataUrl);
      setUploadedFileName(file.name);
    } catch (err) {
      setUploadedPreview(null);
      setUploadedFileName('');
      setUploadError(
        err instanceof Error ? err.message : 'Không thể xử lý tệp ảnh đã chọn.'
      );
    } finally {
      setUploadingFile(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void handleSelectedFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    void handleSelectedFile(file);
  };

  const handleApplyUploaded = () => {
    if (!uploadedPreview) return;
    onApplyBanner({
      source: 'upload',
      url: uploadedPreview,
      label: uploadedFileName || 'Ảnh tải lên',
    });
    onClose();
  };

  const handleApplyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkInput.trim();
    if (!isSafeHttpImageUrl(trimmed)) {
      setLinkError('Vui lòng dán đường dẫn ảnh hợp lệ bắt đầu bằng https:// hoặc http://.');
      return;
    }
    setLinkError(null);
    onApplyBanner({
      source: 'link',
      url: trimmed,
      label: 'Ảnh từ liên kết',
    });
    onClose();
  };

  const canPreviewLink = isSafeHttpImageUrl(linkInput.trim());

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thay đổi ảnh Banner"
      description="Tải lên ảnh từ máy, dán đường dẫn ảnh hoặc chọn ảnh có sẵn trong thư viện."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* 2 Main Mode Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'upload'
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Tải lên banner</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'library'
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Images className="w-4 h-4 shrink-0" />
            <span>Ảnh có sẵn trong thư viện</span>
          </button>
        </div>

        {/* Tab 1: Upload Banner (2 zones: File Upload & Paste Link) */}
        {activeTab === 'upload' && (
          <div className="space-y-5">
            {/* Zone 1: Upload File from Computer */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/40 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">1. Tải tệp ảnh từ thiết bị</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Hỗ trợ JPG, PNG, WebP, GIF (tối đa 8MB). Khuyến nghị tỷ lệ ngang 16:9.
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`rounded-lg border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/70'
                }`}
              >
                <Upload className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mx-auto" />
                <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {uploadingFile
                    ? 'Đang xử lý ảnh...'
                    : 'Nhấn để chọn tệp hoặc kéo thả ảnh vào đây'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {uploadedFileName ? `Đã chọn: ${uploadedFileName}` : 'Chưa chọn tệp ảnh nào'}
                </p>
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/45 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {uploadedPreview && (
                <div className="space-y-3">
                  <div className="h-32 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
                    <img
                      src={uploadedPreview}
                      alt="Xem trước banner tải lên"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleApplyUploaded}
                      className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors"
                    >
                      Áp dụng ảnh tải lên
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Zone 2: Paste Image Link */}
            <form
              onSubmit={handleApplyLink}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/40 dark:bg-slate-800/40"
              noValidate
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">2. Dán đường dẫn ảnh (URL)</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Nhập liên kết ảnh trực tiếp (https://...) để đặt làm banner trang chủ.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="url"
                    value={linkInput}
                    onChange={(e) => {
                      setLinkInput(e.target.value);
                      setLinkError(null);
                      setLinkPreviewBroken(false);
                    }}
                    placeholder="https://example.com/banner.jpg"
                    className="w-full pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!linkInput.trim()}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Áp dụng link
                </button>
              </div>

              {linkError && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/45 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{linkError}</span>
                </div>
              )}

              {canPreviewLink && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Xem trước từ đường dẫn:</p>
                  <div className="h-32 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    {linkPreviewBroken ? (
                      <div className="text-center px-4 text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-1">
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                        <span>Không tải được ảnh xem trước từ liên kết này. Hãy kiểm tra lại URL.</span>
                      </div>
                    ) : (
                      <img
                        src={linkInput.trim()}
                        alt="Xem trước banner từ liên kết"
                        referrerPolicy="no-referrer"
                        onError={() => setLinkPreviewBroken(true)}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Tab 2: Built-in Banner Library */}
        {activeTab === 'library' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chọn một mẫu banner có sẵn bên dưới để áp dụng ngay cho trang Tổng quan.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {BANNER_PRESETS.map((preset) => {
                const isSelected =
                  currentBanner.source === 'preset' && currentBanner.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onApplyBanner({
                        source: 'preset',
                        presetId: preset.id,
                        url: preset.url,
                        label: preset.label,
                      });
                      onClose();
                    }}
                    className={`group text-left rounded-xl overflow-hidden border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isSelected
                        ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <div className="relative h-28 bg-slate-900 overflow-hidden">
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-3 bg-white dark:bg-slate-900">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{preset.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {preset.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
