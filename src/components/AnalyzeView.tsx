import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  ClipboardPaste,
  Eye,
  FileText,
  Info,
  Loader2,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DocumentAnalysis, UploadedSourceDoc } from '../types/land';
import { LAND_TEMPLATES } from '../data/templates';

interface AnalyzeViewProps {
  sources: UploadedSourceDoc[];
  analysis: DocumentAnalysis | null;
  userContext: string;
  isUploading: boolean;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onUserContextChange: (val: string) => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onAddPastedSource: (title: string, text: string) => void;
  onRemoveSource: (id: string) => void;
  onRunAnalysis: () => void;
  onToggleChecklistItem: (itemId: string) => void;
  onProceedToDraft: () => void;
  onClearError: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatFileTypeLabel(type: UploadedSourceDoc['fileType']): string {
  switch (type) {
    case 'doc':
      return 'Word .doc';
    case 'docx':
      return 'Word .docx';
    case 'pdf':
      return 'PDF';
    case 'image':
      return 'Hình ảnh';
    case 'pasted':
      return 'Văn bản dán';
    default:
      return 'Văn bản';
  }
}

export const AnalyzeView: React.FC<AnalyzeViewProps> = ({
  sources,
  analysis,
  userContext,
  isUploading,
  isAnalyzing,
  errorMessage,
  onUserContextChange,
  onUploadFiles,
  onAddPastedSource,
  onRemoveSource,
  onRunAnalysis,
  onToggleChecklistItem,
  onProceedToDraft,
  onClearError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [previewDoc, setPreviewDoc] = useState<UploadedSourceDoc | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  const handlePasteSubmit = () => {
    if (!pasteText.trim()) return;
    onAddPastedSource(pasteTitle.trim() || 'Văn bản dán trực tiếp', pasteText.trim());
    setPasteTitle('');
    setPasteText('');
    setShowPasteBox(false);
  };

  const recommendedTemplate = analysis
    ? LAND_TEMPLATES.find((t) => t.kind === analysis.recommendedKind)
    : undefined;

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-7 space-y-6">
      {/* Intro heading */}
      <div className="flex flex-col gap-1 border-b border-[#E2E5E9] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-[#16202A]">
            Tải tài liệu & phân tích vấn đề đất đai
          </h1>
          <p className="mt-1 text-[14px] text-[#4A5866] max-w-2xl">
            Tải lên file Word (<span className="font-mono text-[13px]">.doc</span>,{' '}
            <span className="font-mono text-[13px]">.docx</span>), PDF hoặc ảnh Giấy chứng nhận. Hệ
            thống sẽ đọc hiểu nội dung, chỉ ra điểm thiếu sót và bóc tách sẵn dữ liệu sang bước soạn
            thảo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPasteBox((v) => !v)}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 text-[13px] font-medium text-[#16202A] bg-white border border-[#D4D9DF] rounded-md hover:bg-[#F6F7F8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ClipboardPaste className="w-4 h-4 text-[#4A5866]" />
          {showPasteBox ? 'Đóng khung dán' : 'Dán nội dung văn bản'}
        </button>
      </div>

      {/* Error banner */}
      {errorMessage && (
        <div className="flex items-start justify-between gap-4 rounded-md border border-[#D9B6B6] bg-[#FDF5F5] px-4 py-3 text-[13px] text-[#8B2626]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-[#8B2626]/70 hover:text-[#8B2626] cursor-pointer"
            aria-label="Đóng thông báo lỗi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload + context two-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-stretch">
        <div className="flex flex-col gap-4">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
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
            className={`flex flex-col items-center justify-center rounded-md border border-dashed px-6 py-10 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#1B4D3E] bg-[#EEF4F2]'
                : 'border-[#B9C2CC] bg-white hover:border-[#1B4D3E] hover:bg-[#FAFBFB]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".doc,.docx,.pdf,.txt,.rtf,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onUploadFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />

            {isUploading ? (
              <Loader2 className="w-7 h-7 text-[#1B4D3E] animate-spin mb-3" />
            ) : (
              <Upload className="w-7 h-7 text-[#1B4D3E] mb-3" strokeWidth={1.75} />
            )}

            <p className="text-[15px] font-medium text-[#16202A]">
              {isUploading
                ? 'Đang đọc nội dung tệp tải lên...'
                : 'Kéo thả file .doc, .docx, PDF hoặc nhấn để chọn tệp'}
            </p>
            <p className="mt-1.5 text-[12.5px] text-[#5B6876]">
              Hỗ trợ tải nhiều tệp cùng lúc · Tối đa 20 MB/tệp · Tự động đọc bảng biểu & bản scan
            </p>
          </div>

          {/* Paste text panel */}
          {showPasteBox && (
            <div className="rounded-md border border-[#E2E5E9] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[13.5px] font-semibold text-[#16202A]">
                  Dán nội dung từ đơn từ / công văn
                </h2>
              </div>
              <input
                type="text"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="Tiêu đề gợi nhớ (ví dụ: Đơn xin cấp đổi GCN ông Nguyễn Văn A)"
                className="w-full rounded-md border border-[#D4D9DF] px-3 py-2 text-[13.5px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
              />
              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Dán toàn bộ nội dung văn bản vào đây..."
                className="w-full rounded-md border border-[#D4D9DF] px-3 py-2 text-[13.5px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E] resize-y"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasteBox(false)}
                  className="px-3 py-1.5 text-[13px] text-[#4A5866] hover:text-[#16202A] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handlePasteSubmit}
                  disabled={!pasteText.trim()}
                  className="px-4 py-1.5 text-[13px] font-medium text-white bg-[#1B4D3E] rounded-md hover:bg-[#143A2F] disabled:opacity-40 cursor-pointer"
                >
                  Thêm vào hồ sơ
                </button>
              </div>
            </div>
          )}

          {/* Uploaded files list */}
          {sources.length > 0 && (
            <div className="rounded-md border border-[#E2E5E9] bg-white overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#E2E5E9] px-4 py-2.5 bg-[#FAFBFB]">
                <span className="text-[12.5px] font-semibold text-[#16202A]">
                  Tài liệu đã nạp ({sources.length})
                </span>
                <span className="text-[12px] text-[#5B6876] tabular-nums">
                  Tổng{' '}
                  {formatFileSize(sources.reduce((sum, item) => sum + (item.fileSize || 0), 0))}
                </span>
              </div>
              <ul className="divide-y divide-[#EEF0F2]">
                {sources.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFBFB] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-[#1B4D3E] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-[#16202A] truncate">
                          {doc.fileName}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-[#5B6876] tabular-nums">
                          <span>{formatFileTypeLabel(doc.fileType)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatFileSize(doc.fileSize)}</span>
                          {doc.extractedText ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {doc.extractedText.length.toLocaleString('vi-VN')} ký tự
                              </span>
                            </>
                          ) : null}
                          {doc.note ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#4A5866]">{doc.note}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {doc.extractedText && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1.5 text-[#5B6876] hover:text-[#1B4D3E] rounded cursor-pointer"
                          title="Xem văn bản đã đọc"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveSource(doc.id)}
                        className="p-1.5 text-[#5B6876] hover:text-[#B42318] rounded cursor-pointer"
                        title="Xóa tài liệu"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right column: problem description + analyze trigger */}
        <div className="flex flex-col justify-between rounded-md border border-[#E2E5E9] bg-white p-5">
          <div className="space-y-3">
            <label
              htmlFor="user-context-input"
              className="block text-[14px] font-semibold text-[#16202A]"
            >
              Mô tả thêm vướng mắc hoặc yêu cầu xử lý
            </label>
            <p className="text-[12.5px] text-[#5B6876] leading-[1.5]">
              Ghi chú ngắn điều bạn đang gặp khó (không bắt buộc nếu đã tải file .doc). Ví dụ: cần
              soạn công văn trả lời, kiểm tra thiếu giấy tờ gì, hay bóc tách để lập Mẫu 11/ĐK.
            </p>
            <textarea
              id="user-context-input"
              rows={6}
              value={userContext}
              onChange={(e) => onUserContextChange(e.target.value)}
              placeholder="Ví dụ: Hồ sơ nhận thừa kế đất ở nhưng diện tích đo đạc thực tế tăng 12 m² so với sổ đỏ cũ. Hãy đọc file đính kèm và gợi ý văn bản cần soạn..."
              className="w-full rounded-md border border-[#D4D9DF] px-3.5 py-2.5 text-[13.5px] leading-[1.5] text-[#16202A] focus:outline-none focus:border-[#1B4D3E] resize-y"
            />
          </div>

          <div className="mt-5 pt-4 border-t border-[#EEF0F2] space-y-2.5">
            <button
              type="button"
              onClick={onRunAnalysis}
              disabled={isAnalyzing || isUploading || (sources.length === 0 && !userContext.trim())}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[14px] font-medium text-white bg-[#1B4D3E] rounded-md hover:bg-[#143A2F] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang đọc hiểu và phân tích hồ sơ...
                </>
              ) : (
                <>
                  Phân tích vấn đề & bóc tách hồ sơ
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            <p className="text-[11.5px] text-center text-[#687584]">
              Đối chiếu tham khảo theo Luật Đất đai 2024, Nghị định 101/2024 & Nghị định 30/2020.
            </p>
          </div>
        </div>
      </div>

      {/* Analysis Result Section */}
      {analysis && (
        <section className="rounded-md border border-[#E2E5E9] bg-white divide-y divide-[#E2E5E9]">
          {/* Summary Header */}
          <div className="p-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-[#5B6876]">
                <span className="font-medium text-[#1B4D3E]">Kết quả phân tích</span>
                <span aria-hidden="true">·</span>
                <span>{analysis.detectedProcedure}</span>
                {recommendedTemplate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Đề xuất soạn: {recommendedTemplate.code}</span>
                  </>
                )}
              </div>
              <h2 className="text-[18px] font-semibold text-[#16202A]">
                {analysis.detectedProcedure}
              </h2>
              <p className="text-[14px] leading-[1.6] text-[#2F3B47]">{analysis.summary}</p>
              {analysis.urgencyNote && (
                <p className="text-[13px] text-[#8C5A2B] flex items-start gap-2 pt-1">
                  <Info className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{analysis.urgencyNote}</span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onProceedToDraft}
              className="inline-flex items-center gap-2 self-start px-5 py-2.5 text-[13.5px] font-medium text-white bg-[#1B4D3E] rounded-md hover:bg-[#143A2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Chuyển sang soạn thảo văn bản
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Extracted Key Facts Grid */}
          <div className="p-6 bg-[#FAFBFB]">
            <h3 className="text-[13px] font-semibold text-[#16202A] mb-3.5">
              Thông tin bóc tách từ tài liệu
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3.5 text-[13px]">
              {[
                { label: 'Chủ sử dụng đất', value: analysis.extractedFields.ownerName },
                { label: 'Số CCCD / CMND', value: analysis.extractedFields.ownerIdNumber, mono: true },
                {
                  label: 'Thửa / Tờ bản đồ',
                  value: [
                    analysis.extractedFields.parcelNumber
                      ? `Thửa ${analysis.extractedFields.parcelNumber}`
                      : '',
                    analysis.extractedFields.mapSheetNumber
                      ? `Tờ ${analysis.extractedFields.mapSheetNumber}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · '),
                  mono: true,
                },
                {
                  label: 'Diện tích',
                  value: analysis.extractedFields.areaSqm
                    ? `${analysis.extractedFields.areaSqm} m²`
                    : '',
                  mono: true,
                },
                { label: 'Mục đích sử dụng', value: analysis.extractedFields.landUsePurpose },
                { label: 'Số phát hành GCN', value: analysis.extractedFields.certSerial, mono: true },
                {
                  label: 'Số vào sổ cấp GCN',
                  value: analysis.extractedFields.certBookNumber,
                  mono: true,
                },
                { label: 'Địa chỉ thửa đất', value: analysis.extractedFields.parcelAddress },
              ].map((row) => (
                <div key={row.label} className="border-b border-[#E8ECEF] pb-2">
                  <dt className="text-[11.5px] text-[#687584]">{row.label}</dt>
                  <dd
                    className={`mt-0.5 font-medium text-[#16202A] truncate ${
                      row.mono ? 'font-mono text-[12.5px] tabular-nums' : ''
                    }`}
                    title={row.value || 'Chưa tìm thấy trong tài liệu'}
                  >
                    {row.value || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Issues + Checklist split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E5E9]">
            {/* Issues */}
            <div className="p-6 space-y-4">
              <h3 className="text-[14px] font-semibold text-[#16202A]">
                Vướng mắc & điểm cần lưu ý ({analysis.issues.length})
              </h3>
              {analysis.issues.length === 0 ? (
                <p className="text-[13px] text-[#5B6876]">
                  Chưa phát hiện mâu thuẫn hay thiếu sót lớn trong nội dung đã cung cấp.
                </p>
              ) : (
                <div className="space-y-4">
                  {analysis.issues.map((issue, idx) => {
                    const labelText =
                      issue.severity === 'high'
                        ? 'Cần xử lý ngay'
                        : issue.severity === 'medium'
                          ? 'Cần đối chiếu'
                          : 'Lưu ý';
                    const colorClass =
                      issue.severity === 'high'
                        ? 'text-[#9F2420]'
                        : issue.severity === 'medium'
                          ? 'text-[#8C5A2B]'
                          : 'text-[#1B4D3E]';
                    return (
                      <div key={idx} className="border-b border-[#EEF0F2] pb-3.5 last:border-none last:pb-0">
                        <div className="flex items-center gap-2 text-[12px] font-medium mb-1">
                          <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />
                          <span className={colorClass}>{labelText}</span>
                          <span aria-hidden="true" className="text-[#CBD2D9]">
                            ·
                          </span>
                          <span className="text-[#16202A] font-semibold text-[13.5px]">
                            {issue.title}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#4A5866] leading-[1.55]">{issue.detail}</p>
                        <p className="mt-1.5 text-[12.5px] text-[#16202A]">
                          <span className="font-medium">Hướng xử lý:</span> {issue.suggestion}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Checklist */}
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#16202A]">
                  Thành phần hồ sơ cần kiểm tra
                </h3>
                <span className="text-[12px] text-[#5B6876] tabular-nums">
                  {analysis.checklist.filter((c) => c.checked).length}/{analysis.checklist.length}{' '}
                  đã sẵn sàng
                </span>
              </div>
              <ul className="divide-y divide-[#EEF0F2]">
                {analysis.checklist.map((item) => {
                  const statusLabel =
                    item.status === 'present'
                      ? 'Đã có trong file'
                      : item.status === 'missing'
                        ? 'Còn thiếu'
                        : 'Cần xác minh';
                  const statusColor =
                    item.status === 'present'
                      ? 'text-[#1B4D3E]'
                      : item.status === 'missing'
                        ? 'text-[#9F2420]'
                        : 'text-[#8C5A2B]';
                  return (
                    <li key={item.id} className="py-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleChecklistItem(item.id)}
                        className="w-full flex items-start gap-2.5 text-left cursor-pointer group"
                      >
                        {item.checked ? (
                          <CheckSquare className="w-4 h-4 mt-0.5 text-[#1B4D3E] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 mt-0.5 text-[#9AA5B1] group-hover:text-[#1B4D3E] shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[13.5px] leading-[1.4] ${
                              item.checked ? 'text-[#5B6876] line-through' : 'text-[#16202A]'
                            }`}
                          >
                            {item.label}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px]">
                            <span className={statusColor}>{statusLabel}</span>
                            {item.note && (
                              <>
                                <span aria-hidden="true" className="text-[#CBD2D9]">
                                  ·
                                </span>
                                <span className="text-[#5B6876]">{item.note}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Legal bases + guidance */}
          <div className="p-6 bg-[#FAFBFB] grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h3 className="text-[13px] font-semibold text-[#16202A] mb-2">
                Căn cứ pháp lý áp dụng
              </h3>
              <ul className="space-y-1.5 text-[13px] text-[#3E4C59]">
                {analysis.legalBases.map((basis, idx) => (
                  <li key={idx} className="leading-[1.5]">
                    - {basis}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-[13px] font-semibold text-[#16202A] mb-2">
                Định hướng nội dung soạn thảo
              </h3>
              <p className="text-[13px] text-[#3E4C59] leading-[1.6]">
                {analysis.draftingGuidance}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Raw text preview modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[82vh] flex flex-col rounded-md bg-white border border-[#E2E5E9] shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E5E9]">
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold text-[#16202A] truncate">
                  {previewDoc.fileName}
                </h3>
                <p className="text-[12px] text-[#5B6876] tabular-nums">
                  {formatFileTypeLabel(previewDoc.fileType)} ·{' '}
                  {previewDoc.extractedText.length.toLocaleString('vi-VN')} ký tự đã bóc tách
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 text-[#5B6876] hover:text-[#16202A] rounded cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-5 text-[13px] leading-[1.65] text-[#24303C] whitespace-pre-wrap font-sans bg-[#FAFBFB]">
              {previewDoc.extractedText}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
