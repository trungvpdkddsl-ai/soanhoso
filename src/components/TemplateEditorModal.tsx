import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  ChevronUp,
  Columns2,
  Eye,
  Heading,
  Italic,
  List,
  PenLine,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Table2,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import type { DocTemplateDef, ProcedureId } from '../types/procedure';
import { PLACEHOLDER_HELP_ITEMS, buildUyQuyenSecondPage } from '../data/procedureTemplates';
import { TemplateSheet } from './TemplateSheet';

interface TemplateEditorModalProps {
  mode: 'edit' | 'create';
  procedureId: ProcedureId;
  template?: DocTemplateDef;
  allProcedureTemplates: DocTemplateDef[];
  vars: Record<string, string>;
  autoAlign: boolean;
  onSwitchTemplate: (tpl: DocTemplateDef) => void;
  onSave: (tpl: DocTemplateDef) => void;
  onResetDefault?: (templateId: string) => void;
  onDeleteCustom?: (templateId: string) => void;
  onClose: () => void;
}

const DEFAULT_NEW_BODY = `Hôm nay, {{docDatePhrase}}, tại {{docPlace}}, chúng tôi gồm có:

I. THÔNG TIN BÊN A
Họ và tên: {{aGender}} **{{aFullName}}**, CCCD: {{aIdNumber}}, địa chỉ: {{aAddress}}.

II. THÔNG TIN BÊN B
Họ và tên: {{bGender}} **{{bFullName}}**, CCCD: {{bIdNumber}}, địa chỉ: {{bAddress}}.

III. NỘI DUNG
Liên quan đến thửa đất số {{parcelNumber}}, tờ bản đồ số {{mapSheetNumber}}, diện tích {{totalArea}} m² ({{areaWords}}), địa chỉ: {{parcelAddress}}.`;

/**
 * Clean up pasted Word text per Decree 30/2020:
 * - Remove duplicate Quốc hiệu / Tiêu ngữ / title lines inside body (since header renders them)
 * - Normalize dashes, tabs, leading/trailing spaces, and collapse >2 blank lines
 */
