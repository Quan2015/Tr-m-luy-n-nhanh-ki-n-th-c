import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  UserPlus,
  Zap,
} from 'lucide-react';
import { AuthModalMode } from '../components/auth/AuthModal';
import { AppearanceSettingsSection } from '../components/settings/AppearanceSettingsSection';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { AppStore } from '../hooks/useAppStore';
import {
  getStorageByteSize,
  parseAndValidateImportJson,
  ParsedImportResult,
} from '../services/storage';
import { ExportScope, QuestionCountOption, TimeLimitOption } from '../types';

interface SettingsPageProps {
  store: AppStore;
  onOpenAuth: (mode: AuthModalMode) => void;
}

export function SettingsPage({ store, onOpenAuth }: SettingsPageProps) {
  const { data, authUser, cloudSyncStatus } = store;

  // Export options state
  const [exportScope, setExportScope] = useState<ExportScope>('all');
  const [exportTargetId, setExportTargetId] = useState<string>('');

  // Import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [importPreview, setImportPreview] = useState<ParsedImportResult | null>(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  // Restore & Clear dialogs
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const storageKb = useMemo(() => {
    const bytes = getStorageByteSize(authUser?.uid);
    return (bytes / 1024).toFixed(1);
    // Recalculate whenever data or active account updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, authUser?.uid]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateImportJson(text);
      setImportPreview(result);
    };
    reader.onerror = () => {
      setImportPreview({
        valid: false,
        error: 'Không thể đọc nội dung tệp. Vui lòng thử chọn lại tệp JSON hợp lệ.',
      });
    };
    reader.readAsText(file, 'utf-8');

    // Reset input value so selecting the same file again still triggers onChange
    event.target.value = '';
  };

  const handleExport = () => {
    if (exportScope === 'all') {
      store.exportData('all', undefined, 'toan-bo-du-lieu');
      return;
    }

    if (exportScope === 'subject') {
      const targetId = exportTargetId || data.subjects[0]?.id;
      const subject = data.subjects.find((s) => s.id === targetId);
      if (!subject) {
        store.pushToast('error', 'Không có môn học hợp lệ để xuất.');
        return;
      }
      store.exportData('subject', subject.id, subject.name);
      return;
    }

    if (exportScope === 'topic') {
      const targetId = exportTargetId || data.topics[0]?.id;
      const topic = data.topics.find((t) => t.id === targetId);
      if (!topic) {
        store.pushToast('error', 'Không có chủ đề hợp lệ để xuất.');
        return;
      }
      store.exportData('topic', topic.id, topic.name);
    }
  };

  const handleApplyImport = (mode: 'merge' | 'replace') => {
    if (!importPreview?.valid || !importPreview.normalized) return;
    store.importData(importPreview.normalized, mode);
    setImportPreview(null);
    setSelectedFileName('');
  };

  const countOptions: Array<{ value: QuestionCountOption; label: string }> = [
    { value: 5, label: '5 câu' },
    { value: 10, label: '10 câu' },
    { value: 15, label: '15 câu' },
    { value: 'all', label: 'Tất cả' },
  ];

  const timeOptions: Array<{ value: TimeLimitOption; label: string }> = [
    { value: 0, label: 'Không giới hạn' },
    { value: 180, label: '3 phút' },
    { value: 300, label: '5 phút' },
    { value: 600, label: '10 phút' },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Cài đặt & quản lý dữ liệu
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Tùy chỉnh giao diện học tập, cấu hình luyện tập mặc định và sao lưu dữ liệu JSON.
        </p>
      </div>

      {/* Appearance Customization */}
      <AppearanceSettingsSection
        onNotify={(message) => store.pushToast('success', message)}
      />

      {/* App Info & LocalStorage Stats */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Trạm Luyện Nhanh Kiến Thức
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Dữ liệu học tập luôn được lưu tự động trong trình duyệt (LocalStorage) để học mọi
                lúc. Khi đăng nhập tài khoản Firebase, toàn bộ câu hỏi, XP, chuỗi ngày học và lịch
                sử sẽ tự động đồng bộ lên đám mây.
              </p>
            </div>
          </div>
        </div>

        {/* Cloud Sync Row */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cloud
              className={`w-4 h-4 shrink-0 ${
                authUser && cloudSyncStatus === 'synced'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
              {authUser ? (
                <>
                  Đang đăng nhập:{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {authUser.email}
                  </span>
                  {' · '}
                  <span className="text-slate-500 dark:text-slate-400">
                    {cloudSyncStatus === 'synced'
                      ? 'Đã đồng bộ đám mây'
                      : cloudSyncStatus === 'syncing'
                        ? 'Đang đồng bộ...'
                        : cloudSyncStatus === 'unverified'
                          ? 'Chờ xác minh email'
                          : 'Đang lưu cục bộ'}
                  </span>
                </>
              ) : (
                'Chưa liên kết tài khoản đám mây (đang dùng chế độ ngoại tuyến).'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!authUser ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Đăng nhập</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Đăng ký</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void store.signOutUser()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Database className="w-3.5 h-3.5" />
              Dung lượng lưu
            </p>
            <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {storageKb} KB
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-xs text-slate-500 dark:text-slate-400">Môn học</p>
            <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {data.subjects.length}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-xs text-slate-500 dark:text-slate-400">Chủ đề</p>
            <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {data.topics.length}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-xs text-slate-500 dark:text-slate-400">Câu hỏi</p>
            <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {data.questions.length}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-xs text-slate-500 dark:text-slate-400">Lượt luyện</p>
            <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {data.sessionHistory.length}
            </p>
          </div>
        </div>
      </section>

      {/* Default Practice Settings */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Cấu hình luyện tập mặc định
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Tự động áp dụng khi mở hộp thoại thiết lập phiên luyện tập mới.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Số câu hỏi mặc định
            </span>
            <div className="grid grid-cols-4 gap-2">
              {countOptions.map((opt) => {
                const active = data.appSettings.defaultQuestionCount === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => store.updateSettings({ defaultQuestionCount: opt.value })}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Thời gian mặc định
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {timeOptions.map((opt) => {
                const active = data.appSettings.defaultTimeLimit === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => store.updateSettings({ defaultTimeLimit: opt.value })}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Export JSON */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Xuất dữ liệu (Export JSON)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Tải xuống tệp JSON để sao lưu hoặc chia sẻ bộ câu hỏi sang thiết bị khác.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <select
            aria-label="Phạm vi xuất dữ liệu"
            value={exportScope}
            onChange={(e) => {
              const scope = e.target.value as ExportScope;
              setExportScope(scope);
              if (scope === 'subject') setExportTargetId(data.subjects[0]?.id ?? '');
              else if (scope === 'topic') setExportTargetId(data.topics[0]?.id ?? '');
              else setExportTargetId('');
            }}
            className="px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Toàn bộ dữ liệu ứng dụng</option>
            <option value="subject" disabled={data.subjects.length === 0}>
              Một môn học cụ thể
            </option>
            <option value="topic" disabled={data.topics.length === 0}>
              Một chủ đề cụ thể
            </option>
          </select>

          {exportScope === 'subject' && (
            <select
              aria-label="Chọn môn học để xuất"
              value={exportTargetId || data.subjects[0]?.id || ''}
              onChange={(e) => setExportTargetId(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          {exportScope === 'topic' && (
            <select
              aria-label="Chọn chủ đề để xuất"
              value={exportTargetId || data.topics[0]?.id || ''}
              onChange={(e) => setExportTargetId(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {data.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Tải tệp JSON</span>
          </button>
        </div>
      </section>

      {/* Import JSON */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Nhập dữ liệu (Import JSON)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Chọn tệp JSON đã xuất từ ứng dụng. Hệ thống sẽ kiểm tra cấu trúc và dữ liệu trước khi
            nhập.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Chọn tệp JSON từ máy</span>
          </button>
          {selectedFileName && (
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
              {selectedFileName}
            </span>
          )}
        </div>

        {/* Validation Result Panel */}
        {importPreview && !importPreview.valid && (
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Tệp JSON không hợp lệ</p>
              <p className="mt-0.5 text-red-800 dark:text-red-300">{importPreview.error}</p>
            </div>
          </div>
        )}

        {importPreview && importPreview.valid && importPreview.summary && (
          <div className="p-4 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 space-y-3">
            <div className="flex items-start gap-2.5 text-emerald-950 dark:text-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">
                  Tệp hợp lệ (Schema v{importPreview.summary.version}) và sẵn sàng nhập
                </p>
                <p className="mt-0.5 text-emerald-800 dark:text-emerald-300 tabular-nums">
                  Tìm thấy {importPreview.summary.subjectCount} môn học,{' '}
                  {importPreview.summary.topicCount} chủ đề, {importPreview.summary.questionCount}{' '}
                  câu hỏi
                  {importPreview.summary.sessionCount > 0
                    ? `, ${importPreview.summary.sessionCount} phiên luyện`
                    : ''}
                  {importPreview.summary.xp > 0 ? `, ${importPreview.summary.xp} XP` : ''}
                  {importPreview.summary.achievementCount > 0
                    ? ` và ${importPreview.summary.achievementCount} huy hiệu.`
                    : '.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pl-6">
              <button
                type="button"
                onClick={() => handleApplyImport('merge')}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                Nhập thêm (giữ dữ liệu hiện có)
              </button>
              <button
                type="button"
                onClick={() => setConfirmReplaceOpen(true)}
                className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/50 text-red-700 dark:text-red-400 text-xs font-medium transition-colors whitespace-nowrap"
              >
                Thay thế toàn bộ dữ liệu hiện tại
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportPreview(null);
                  setSelectedFileName('');
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Restore Sample Data & Clear All Data */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Khôi phục & đặt lại dữ liệu
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Các thao tác dưới đây luôn yêu cầu xác nhận trước khi thực hiện.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="py-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Khôi phục bộ dữ liệu mẫu
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Khôi phục 3 bộ câu hỏi mẫu (Lịch sử, Khoa học tự nhiên, Tiếng Anh). Bạn có thể chọn
                bổ sung mà không xóa dữ liệu riêng hoặc đặt lại từ đầu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmRestoreOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <RefreshCw className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Khôi phục bộ dữ liệu mẫu</span>
            </button>
          </div>

          <div className="py-4 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-red-700 dark:text-red-400">
                Xóa toàn bộ dữ liệu
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Xóa sạch toàn bộ môn học, chủ đề, câu hỏi, XP, huy hiệu và lịch sử luyện tập trong
                trình duyệt.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/50 text-red-700 dark:text-red-400 text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <Trash2 className="w-4 h-4" />
              <span>Xóa toàn bộ dữ liệu</span>
            </button>
          </div>
        </div>
      </section>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmReplaceOpen}
        onClose={() => setConfirmReplaceOpen(false)}
        title="Thay thế toàn bộ dữ liệu hiện có?"
        message="Toàn bộ môn học, chủ đề, câu hỏi, XP, huy hiệu và lịch sử hiện tại sẽ bị ghi đè bởi tệp JSON này. Bạn có thể chọn sao lưu trước khi thay thế để an toàn."
        confirmLabel="Thay thế ngay"
        onConfirm={() => handleApplyImport('replace')}
        secondaryAction={{
          label: 'Sao lưu rồi thay thế',
          onClick: () => {
            store.exportData('all', undefined, 'ban-sao-luu-truoc-khi-nhap');
            handleApplyImport('replace');
          },
        }}
      />

      <ConfirmDialog
        open={confirmRestoreOpen}
        onClose={() => setConfirmRestoreOpen(false)}
        title="Khôi phục bộ dữ liệu mẫu"
        message="Bạn muốn khôi phục các bộ câu hỏi mẫu theo cách nào? Chọn 'Bổ sung bộ mẫu' để giữ nguyên câu hỏi bạn đã tự tạo, hoặc 'Đặt lại hoàn toàn' để đưa ứng dụng về trạng thái ban đầu."
        tone="primary"
        confirmLabel="Bổ sung bộ mẫu (an toàn)"
        onConfirm={() => store.restoreSampleData('merge')}
        secondaryAction={{
          label: 'Đặt lại hoàn toàn',
          onClick: () => store.restoreSampleData('reset'),
        }}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Xóa toàn bộ dữ liệu ứng dụng?"
        message="Thao tác này sẽ xóa toàn bộ môn học, chủ đề, câu hỏi và lịch sử thống kê lưu trong trình duyệt và không thể hoàn tác. Khuyến nghị xuất tệp JSON sao lưu trước khi xóa."
        confirmLabel="Xóa toàn bộ"
        onConfirm={() => store.clearAllData()}
      />
    </div>
  );
}
