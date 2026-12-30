import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  CloudUpload,
  Download,
  FileJson,
  FileText,
  Folder,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AUTO_SYNC_FILE_NAME,
  DRIVE_FOLDER_NAME,
  formatDriveDateTime,
  formatDriveFileSize,
  type DriveFileItem,
} from '../lib/googleDrive';

export type DriveSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface GoogleDriveSyncModalProps {
  user: User | null;
  token: string | null;
  isCheckingAuth: boolean;
  isSigningIn: boolean;
  authNotice: string | null;
  autoSyncEnabled: boolean;
  syncStatus: DriveSyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  files: DriveFileItem[];
  isLoadingFiles: boolean;
  hasRemoteAutoSync: boolean;
  isSavingDocx: boolean;
  activeDocLabel: string;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onToggleAutoSync: (enabled: boolean) => void;
  onSyncNow: () => Promise<void>;
  onSaveSnapshot: () => Promise<void>;
  onSaveActiveDocx: () => Promise<void>;
  onRefreshFiles: () => Promise<void>;
  onRestoreFile: (file: DriveFileItem) => Promise<void>;
  onDeleteFile: (file: DriveFileItem) => Promise<void>;
  onClose: () => void;
}

type PendingConfirm =
  | { type: 'overwrite-sync' }
  | { type: 'restore'; file: DriveFileItem }
  | { type: 'delete'; file: DriveFileItem };

function GoogleSignInButton({
  onClick,
  disabled,
  loading,
}: {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gsi-material-button inline-flex items-center justify-center gap-3 px-5 h-11 rounded-[4px] bg-white border border-[#747775] text-[#1F1F1F] text-[14px] font-medium tracking-[0.01em] hover:bg-[#F8FAFD] hover:shadow-sm active:bg-[#E8EAED] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
    >
      <span className="w-5 h-5 flex items-center justify-center shrink-0">
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#4285F4]" />
        ) : (
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            className="block w-5 h-5"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        )}
      </span>
      <span className="gsi-material-button-contents whitespace-nowrap">
        {loading ? 'Đang kết nối Google...' : 'Sign in with Google'}
      </span>
    </button>
  );
}