function normalizeBodyDecree30(raw: string, currentTitle: string): string {
  const titleUpper = currentTitle.trim().toUpperCase();
  const lines = raw.replace(/\r\n/g, '\n').replace(/\t/g, ' ').split('\n');
  const cleaned: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
    const upper = line.toUpperCase();

    // Skip duplicated national header / motto at top of pasted Word content
    if (
      i < 12 &&
      (upper.includes('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM') ||
        upper.includes('CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM') ||
        upper.includes('ỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM') ||
        /^ĐỘC LẬP\s*[-–—]\s*TỰ DO\s*[-–—]\s*HẠNH PHÚC$/.test(upper) ||
        /^[-–—_]{5,}$/.test(line) ||
        (titleUpper && upper === titleUpper))
    ) {
      continue;
    }

    // Standardize leading bullet symbol
    if (/^[•▪◦]\s*/.test(line)) {
      line = `- ${line.replace(/^[•▪◦]\s*/, '')}`;
    }

    cleaned.push(line);
  }

  return cleaned
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const TemplateEditorModal: React.FC<TemplateEditorModalProps> = ({
  mode,
  procedureId,
  template,
  allProcedureTemplates,
  vars,
  autoAlign,
  onSwitchTemplate,
  onSave,
  onResetDefault,
  onDeleteCustom,
  onClose,
}) => {
  const [shortLabel, setShortLabel] = useState(
    template?.shortLabel ?? 'Mẫu bổ sung: Văn bản mới'
  );
  const [title, setTitle] = useState(template?.title ?? 'TIÊU ĐỀ VĂN BẢN');
  const [subtitle, setSubtitle] = useState(template?.subtitle ?? '');
  const [headerMode, setHeaderMode] = useState<'national' | 'tax-form' | 'none'>(
    template?.headerMode ?? 'national'
  );
  const [formCode, setFormCode] = useState(template?.formCode ?? '');
  const [recipientLine, setRecipientLine] = useState(template?.recipientLine ?? '');
  const [leftSignerTitle, setLeftSignerTitle] = useState(
    template?.leftSignerTitle ?? 'BÊN A'
  );
  const [leftSignerHint, setLeftSignerHint] = useState(
    template?.leftSignerHint ?? '(Ký, ghi rõ họ tên)'
  );
  const [rightSignerTitle, setRightSignerTitle] = useState(
    template?.rightSignerTitle ?? 'BÊN B'
  );
  const [rightSignerHint, setRightSignerHint] = useState(
    template?.rightSignerHint ?? '(Ký, ghi rõ họ tên)'
  );

  const [body, setBody] = useState(template?.body ?? DEFAULT_NEW_BODY);
  const [history, setHistory] = useState<string[]>([template?.body ?? DEFAULT_NEW_BODY]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const isBienDongTemplate = Boolean(template?.id.endsWith('bien-dong'));
  const isUyQuyenTemplate =
    !isBienDongTemplate &&
    (Boolean(template?.id.endsWith('uy-quyen')) ||
      /giấy ủy quyền/i.test(template?.title || ''));
  const initialSecondPage =
    template?.secondPage ??
    (isUyQuyenTemplate ? buildUyQuyenSecondPage(template?.procedureId ?? procedureId) : undefined);

  const [editingPage, setEditingPage] = useState<1 | 2>(1);
  const [secondPageBody, setSecondPageBody] = useState(initialSecondPage?.body ?? '');
  const [secondPageTitle, setSecondPageTitle] = useState(
    initialSecondPage?.title ?? 'LỜI CHỨNG THỰC CHỮ KÝ'
  );
  const [history2, setHistory2] = useState<string[]>([initialSecondPage?.body ?? '']);
  const [history2Idx, setHistory2Idx] = useState(0);

  const [showMetaFields, setShowMetaFields] = useState(mode === 'create');
  const [showVarsBar, setShowVarsBar] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeBody = editingPage === 2 ? secondPageBody : body;
  const activeHistoryIdx = editingPage === 2 ? history2Idx : historyIdx;
  const activeHistoryLen = editingPage === 2 ? history2.length : history.length;

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice((prev) => (prev === msg ? null : prev)), 2500);
  };

  const commitBody = (next: string, focusSelection?: { start: number; end: number }) => {
    if (editingPage === 2) {
      setSecondPageBody(next);
      setHistory2((prev) => {
        const sliced = prev.slice(0, history2Idx + 1);
        if (sliced[sliced.length - 1] === next) return sliced;
        const updated = [...sliced, next];
        return updated.length > 40 ? updated.slice(updated.length - 40) : updated;
      });
      setHistory2Idx((prev) => Math.min(prev + 1, 39));
    } else {
      setBody(next);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        if (sliced[sliced.length - 1] === next) return sliced;
        const updated = [...sliced, next];
        return updated.length > 40 ? updated.slice(updated.length - 40) : updated;
      });
      setHistoryIdx((prev) => Math.min(prev + 1, 39));
    }

    if (focusSelection) {
      window.requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(focusSelection.start, focusSelection.end);
      });
    }
  };

  const handleUndo = () => {
    if (editingPage === 2) {
      if (history2Idx <= 0) return;
      const prevIdx = history2Idx - 1;
      setHistory2Idx(prevIdx);
      setSecondPageBody(history2[prevIdx]);
      return;
    }
    if (historyIdx <= 0) return;
    const prevIdx = historyIdx - 1;
    setHistoryIdx(prevIdx);
    setBody(history[prevIdx]);
  };

  const handleRedo = () => {
    if (editingPage === 2) {
      if (history2Idx >= history2.length - 1) return;
      const nextIdx = history2Idx + 1;
      setHistory2Idx(nextIdx);
      setSecondPageBody(history2[nextIdx]);
      return;
    }
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setBody(history[nextIdx]);
  };

  const wrapSelection = (marker: string, placeholderText = 'văn bản') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = activeBody.slice(start, end);
    const mLen = marker.length;

    // Toggle off if selection is already wrapped with marker
    if (
      selected.length >= mLen * 2 &&
      selected.startsWith(marker) &&
      selected.endsWith(marker)
    ) {
      const unwrapped = selected.slice(mLen, selected.length - mLen);
      const next = activeBody.slice(0, start) + unwrapped + activeBody.slice(end);
      commitBody(next, { start, end: start + unwrapped.length });
      return;
    }

    // Also toggle off if marker sits immediately around selection
    if (
      start >= mLen &&
      activeBody.slice(start - mLen, start) === marker &&
      activeBody.slice(end, end + mLen) === marker
    ) {
      const next = activeBody.slice(0, start - mLen) + selected + activeBody.slice(end + mLen);
      commitBody(next, { start: start - mLen, end: end - mLen });
      return;
    }

    const content = selected || placeholderText;
    const wrapped = `${marker}${content}${marker}`;
    const next = activeBody.slice(0, start) + wrapped + activeBody.slice(end);
    commitBody(next, {
      start: start + mLen,
      end: start + mLen + content.length,
    });
  };

  const applyLineTransform = (transformer: (line: string) => string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const lineStart = activeBody.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const nextBreak = activeBody.indexOf('\n', end);
    const lineEnd = nextBreak === -1 ? activeBody.length : nextBreak;

    const block = activeBody.slice(lineStart, lineEnd);
    const transformed = block.split('\n').map(transformer).join('\n');
    const next = activeBody.slice(0, lineStart) + transformed + activeBody.slice(lineEnd);
    commitBody(next, { start: lineStart, end: lineStart + transformed.length });
  };

  const setLineAlignment = (align: 'left' | 'center' | 'right' | 'justify') => {
    applyLineTransform((line) => {
      const stripped = line.replace(/^\[(left|center|right|justify)\]\s*/i, '');
      if (!stripped.trim()) return line;
      if (align === 'justify') return stripped;
      return `[${align}] ${stripped}`;
    });
  };

  const toggleHeading = () => {
    applyLineTransform((line) => {
      const alignMatch = line.match(/^(\[(?:left|center|right|justify)\]\s*)/i);
      const prefix = alignMatch ? alignMatch[1] : '';
      const rest = alignMatch ? line.slice(prefix.length) : line;
      if (rest.startsWith('**') && rest.endsWith('**')) {
        return `${prefix}${rest.slice(2, -2)}`;
      }
      return `${prefix}**${rest.trim()}**`;
    });
  };

  const toggleBullet = () => {
    applyLineTransform((line) => {
      const trimmed = line.trimStart();
      if (trimmed.startsWith('- ')) {
        return trimmed.slice(2);
      }
      return `- ${trimmed}`;
    });
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      commitBody(`${activeBody}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = activeBody.slice(0, start) + snippet + activeBody.slice(end);
    commitBody(next, { start: start + snippet.length, end: start + snippet.length });
  };

  const insertTableSnippet = () => {
    const table = `\n| Cột 1 | Cột 2 | Cột 3 |\n| --- | --- | --- |\n| Nội dung 1 | Nội dung 2 | Nội dung 3 |\n`;
    insertAtCursor(table);
    flashNotice('Đã chèn bảng 3 cột vào vị trí con trỏ');
  };

  const handleNormalize = () => {
    const targetTitle = editingPage === 2 ? secondPageTitle : title;
    const cleaned = normalizeBodyDecree30(activeBody, targetTitle);
    commitBody(cleaned);
    flashNotice('Đã chuẩn hóa thể thức NĐ 30/2020 & xóa tiêu đề trùng');
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      wrapSelection('**', 'chữ đậm');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      wrapSelection('*', 'chữ nghiêng');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') {
      e.preventDefault();
      wrapSelection('__', 'chữ gạch chân');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      if (activeHistoryIdx > 0) {
        e.preventDefault();
        handleUndo();
      }
    }
  };

  const liveTemplate: DocTemplateDef = useMemo(
    () => ({
      id: template?.id ?? `preview-${procedureId}`,
      procedureId: template?.procedureId ?? procedureId,
      shortLabel: shortLabel.trim() || 'Mẫu mới',
      title: title.trim() || 'VĂN BẢN HÀNH CHÍNH',
      subtitle: subtitle.trim(),
      headerMode,
      topFormLabel: template?.topFormLabel,
      hideDateLine: template?.hideDateLine,
      topDateLine: template?.topDateLine,
      signerDateLine: template?.signerDateLine,
      plainSignerNames: template?.plainSignerNames,
      centerSignerHeading: template?.centerSignerHeading,
      formCode: formCode.trim() || undefined,
      formSubtitle: template?.formSubtitle,
      recipientLine: recipientLine.trim(),
      leftSignerTitle: leftSignerTitle.trim(),
      leftSignerHint: leftSignerHint.trim() || '(Ký, ghi rõ họ tên)',
      leftSignerNote: template?.leftSignerNote,
      leftSignerName: template?.leftSignerName,
      rightSignerTitle: rightSignerTitle.trim(),
      rightSignerHint: rightSignerHint.trim() || '(Ký, ghi rõ họ tên)',
      rightSignerName: template?.rightSignerName,
      body,
      secondPage: initialSecondPage
        ? {
            ...initialSecondPage,
            title: secondPageTitle.trim() || 'LỜI CHỨNG THỰC CHỮ KÝ',
            body: secondPageBody,
          }
        : undefined,
      isCustom: mode === 'create' ? true : template?.isCustom,
    }),
    [
      template,
      procedureId,
      shortLabel,
      title,
      subtitle,
      headerMode,
      formCode,
      recipientLine,
      leftSignerTitle,
      leftSignerHint,
      rightSignerTitle,
      rightSignerHint,
      body,
      initialSecondPage,
      secondPageTitle,
      secondPageBody,
      mode,
    ]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...liveTemplate,
      id: template?.id ?? `custom-${Date.now()}`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1400px] h-[94vh] flex flex-col bg-[#F1F5F9] rounded-lg border border-[#CBD5E1] shadow-2xl overflow-hidden"
      >
        {/* Top dark navy modal header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0F2744] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-[14.5px] font-semibold whitespace-nowrap">
              {mode === 'create' ? 'Thêm mẫu văn bản mới' : 'Chỉnh sửa mẫu văn bản'}
            </h2>
            {mode === 'edit' && allProcedureTemplates.length > 0 && (
              <select
                value={template?.id || ''}
                onChange={(e) => {
                  const found = allProcedureTemplates.find((t) => t.id === e.target.value);
                  if (found) onSwitchTemplate(found);
                }}
                aria-label="Chọn mẫu có sẵn để chỉnh sửa"
                className="rounded bg-[#1E3A5F] border border-white/20 px-2.5 py-1 text-[12px] text-white max-w-[260px] truncate cursor-pointer"
              >
                {allProcedureTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortLabel} {t.isCustom ? '(Tùy chỉnh)' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded bg-[#0A1A2F] p-0.5 border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] rounded cursor-pointer ${
                  viewMode === 'edit' ? 'bg-[#2563EB] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <PenLine className="w-3.5 h-3.5" />
                Soạn
              </button>
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] rounded cursor-pointer ${
                  viewMode === 'split' ? 'bg-[#2563EB] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Chia đôi
              </button>
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] rounded cursor-pointer ${
                  viewMode === 'preview' ? 'bg-[#2563EB] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Xem A4
              </button>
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
        </div>

        {/* Collapsible Header/Title/Signer Metadata */}
        <div className="bg-white border-b border-[#DCE2EA] px-4 py-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <input
                type="text"
                value={shortLabel}
                onChange={(e) => setShortLabel(e.target.value)}
                required
                placeholder="Tên tab hiển thị"
                className="rounded border border-[#CBD5E1] px-2.5 py-1 text-[12.5px] font-medium text-[#0F172A] w-56"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Tiêu đề lớn (IN HOA)"
                className="rounded border border-[#CBD5E1] px-2.5 py-1 text-[12.5px] font-bold uppercase text-[#0F172A] flex-1 min-w-[200px]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowMetaFields((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-medium text-[#334155] bg-[#F8FAFC] border border-[#CBD5E1] rounded hover:bg-[#EFF6FF] cursor-pointer whitespace-nowrap"
            >
              Thông tin đầu trang & chữ ký
              {showMetaFields ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showMetaFields && (
            <div className="mt-2.5 pt-2.5 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Kiểu quốc hiệu</span>
                <select
                  value={headerMode}
                  onChange={(e) =>
                    setHeaderMode(e.target.value as 'national' | 'tax-form' | 'none')
                  }
                  className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px]"
                >
                  <option value="national">Quốc hiệu & Tiêu ngữ (NĐ 30/2020)</option>
                  <option value="tax-form">Biểu mẫu Thuế (TT 80/2021)</option>
                  <option value="none">Không hiển thị quốc hiệu</option>
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Số ký hiệu biểu mẫu</span>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  placeholder="VD: Mẫu số 01/LPTB"
                  className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[12px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Trích yếu / Phụ đề</span>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[12px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Kính gửi (tùy chọn)</span>
                <input
                  type="text"
                  value={recipientLine}
                  onChange={(e) => setRecipientLine(e.target.value)}
                  placeholder="{{receivingAgency}}"
                  className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[12px] font-mono"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Chức danh ký trái</span>
                <input
                  type="text"
                  value={leftSignerTitle}
                  onChange={(e) => setLeftSignerTitle(e.target.value)}
                  className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[12px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Ghi chú ký trái</span>
                <input
                  type="text"
                  value={leftSignerHint}
                  onChange={(e) => setLeftSignerHint(e.target.value)}
                  className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[12px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Chức danh ký phải</span>
                <input
                  type="text"
                  value={rightSignerTitle}
                  onChange={(e) => setRightSignerTitle(e.target.value)}
                  className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[12px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Ghi chú ký phải</span>
                <input
                  type="text"
                  value={rightSignerHint}
                  onChange={(e) => setRightSignerHint(e.target.value)}
                  className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[12px]"
                />
              </label>
            </div>
          )}
        </div>

        {/* Main Workspace: Split Editor + Live A4 Preview */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left: Rich Toolbar + Editor */}
          {viewMode !== 'preview' && (
            <div
              className={`flex flex-col min-w-0 bg-white border-r border-[#CBD5E1] ${
                viewMode === 'split' ? 'w-1/2' : 'w-full'
              }`}
            >
              {/* Page switch tabs when editing 2-page template (Giấy ủy quyền) */}
              {initialSecondPage && (
                <div className="flex items-center gap-1 px-3 py-1.5 bg-[#EFF6FF] border-b border-[#BFDBFE] shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingPage(1)}
                    className={`px-2.5 py-1 text-[11.5px] font-semibold rounded cursor-pointer ${
                      editingPage === 1
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-white text-[#1E40AF] border border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    }`}
                  >
                    {isBienDongTemplate ? 'Trang 1: Mẫu số 14' : 'Trang 1: Giấy ủy quyền'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPage(2)}
                    className={`px-2.5 py-1 text-[11.5px] font-semibold rounded cursor-pointer ${
                      editingPage === 2
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-white text-[#1E40AF] border border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    }`}
                  >
                    {isBienDongTemplate ? 'Trang 2: Mẫu số 14a' : 'Trang 2: Lời chứng thực chữ ký'}
                  </button>
                </div>
              )}

              {/* Word-like Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 px-3 py-1.5 bg-[#F8FAFC] border-b border-[#E2E8F0] shrink-0">
                <button
                  type="button"
                  onClick={() => wrapSelection('**', 'chữ đậm')}
                  title="In đậm (Ctrl+B)"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#0F172A] cursor-pointer"
                >
                  <Bold className="w-4 h-4 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('*', 'chữ nghiêng')}
                  title="In nghiêng (Ctrl+I)"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#0F172A] cursor-pointer"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('__', 'chữ gạch chân')}
                  title="Gạch chân (Ctrl+U)"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#0F172A] cursor-pointer"
                >
                  <Underline className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-[#CBD5E1] mx-1" />

                <button
                  type="button"
                  onClick={() => setLineAlignment('left')}
                  title="Căn trái dòng hiện tại"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] cursor-pointer"
                >
                  <AlignLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLineAlignment('center')}
                  title="Căn giữa dòng hiện tại"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] cursor-pointer"
                >
                  <AlignCenter className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLineAlignment('right')}
                  title="Căn phải dòng hiện tại"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] cursor-pointer"
                >
                  <AlignRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLineAlignment('justify')}
                  title="Căn đều hai bên (chuẩn NĐ 30/2020)"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] cursor-pointer"
                >
                  <AlignJustify className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-[#CBD5E1] mx-1" />

                <button
                  type="button"
                  onClick={toggleHeading}
                  title="Đặt/bỏ in đậm tiêu đề dòng"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] cursor-pointer"
                >
                  <Heading className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleBullet}
                  title="Gạch đầu dòng"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] cursor-pointer"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={insertTableSnippet}
                  title="Chèn bảng 3 cột"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] cursor-pointer"
                >
                  <Table2 className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-[#CBD5E1] mx-1" />

                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={activeHistoryIdx <= 0}
                  title="Hoàn tác"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] disabled:opacity-35 cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={activeHistoryIdx >= activeHistoryLen - 1}
                  title="Làm lại"
                  className="p-1.5 rounded border border-transparent hover:border-[#CBD5E1] hover:bg-white text-[#334155] disabled:opacity-35 cursor-pointer"
                >
                  <Redo2 className="w-4 h-4" />
                </button>

                <div className="flex-1" />

                <button
                  type="button"
                  onClick={() => setShowVarsBar((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium rounded border cursor-pointer whitespace-nowrap ${
                    showVarsBar
                      ? 'bg-[#DBEAFE] border-[#93C5FD] text-[#1E3A8A]'
                      : 'bg-white border-[#CBD5E1] text-[#1D4ED8] hover:bg-[#EFF6FF]'
                  }`}
                >
                  + Chèn biến
                </button>

                <button
                  type="button"
                  onClick={handleNormalize}
                  title="Tự xóa Quốc hiệu/tiêu đề trùng do dán từ Word và chuẩn hóa dòng"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded hover:bg-[#CCFBF1] cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Chuẩn hóa thể thức
                </button>
              </div>

              {/* Optional expandable variable insertion chips */}
              {showVarsBar && (
                <div className="px-3 py-2 bg-[#EFF6FF]/60 border-b border-[#BFDBFE] flex flex-wrap gap-1.5 max-h-[168px] overflow-y-auto shrink-0">
                  <span className="text-[11px] text-[#1E40AF] font-medium self-center mr-1">
                    Chèn tại vị trí con trỏ:
                  </span>
                  {PLACEHOLDER_HELP_ITEMS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => insertAtCursor(`{{${item.key}}}`)}
                      className="px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8] bg-white border border-[#BFDBFE] rounded hover:bg-[#DBEAFE] cursor-pointer"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              )}

              {statusNotice && (
                <div className="px-3 py-1 bg-[#F0FDF4] border-b border-[#BBF7D0] text-[11.5px] text-[#166534] shrink-0">
                  {statusNotice}
                </div>
              )}

              {/* Editor Textarea styled like the serif document */}
              <div className="flex-1 min-h-0 p-4 overflow-y-auto bg-[#F8FAFC] flex flex-col gap-2.5">
                {editingPage === 2 && initialSecondPage && (
                  <label className="flex items-center gap-2 bg-white border border-[#CBD5E1] rounded px-3 py-1.5 shrink-0">
                    <span className="text-[11.5px] font-medium text-[#475569] whitespace-nowrap">
                      Tiêu đề trang 2:
                    </span>
                    <input
                      type="text"
                      value={secondPageTitle}
                      onChange={(e) => setSecondPageTitle(e.target.value)}
                      className="flex-1 text-[13px] font-semibold text-[#0F172A] focus:outline-none"
                      placeholder="LỜI CHỨNG THỰC CHỮ KÝ"
                    />
                  </label>
                )}
                <textarea
                  ref={textareaRef}
                  value={activeBody}
                  onChange={(e) => commitBody(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  spellCheck={false}
                  placeholder="Nhập hoặc dán nội dung văn bản... Bôi đen chữ rồi bấm nút B / I / U hoặc nhấn Ctrl+B để in đậm."
                  className="w-full flex-1 min-h-[380px] rounded border border-[#CBD5E1] bg-white px-6 py-5 text-[14.5px] leading-[1.68] text-[#111111] shadow-sm focus:outline-none focus:border-[#2563EB] resize-none"
                  style={{ fontFamily: '"Times New Roman", "Source Serif 4", Times, serif' }}
                />
              </div>

              <div className="px-3 py-1.5 bg-[#F8FAFC] border-t border-[#E2E8F0] text-[11px] text-[#64748B] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span>
                  Bôi đen chữ → <strong className="text-[#334155]">B</strong> (Ctrl+B),{' '}
                  <em className="text-[#334155]">I</em> (Ctrl+I),{' '}
                  <span className="underline text-[#334155]">U</span> (Ctrl+U) · căn lề dòng bằng nút phía trên
                </span>
                <span className="font-mono text-[#94A3B8]">
                  {'**đậm** *nghiêng* __gạch chân__'}
                </span>
              </div>
            </div>
          )}

          {/* Right: Live A4 Preview matching final document */}
          {viewMode !== 'edit' && (
            <div
              className={`overflow-y-auto bg-[#4D535B] p-4 sm:p-5 ${
                viewMode === 'split' ? 'w-1/2' : 'w-full'
              }`}
            >
              <div className="mb-2 text-[11.5px] text-white/80 flex items-center justify-between">
                <span>Xem trước trực tiếp đúng thể thức A4 (cập nhật tức thì)</span>
                <span className="text-[#93C5FD]">Chữ xanh = dữ liệu tự điền</span>
              </div>
              <TemplateSheet
                template={liveTemplate}
                vars={vars}
                autoAlign={autoAlign}
                compact
              />
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-t border-[#CBD5E1] shrink-0">
          <div className="flex items-center gap-2">
            {mode === 'edit' && template && !template.isCustom && onResetDefault && (
              <button
                type="button"
                onClick={() => onResetDefault(template.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] text-[#475569] border border-[#CBD5E1] bg-white rounded hover:bg-[#F1F5F9] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Khôi phục mẫu gốc
              </button>
            )}
            {mode === 'edit' && template?.isCustom && onDeleteCustom && (
              <button
                type="button"
                onClick={() => onDeleteCustom(template.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] rounded hover:bg-[#FEE2E2] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa mẫu này
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-[13px] font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[13px] font-semibold text-white bg-[#1D4ED8] rounded hover:bg-[#1E40AF] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Lưu mẫu văn bản
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
