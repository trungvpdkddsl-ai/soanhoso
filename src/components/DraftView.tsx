import React, { useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  PenLine,
  RefreshCw,
  Wand2,
  X,
  FileCheck2,
  Eye,
} from 'lucide-react';
import type { DocumentKind, DossierFields, DossierStatus } from '../types/land';
import { LAND_TEMPLATES } from '../data/templates';
import { DocumentPreview } from './DocumentPreview';

interface DraftViewProps {
  dossierTitle: string;
  kind: DocumentKind;
  status: DossierStatus;
  fields: DossierFields;
  bodyContent: string;
  aiNotes: string;
  sourceCount: number;
  isDrafting: boolean;
  errorMessage: string | null;
  onTitleChange: (val: string) => void;
  onStatusChange: (status: DossierStatus) => void;
  onSelectKind: (kind: DocumentKind) => void;
  onFieldChange: <K extends keyof DossierFields>(key: K, value: DossierFields[K]) => void;
  onBodyChange: (val: string) => void;
  onAiNotesChange: (val: string) => void;
  onApplyLocalTemplate: () => void;
  onGenerateWithAI: (customInstruction?: string) => void;
  onClearError: () => void;
}

type FormSection = 'header' | 'owner' | 'parcel' | 'ai';

interface TextInputRowProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  mono?: boolean;
}