export function GoogleDriveSyncModal({
  user,
  token,
  isCheckingAuth,
  isSigningIn,
  authNotice,
  autoSyncEnabled,
  syncStatus,
  lastSyncedAt,
  syncError,
  files,
  isLoadingFiles,
  hasRemoteAutoSync,
  isSavingDocx,
  activeDocLabel,
  onSignIn,
  onSignOut,
  onToggleAutoSync,
  onSyncNow,
  onSaveSnapshot,
  onSaveActiveDocx,
  onRefreshFiles,
  onRestoreFile,
  onDeleteFile,
  onClose,
}: GoogleDriveSyncModalProps) {
  const [confirmAction, setConfirmAction] = useState<PendingConfirm | null>(null);
  const [isExecutingConfirm, setIsExecutingConfirm] = useState(false);

  const isConnected = Boolean(user && token);

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setIsExecutingConfirm(true);
    try {
      if (confirmAction.type === 'overwrite-sync') {
        await onSyncNow();
      } else if (confirmAction.type === 'restore') {
        await onRestoreFile(confirmAction.file);
      } else if (confirmAction.type === 'delete') {
        await onDeleteFile(confirmAction.file);
      }
      setConfirmAction(null);
    } finally {
      setIsExecutingConfirm(false);
    }
  };

  const handleSyncButtonClick = () => {
    if (hasRemoteAutoSync) {
      setConfirmAction({ type: 'overwrite-sync' });
    } else {
      void onSyncNow();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-lg border border-[#CBD5E1] shadow-2xl overflow-hidden relative"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F2744] text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cloud className="w-5 h-5 text-[#93C5FD] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight truncate">
                Đồng bộ lưu trữ Google Drive
              </h2>
              <p className="text-[11.5px] text-white/70 truncate">
                Thư mục riêng: {DRIVE_FOLDER_NAME}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-white/75 hover:text-white cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isCheckingAuth ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-[#475569]">
              <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
              <span className="text-[13px]">Đang kiểm tra trạng thái kết nối Google...</span>
            </div>
          ) : !isConnected ? (
            <div className="py-6 flex flex-col items-center text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center">
                <CloudOff className="w-7 h-7 text-[#2563EB]" />
              </div>

              <div className="max-w-md space-y-1.5">
                <h3 className="text-[16px] font-bold text-[#0F172A]">
                  Kết nối Google Drive để tự động sao lưu
                </h3>
                <p className="text-[13px] text-[#475569] leading-[1.55]">
                  Với sự cho phép của bạn, ứng dụng sẽ tạo thư mục riêng{' '}
                  <strong className="text-[#0F172A]">“{DRIVE_FOLDER_NAME}”</strong> trên Google
                  Drive để tự động đồng bộ thông tin hồ sơ, bộ mẫu văn bản đã chỉnh sửa và lưu file
                  Word xuất ra. Ứng dụng chỉ truy cập các tệp do chính nó tạo ra.
                </p>
              </div>

              {authNotice && (
                <div className="w-full max-w-md rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2.5 text-[12.5px] text-[#92400E] flex items-start gap-2 text-left">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                  <span>{authNotice}</span>
                </div>
              )}

              <div className="pt-1">
                <GoogleSignInButton
                  onClick={() => void onSignIn()}
                  disabled={isSigningIn}
                  loading={isSigningIn}
                />
              </div>

              <p className="text-[11.5px] text-[#64748B] max-w-sm">
                Bạn vẫn có thể tiếp tục soạn thảo bình thường khi chưa kết nối; dữ liệu tạm lưu
                trực tiếp trên trình duyệt này.
              </p>
            </div>
          ) : (
            <>
              {/* Account Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || user.email || 'Google'}
                      className="w-9 h-9 rounded-full object-cover border border-[#CBD5E1] shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#1E3A5F] text-white font-semibold text-[13px] flex items-center justify-center shrink-0">
                      {(user?.displayName || user?.email || 'G').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#0F172A] truncate">
                      {user?.displayName || 'Tài khoản Google'}
                    </div>
                    <div className="text-[12px] text-[#64748B] truncate">{user?.email}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#475569] bg-white border border-[#CBD5E1] rounded hover:bg-[#F1F5F9] cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Đăng xuất
                </button>
              </div>

              {/* Auto-Sync Toggle & Status */}
              <div className="rounded-lg border border-[#CBD5E1] bg-white p-4 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#0F172A]">
                      Tự động đồng bộ khi thay đổi
                    </div>
                    <p className="text-[12px] text-[#64748B] leading-[1.45]">
                      Khi bật, mỗi thay đổi về thông tin hồ sơ hoặc mẫu văn bản sẽ tự động cập nhật
                      tệp <span className="font-medium text-[#334155]">{AUTO_SYNC_FILE_NAME}</span>{' '}
                      trong thư mục “{DRIVE_FOLDER_NAME}” sau khoảng 2,5 giây.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoSyncEnabled}
                    onClick={() => onToggleAutoSync(!autoSyncEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                      autoSyncEnabled ? 'bg-[#16A34A]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        autoSyncEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Real sync status row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#F1F5F9] text-[12px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {syncStatus === 'syncing' && (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB] shrink-0" />
                        <span className="text-[#1D4ED8] font-medium">
                          Đang đồng bộ lên Google Drive...
                        </span>
                      </>
                    )}
                    {syncStatus === 'synced' && (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span className="text-[#15803D] font-medium">
                          Đã đồng bộ
                          {lastSyncedAt ? ` lúc ${formatDriveDateTime(lastSyncedAt)}` : ''}
                        </span>
                      </>
                    )}
                    {syncStatus === 'error' && (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                        <span className="text-[#B91C1C]">
                          {syncError || 'Đồng bộ không thành công.'}
                        </span>
                      </>
                    )}
                    {syncStatus === 'idle' && (
                      <>
                        <Folder className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                        <span className="text-[#475569]">
                          {hasRemoteAutoSync
                            ? 'Tìm thấy bản đồng bộ sẵn có trên Google Drive.'
                            : 'Chưa có bản đồng bộ tự động nào trong phiên này.'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={syncStatus === 'syncing'}
                    onClick={handleSyncButtonClick}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold text-white bg-[#2563EB] rounded hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    Đồng bộ ngay
                  </button>

                  <button
                    type="button"
                    disabled={syncStatus === 'syncing'}
                    onClick={() => void onSaveSnapshot()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#0F172A] bg-[#F1F5F9] border border-[#CBD5E1] rounded hover:bg-[#E2E8F0] disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Lưu bản sao mới
                  </button>

                  <button
                    type="button"
                    disabled={isSavingDocx || syncStatus === 'syncing'}
                    onClick={() => void onSaveActiveDocx()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded hover:bg-[#D1FAE5] disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingDocx ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    Lưu Word “{activeDocLabel}” lên Drive
                  </button>
                </div>
              </div>

              {/* Files in Google Drive folder */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-bold text-[#0F172A] flex items-center gap-1.5">
                    <Folder className="w-4 h-4 text-[#D97706]" />
                    Tệp đã lưu trong “{DRIVE_FOLDER_NAME}”
                  </h3>
                  <button
                    type="button"
                    onClick={() => void onRefreshFiles()}
                    disabled={isLoadingFiles}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#475569] border border-[#CBD5E1] rounded hover:bg-[#F8FAFC] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                    Làm mới
                  </button>
                </div>

                {isLoadingFiles ? (
                  <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#F1F5F9]">
                    {[1, 2, 3].map((idx) => (
                      <div key={idx} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="space-y-1.5 flex-1">
                          <div className="h-3.5 w-2/5 bg-[#E2E8F0] rounded animate-pulse" />
                          <div className="h-3 w-1/4 bg-[#F1F5F9] rounded animate-pulse" />
                        </div>
                        <div className="h-7 w-20 bg-[#F1F5F9] rounded animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : files.length === 0 ? (
                  <div className="border border-dashed border-[#CBD5E1] rounded-lg px-4 py-8 text-center space-y-1 bg-[#F8FAFC]">
                    <p className="text-[13px] font-medium text-[#334155]">
                      Chưa có tệp sao lưu nào trên Google Drive
                    </p>
                    <p className="text-[12px] text-[#64748B]">
                      Bấm “Đồng bộ ngay” hoặc “Lưu bản sao mới” để tải hồ sơ hiện tại lên thư mục “
                      {DRIVE_FOLDER_NAME}”.
                    </p>
                  </div>
                ) : (
                  <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#F1F5F9] overflow-hidden">
                    {files.map((file) => {
                      const isJson =
                        file.mimeType === 'application/json' ||
                        file.name.toLowerCase().endsWith('.json');
                      const isAuto = file.name === AUTO_SYNC_FILE_NAME;
                      return (
                        <div
                          key={file.id}
                          className="px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 hover:bg-[#F8FAFC]"
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            {isJson ? (
                              <FileJson className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                            ) : (
                              <FileText className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[12.5px] font-medium text-[#0F172A] truncate">
                                  {file.name}
                                </span>
                                {isAuto && (
                                  <span className="text-[10.5px] font-medium text-[#15803D]">
                                    (Tự động)
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#64748B] flex items-center gap-2 flex-wrap">
                                {file.modifiedTime && (
                                  <span>{formatDriveDateTime(file.modifiedTime)}</span>
                                )}
                                {file.size && <span>{formatDriveFileSize(file.size)}</span>}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isJson && (
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: 'restore', file })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-medium text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded hover:bg-[#DBEAFE] cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                Khôi phục
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'delete', file })}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded hover:bg-[#FEE2E2] cursor-pointer"
                              title="Xóa tệp khỏi Google Drive"
                            >
                              <Trash2 className="w-3 h-3" />
                              Xóa
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11.5px] text-[#64748B]">
            Mã truy cập chỉ giữ trong bộ nhớ tạm và tự xóa khi đăng xuất.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-[12.5px] font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded hover:bg-[#F1F5F9] cursor-pointer"
          >
            Đóng
          </button>
        </div>

        {/* Explicit Confirmation Overlay for Overwrite / Restore / Delete */}
        {confirmAction && (
          <div
            className="absolute inset-0 z-10 bg-black/50 flex items-center justify-center p-4"
            onClick={() => !isExecutingConfirm && setConfirmAction(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-lg border border-[#CBD5E1] shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    confirmAction.type === 'delete'
                      ? 'bg-[#FEF2F2] text-[#DC2626]'
                      : 'bg-[#FFFBEB] text-[#D97706]'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-[14.5px] font-bold text-[#0F172A]">
                    {confirmAction.type === 'overwrite-sync' &&
                      `Ghi đè bản đồng bộ “${AUTO_SYNC_FILE_NAME}”?`}
                    {confirmAction.type === 'restore' &&
                      `Khôi phục từ “${confirmAction.file.name}”?`}
                    {confirmAction.type === 'delete' &&
                      `Xóa tệp “${confirmAction.file.name}”?`}
                  </h4>
                  <p className="text-[12.5px] text-[#475569] leading-[1.5]">
                    {confirmAction.type === 'overwrite-sync' &&
                      'Dữ liệu hồ sơ và bộ mẫu hiện tại trên trình duyệt sẽ thay thế nội dung tệp đồng bộ đang có trên Google Drive.'}
                    {confirmAction.type === 'restore' &&
                      'Thông tin hồ sơ và bộ mẫu hiện đang mở trên trình duyệt sẽ được thay thế bằng dữ liệu từ bản sao Google Drive này.'}
                    {confirmAction.type === 'delete' &&
                      'Tệp này sẽ bị xóa vĩnh viễn khỏi thư mục trên Google Drive. Thao tác này không thể hoàn tác.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isExecutingConfirm}
                  onClick={() => setConfirmAction(null)}
                  className="px-3.5 py-1.5 text-[12.5px] font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded hover:bg-[#F1F5F9] disabled:opacity-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={isExecutingConfirm}
                  onClick={() => void handleConfirm()}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-semibold text-white rounded disabled:opacity-50 cursor-pointer ${
                    confirmAction.type === 'delete'
                      ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                  }`}
                >
                  {isExecutingConfirm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {confirmAction.type === 'overwrite-sync' && 'Xác nhận ghi đè'}
                  {confirmAction.type === 'restore' && 'Xác nhận khôi phục'}
                  {confirmAction.type === 'delete' && 'Xác nhận xóa'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
