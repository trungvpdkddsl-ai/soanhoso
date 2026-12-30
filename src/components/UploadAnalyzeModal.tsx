import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DocumentAnalysisResult, ProcedureId, UploadedSourceDoc } from '../types/procedure';
import { PROCEDURES } from '../data/procedureTemplates';

interface UploadAnalyzeModalProps {
  onApplyExtracted: (procedureId: ProcedureId, fields: Record<string, string>) => void;
  onClose: () => void;
}

export const UploadAnalyzeModal: React.FC<UploadAnalyzeModalProps> = ({
  onApplyExtracted,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sources, setSources] = useState<UploadedSourceDoc[]>([]);
  const [userContext, setUserContext] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<DocumentAnalysisResult | null>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setIsUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      const res = await fetch('/api/documents/parse', { method: 'POST', body: formData });
      const data = (await res.json()) as { files?: UploadedSourceDoc[]; error?: string };
      if (!res.ok || !data.files) {
        throw new Error(data.error || 'Không thể đọc tệp tải lên.');
      }
      setSources((prev) => [...prev, ...data.files!]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi đọc tệp.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/documents/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sources, userContext }),
      });
      const data = (await res.json()) as { analysis?: DocumentAnalysisResult; error?: string };
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Không thể phân tích tài liệu.');
      }
      setAnalysis(data.analysis);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi phân tích AI.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const detectedProcMeta = analysis?.detectedProcedureId
    ? PROCEDURES.find((p) => p.id === analysis.detectedProcedureId)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white rounded-lg border border-[#CBD5E1] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F2744] text-white">
          <div>
            <h2 className="text-[15px] font-semibold">Tải file .doc / .docx / PDF để AI bóc tách hồ sơ</h2>
            <p className="text-[11.5px] text-white/75">
              Tự động nhận diện Chuyển nhượng, Thừa kế hoặc Tặng cho và điền thẳng vào biểu mẫu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-white/75 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] text-[#991B1B]">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Upload box */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            className="flex flex-col items-center justify-center border border-dashed border-[#94A3B8] hover:border-[#2563EB] bg-[#F8FAFC] hover:bg-[#EFF6FF]/40 rounded-lg py-7 px-4 text-center cursor-pointer transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".doc,.docx,.pdf,.txt,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  handleFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            {isUploading ? (
              <Loader2 className="w-6 h-6 text-[#1D4ED8] animate-spin mb-2" />
            ) : (
              <Upload className="w-6 h-6 text-[#1D4ED8] mb-2" />
            )}
            <p className="text-[13.5px] font-medium text-[#0F172A]">
              {isUploading ? 'Đang đọc tệp...' : 'Chọn hoặc kéo thả file .doc, .docx, PDF, ảnh sổ đỏ / CCCD'}
            </p>
            <p className="text-[12px] text-[#64748B] mt-1">
              Hỗ trợ tải nhiều tệp cùng lúc · Tối đa 20 MB/tệp · Ảnh CCCD và sổ đỏ không được lưu trữ trên máy chủ
            </p>
          </div>

          {sources.length > 0 && (
            <ul className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
              {sources.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-3.5 py-2 text-[12.5px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <span className="font-medium text-[#0F172A] truncate">{s.fileName}</span>
                    <span className="text-[#64748B] shrink-0 tabular-nums">
                      ({s.extractedText ? `${s.extractedText.length.toLocaleString('vi-VN')} ký tự` : s.fileType.toUpperCase()})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSources((prev) => prev.filter((item) => item.id !== s.id))}
                    className="p-1 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[#334155]">
              Ghi chú hoặc vấn đề cần lưu ý (tùy chọn)
            </span>
            <textarea
              rows={2}
              value={userContext}
              onChange={(e) => setUserContext(e.target.value)}
              placeholder="VD: Hồ sơ này là bố tặng cho con trai ruột, kiểm tra xem có thiếu giấy tờ miễn thuế không..."
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-[12.5px] focus:outline-none focus:border-[#2563EB]"
            />
          </label>

          <button
            type="button"
            disabled={isAnalyzing || isUploading || (sources.length === 0 && !userContext.trim())}
            onClick={handleAnalyze}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13.5px] font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-45 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang đọc hiểu và bóc tách thông tin...
              </>
            ) : (
              'Phân tích tài liệu & Bóc tách vào biểu mẫu'
            )}
          </button>

          {/* Analysis output */}
          {analysis && (
            <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11.5px] font-semibold uppercase text-[#1D4ED8]">
                    Nhận diện: {detectedProcMeta?.shortTitle || analysis.detectedProcedure}
                  </div>
                  <p className="text-[13px] text-[#0F172A] leading-[1.5] mt-0.5">
                    {analysis.summary}
                  </p>
                </div>
              </div>

              {analysis.issues.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
                  <div className="text-[12px] font-semibold text-[#92400E]">
                    Vướng mắc / Điểm cần lưu ý:
                  </div>
                  {analysis.issues.map((iss, idx) => (
                    <div key={idx} className="text-[12.5px] text-[#334155]">
                      - <strong className="text-[#0F172A]">{iss.title}:</strong> {iss.detail}{' '}
                      <span className="italic text-[#1D4ED8]">({iss.suggestion})</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onApplyExtracted(
                      analysis.detectedProcedureId ?? 'chuyen-nhuong',
                      analysis.extractedFields || {}
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                >
                  Điền thẳng vào bộ hồ sơ {detectedProcMeta?.shortTitle || ''}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