const TextInputRow: React.FC<TextInputRowProps> = ({
  label,
  value,
  onChange,
  placeholder,
  mono,
}) => (
  <label className="block space-y-1">
    <span className="text-[12px] font-medium text-[#4A5866]">{label}</span>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full rounded-md border border-[#D4D9DF] bg-white px-3 py-1.5 text-[13.5px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E] ${
        mono ? 'font-mono text-[12.5px] tabular-nums' : ''
      }`}
    />
  </label>
);

export const DraftView: React.FC<DraftViewProps> = ({
  dossierTitle,
  kind,
  status,
  fields,
  bodyContent,
  aiNotes,
  sourceCount,
  isDrafting,
  errorMessage,
  onTitleChange,
  onStatusChange,
  onSelectKind,
  onFieldChange,
  onBodyChange,
  onAiNotesChange,
  onApplyLocalTemplate,
  onGenerateWithAI,
  onClearError,
}) => {
  const [activeTab, setActiveTab] = useState<FormSection>('owner');
  const [rightMode, setRightMode] = useState<'preview' | 'edit'>('preview');
  const [fontChoice, setFontChoice] = useState<'times' | 'source'>('times');

  const tabs: Array<{ id: FormSection; label: string }> = [
    { id: 'header', label: 'Thể thức' },
    { id: 'owner', label: 'Chủ đất' },
    { id: 'parcel', label: 'Thửa đất & GCN' },
    { id: 'ai', label: 'Trợ lý AI' },
  ];

  return (
    <div className="flex flex-col xl:flex-row h-[calc(100vh-57px)] min-h-[680px]">
      {/* Left Editor Pane */}
      <aside className="no-print w-full xl:w-[440px] 2xl:w-[470px] shrink-0 flex flex-col border-b xl:border-b-0 xl:border-r border-[#E2E5E9] bg-white">
        {/* Dossier Title & Template selector */}
        <div className="p-4 border-b border-[#E2E5E9] space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={dossierTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Tên hồ sơ lưu trữ..."
              className="flex-1 min-w-0 rounded-md border border-[#E2E5E9] px-2.5 py-1.5 text-[13.5px] font-semibold text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
            />
            <select
              value={status}
              onChange={(e) => onStatusChange(e.target.value as DossierStatus)}
              aria-label="Trạng thái hồ sơ"
              className="rounded-md border border-[#D4D9DF] bg-[#FAFBFB] px-2.5 py-1.5 text-[12px] font-medium text-[#16202A] focus:outline-none focus:border-[#1B4D3E] shrink-0"
            >
              <option value="draft">Bản nháp</option>
              <option value="reviewing">Đang rà soát</option>
              <option value="completed">Hoàn tất</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11.5px] font-medium text-[#5B6876]" htmlFor="template-kind">
              Loại mẫu văn bản
            </label>
            <select
              id="template-kind"
              value={kind}
              onChange={(e) => onSelectKind(e.target.value as DocumentKind)}
              className="w-full rounded-md border border-[#D4D9DF] bg-white px-2.5 py-1.5 text-[13px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
            >
              {LAND_TEMPLATES.map((tpl) => (
                <option key={tpl.kind} value={tpl.kind}>
                  {tpl.code} — {tpl.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Form section tabs */}
        <div className="flex border-b border-[#E2E5E9] bg-[#FAFBFB] px-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#1B4D3E] text-[#1B4D3E]'
                  : 'border-transparent text-[#5B6876] hover:text-[#16202A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable form fields */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {errorMessage && (
            <div className="flex items-start justify-between gap-2 rounded-md border border-[#D9B6B6] bg-[#FDF5F5] px-3 py-2 text-[12.5px] text-[#8B2626]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button type="button" onClick={onClearError} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'header' && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-[13px] text-[#16202A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={fields.showNationalHeader}
                  onChange={(e) => onFieldChange('showNationalHeader', e.target.checked)}
                  className="accent-[#1B4D3E] w-4 h-4"
                />
                Hiển thị Quốc hiệu & Tiêu ngữ (Nghị định 30/2020)
              </label>

              <TextInputRow
                label="Cơ quan chủ quản (để trống nếu là đơn cá nhân)"
                value={fields.parentAgency}
                onChange={(v) => onFieldChange('parentAgency', v)}
                placeholder="VD: VĂN PHÒNG ĐĂNG KÝ ĐẤT ĐAI"
              />
              <TextInputRow
                label="Cơ quan ban hành"
                value={fields.issuingAgency}
                onChange={(v) => onFieldChange('issuingAgency', v)}
                placeholder="VD: CHI NHÁNH HUYỆN..."
              />
              <div className="grid grid-cols-2 gap-3">
                <TextInputRow
                  label="Số, ký hiệu"
                  value={fields.documentNumber}
                  onChange={(v) => onFieldChange('documentNumber', v)}
                  placeholder=".../VPĐK-ĐKCG"
                  mono
                />
                <TextInputRow
                  label="Địa danh"
                  value={fields.place}
                  onChange={(v) => onFieldChange('place', v)}
                  placeholder="VD: Hà Nội"
                />
              </div>
              <TextInputRow
                label="Ngày tháng năm ban hành"
                value={fields.documentDate}
                onChange={(v) => onFieldChange('documentDate', v)}
                placeholder="ngày 25 tháng 12 năm 2026"
              />
              <TextInputRow
                label="Tiêu đề văn bản"
                value={fields.documentTitle}
                onChange={(v) => onFieldChange('documentTitle', v)}
              />
              <TextInputRow
                label="Trích yếu / Phụ đề"
                value={fields.documentSubtitle}
                onChange={(v) => onFieldChange('documentSubtitle', v)}
              />
              <TextInputRow
                label="Kính gửi"
                value={fields.recipient}
                onChange={(v) => onFieldChange('recipient', v)}
              />
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EEF0F2]">
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#4A5866]">Chức danh ký</span>
                  <textarea
                    rows={2}
                    value={fields.signerTitle}
                    onChange={(e) => onFieldChange('signerTitle', e.target.value)}
                    className="w-full rounded-md border border-[#D4D9DF] px-2.5 py-1.5 text-[12.5px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
                  />
                </label>
                <TextInputRow
                  label="Họ tên người ký"
                  value={fields.signerName}
                  onChange={(v) => onFieldChange('signerName', v)}
                  placeholder="Nguyễn Văn A"
                />
              </div>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#4A5866]">Nơi nhận</span>
                <textarea
                  rows={3}
                  value={fields.receivers}
                  onChange={(e) => onFieldChange('receivers', e.target.value)}
                  className="w-full rounded-md border border-[#D4D9DF] px-2.5 py-1.5 text-[12.5px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
                />
              </label>
            </div>
          )}

          {activeTab === 'owner' && (
            <div className="space-y-3">
              <TextInputRow
                label="Họ và tên người sử dụng đất / Tổ chức"
                value={fields.ownerName}
                onChange={(v) => onFieldChange('ownerName', v)}
                placeholder="VD: Nguyễn Văn An"
              />
              <div className="grid grid-cols-2 gap-3">
                <TextInputRow
                  label="Năm sinh"
                  value={fields.ownerBirthYear}
                  onChange={(v) => onFieldChange('ownerBirthYear', v)}
                  placeholder="1985"
                  mono
                />
                <TextInputRow
                  label="Số điện thoại"
                  value={fields.ownerPhone}
                  onChange={(v) => onFieldChange('ownerPhone', v)}
                  placeholder="09xx..."
                  mono
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <TextInputRow
                  label="Số CCCD / Định danh"
                  value={fields.ownerIdNumber}
                  onChange={(v) => onFieldChange('ownerIdNumber', v)}
                  placeholder="001085..."
                  mono
                />
                <TextInputRow
                  label="Ngày cấp"
                  value={fields.ownerIdDate}
                  onChange={(v) => onFieldChange('ownerIdDate', v)}
                  placeholder="dd/mm/yyyy"
                  mono
                />
              </div>
              <TextInputRow
                label="Nơi cấp CCCD"
                value={fields.ownerIdPlace}
                onChange={(v) => onFieldChange('ownerIdPlace', v)}
              />
              <TextInputRow
                label="Địa chỉ thường trú"
                value={fields.ownerAddress}
                onChange={(v) => onFieldChange('ownerAddress', v)}
                placeholder="Thôn/Tổ, Xã/Phường, Huyện/Quận, Tỉnh/TP"
              />
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#4A5866]">
                  Thông tin đồng sử dụng / Vợ chồng (nếu có)
                </span>
                <textarea
                  rows={2}
                  value={fields.coOwnerInfo}
                  onChange={(e) => onFieldChange('coOwnerInfo', e.target.value)}
                  placeholder="Họ tên, năm sinh, số CCCD..."
                  className="w-full rounded-md border border-[#D4D9DF] px-3 py-1.5 text-[13px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
                />
              </label>
            </div>
          )}

          {activeTab === 'parcel' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <TextInputRow
                  label="Thửa đất số"
                  value={fields.parcelNumber}
                  onChange={(v) => onFieldChange('parcelNumber', v)}
                  placeholder="VD: 125"
                  mono
                />
                <TextInputRow
                  label="Tờ bản đồ số"
                  value={fields.mapSheetNumber}
                  onChange={(v) => onFieldChange('mapSheetNumber', v)}
                  placeholder="VD: 14"
                  mono
                />
              </div>
              <TextInputRow
                label="Địa chỉ thửa đất"
                value={fields.parcelAddress}
                onChange={(v) => onFieldChange('parcelAddress', v)}
              />
              <div className="grid grid-cols-3 gap-2.5">
                <TextInputRow
                  label="Tổng DT (m²)"
                  value={fields.areaSqm}
                  onChange={(v) => onFieldChange('areaSqm', v)}
                  placeholder="150.0"
                  mono
                />
                <TextInputRow
                  label="Riêng (m²)"
                  value={fields.privateAreaSqm}
                  onChange={(v) => onFieldChange('privateAreaSqm', v)}
                  mono
                />
                <TextInputRow
                  label="Chung (m²)"
                  value={fields.sharedAreaSqm}
                  onChange={(v) => onFieldChange('sharedAreaSqm', v)}
                  mono
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <TextInputRow
                  label="Mục đích sử dụng"
                  value={fields.landUsePurpose}
                  onChange={(v) => onFieldChange('landUsePurpose', v)}
                />
                <TextInputRow
                  label="Thời hạn sử dụng"
                  value={fields.landUseDuration}
                  onChange={(v) => onFieldChange('landUseDuration', v)}
                />
              </div>
              <TextInputRow
                label="Nguồn gốc sử dụng đất"
                value={fields.landUseOrigin}
                onChange={(v) => onFieldChange('landUseOrigin', v)}
              />
              <div className="pt-2 border-t border-[#EEF0F2] grid grid-cols-2 gap-3">
                <TextInputRow
                  label="Số phát hành GCN"
                  value={fields.certSerial}
                  onChange={(v) => onFieldChange('certSerial', v)}
                  placeholder="VD: CX 123456"
                  mono
                />
                <TextInputRow
                  label="Số vào sổ cấp GCN"
                  value={fields.certBookNumber}
                  onChange={(v) => onFieldChange('certBookNumber', v)}
                  placeholder="VD: CS 04512"
                  mono
                />
                <TextInputRow
                  label="Ngày cấp GCN"
                  value={fields.certIssueDate}
                  onChange={(v) => onFieldChange('certIssueDate', v)}
                  placeholder="dd/mm/yyyy"
                  mono
                />
                <TextInputRow
                  label="Cơ quan cấp GCN"
                  value={fields.certIssuer}
                  onChange={(v) => onFieldChange('certIssuer', v)}
                />
              </div>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#4A5866]">
                  Nội dung biến động / Đề nghị giải quyết
                </span>
                <textarea
                  rows={3}
                  value={fields.changeContent}
                  onChange={(e) => onFieldChange('changeContent', e.target.value)}
                  className="w-full rounded-md border border-[#D4D9DF] px-3 py-1.5 text-[13px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#4A5866]">
                  Giấy tờ nộp kèm theo
                </span>
                <textarea
                  rows={3}
                  value={fields.attachedDocuments}
                  onChange={(e) => onFieldChange('attachedDocuments', e.target.value)}
                  className="w-full rounded-md border border-[#D4D9DF] px-3 py-1.5 text-[13px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
                />
              </label>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-4">
              <div className="rounded-md bg-[#F6F8F7] border border-[#DCE5E1] p-3 text-[12.5px] text-[#2F3B47] leading-[1.5]">
                {sourceCount > 0
                  ? `Đang liên kết với ${sourceCount} tài liệu gốc đã tải lên. Khi soạn thảo, AI sẽ tham chiếu trực tiếp tình tiết từ tệp của bạn.`
                  : 'Bạn có thể quay lại mục Phân tích tài liệu để tải file .doc/.docx, hoặc nhập yêu cầu cụ thể dưới đây để AI soạn thảo trực tiếp.'}
              </div>

              <label className="block space-y-1.5">
                <span className="text-[12.5px] font-semibold text-[#16202A]">
                  Hướng dẫn soạn thảo hoặc yêu cầu chỉnh sửa
                </span>
                <textarea
                  rows={5}
                  value={aiNotes}
                  onChange={(e) => onAiNotesChange(e.target.value)}
                  placeholder="Ví dụ: Viết trang trọng theo văn phong công văn Chi nhánh VPĐKĐĐ, nêu rõ lý do cần bổ sung trích lục bản đồ địa chính và hẹn thời hạn 10 ngày làm việc..."
                  className="w-full rounded-md border border-[#D4D9DF] px-3 py-2 text-[13px] leading-[1.55] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
                />
              </label>

              <div className="space-y-1.5">
                <div className="text-[11.5px] font-medium text-[#5B6876]">
                  Tinh chỉnh nhanh bản thảo hiện tại
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    {
                      label: 'Rà soát & chuẩn hóa văn phong hành chính',
                      prompt:
                        'Hãy rà soát và biên tập lại bản thảo hiện tại cho đúng chuẩn văn phong hành chính nhà nước theo Nghị định 30/2020/NĐ-CP, giữ nguyên mọi số liệu thực tế.',
                    },
                    {
                      label: 'Bổ sung căn cứ Luật Đất đai 2024 & NĐ 101/2024',
                      prompt:
                        'Hãy bổ sung đầy đủ các căn cứ pháp lý phù hợp theo Luật Đất đai số 31/2024/QH15 và Nghị định 101/2024/NĐ-CP vào bản thảo hiện tại.',
                    },
                    {
                      label: 'Tóm lược ngắn gọn, rõ ràng trên 1 trang A4',
                      prompt:
                        'Hãy cô đọng nội dung văn bản cho súc tích, mạch lạc, đủ ý pháp lý để trình bày gọn gàng trên 1 trang A4.',
                    },
                  ].map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      disabled={isDrafting}
                      onClick={() => onGenerateWithAI(action.prompt)}
                      className="flex items-center gap-2 text-left px-3 py-2 text-[12.5px] text-[#16202A] bg-[#FAFBFB] border border-[#E2E5E9] rounded-md hover:border-[#1B4D3E] hover:text-[#1B4D3E] disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{action.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom action strip */}
        <div className="p-4 border-t border-[#E2E5E9] bg-[#FAFBFB] flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onGenerateWithAI()}
            disabled={isDrafting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13.5px] font-medium text-white bg-[#1B4D3E] rounded-md hover:bg-[#143A2F] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isDrafting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang soạn thảo văn bản...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                AI soạn thảo tự động
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onApplyLocalTemplate}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[12.5px] font-medium text-[#16202A] bg-white border border-[#D4D9DF] rounded-md hover:bg-[#F3F5F7] transition-colors cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-[#4A5866]" />
            Điền nhanh dữ liệu vào khung mẫu chuẩn
          </button>
        </div>
      </aside>

      {/* Right Preview / Direct Editor Pane */}
      <section className="flex-1 flex flex-col min-w-0 bg-[#ECEFF2]">
        {/* Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-white border-b border-[#E2E5E9]">
          <div className="flex items-center gap-1 p-0.5 bg-[#F1F3F5] rounded-md">
            <button
              type="button"
              onClick={() => setRightMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                rightMode === 'preview'
                  ? 'bg-white text-[#16202A] shadow-sm'
                  : 'text-[#5B6876] hover:text-[#16202A]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Xem trước A4
            </button>
            <button
              type="button"
              onClick={() => setRightMode('edit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                rightMode === 'edit'
                  ? 'bg-white text-[#16202A] shadow-sm'
                  : 'text-[#5B6876] hover:text-[#16202A]'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              Sửa trực tiếp
            </button>
          </div>

          <div className="flex items-center gap-3 text-[12px] text-[#5B6876]">
            <span>Phông xem trước:</span>
            <button
              type="button"
              onClick={() => setFontChoice((f) => (f === 'times' ? 'source' : 'times'))}
              className="font-medium text-[#16202A] hover:text-[#1B4D3E] underline underline-offset-2 cursor-pointer whitespace-nowrap"
            >
              {fontChoice === 'times' ? 'Times New Roman' : 'Source Serif 4'}
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8">
          {rightMode === 'preview' ? (
            <DocumentPreview fields={fields} bodyContent={bodyContent} fontChoice={fontChoice} />
          ) : (
            <div className="mx-auto max-w-[794px] bg-white border border-[#DCE0E5] rounded-md p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#5B6876]">
                <span>
                  Chỉnh sửa trực tiếp phần thân văn bản (hỗ trợ tiêu đề <code className="font-mono">I. ...</code>, bảng{' '}
                  <code className="font-mono">| cột 1 | cột 2 |</code> và <code className="font-mono">**in đậm**</code>)
                </span>
              </div>
              <textarea
                value={bodyContent}
                onChange={(e) => onBodyChange(e.target.value)}
                rows={28}
                className="w-full min-h-[680px] rounded border border-[#E2E5E9] p-4 text-[14px] leading-[1.7] text-[#16202A] font-serif focus:outline-none focus:border-[#1B4D3E] resize-y"
                placeholder="Nhập hoặc chỉnh sửa nội dung văn bản..."
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
