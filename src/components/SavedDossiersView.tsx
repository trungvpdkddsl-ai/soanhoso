import React, { useState } from 'react';
import { Copy, Download, FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import type { DossierStatus, LandDossier } from '../types/land';
import { LAND_TEMPLATES } from '../data/templates';

interface SavedDossiersViewProps {
  dossiers: LandDossier[];
  activeId: string;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onExportDocx: (dossier: LandDossier) => void;
  onCreateNew: () => void;
}

const STATUS_LABELS: Record<DossierStatus, { text: string; color: string }> = {
  draft: { text: 'Bản nháp', color: 'text-[#52606D]' },
  reviewing: { text: 'Đang rà soát', color: 'text-[#8C5A2B]' },
  completed: { text: 'Hoàn tất', color: 'text-[#1B4D3E]' },
};

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export const SavedDossiersView: React.FC<SavedDossiersViewProps> = ({
  dossiers,
  activeId,
  onOpen,
  onDuplicate,
  onDelete,
  onExportDocx,
  onCreateNew,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DossierStatus>('all');

  const filtered = dossiers.filter((d) => {
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.fields.ownerName.toLowerCase().includes(q) ||
      d.fields.parcelNumber.toLowerCase().includes(q) ||
      d.fields.certSerial.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-7 space-y-6">
      <div className="flex flex-col gap-3 border-b border-[#E2E5E9] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-[#16202A]">
            Hồ sơ đã lưu trên trình duyệt
          </h1>
          <p className="mt-1 text-[14px] text-[#4A5866]">
            Toàn bộ bản nháp và kết quả phân tích được lưu tự động để bạn tiếp tục xử lý hoặc xuất
            file Word (.docx).
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 text-[13px] font-medium text-white bg-[#1B4D3E] rounded-md hover:bg-[#143A2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tạo hồ sơ mới
        </button>
      </div>

      {/* Filter & search bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 p-1 bg-[#ECEFF2] rounded-md w-fit">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'draft', label: 'Bản nháp' },
              { id: 'reviewing', label: 'Đang rà soát' },
              { id: 'completed', label: 'Hoàn tất' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-[12.5px] font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-[#16202A] shadow-sm'
                  : 'text-[#52606D] hover:text-[#16202A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên hồ sơ, chủ đất, số thửa..."
            className="w-full rounded-md border border-[#D4D9DF] bg-white pl-9 pr-3 py-1.5 text-[13px] text-[#16202A] focus:outline-none focus:border-[#1B4D3E]"
          />
        </div>
      </div>

      {/* Data table */}
      {filtered.length === 0 ? (
        <div className="rounded-md border border-[#E2E5E9] bg-white py-14 px-6 text-center space-y-3">
          <p className="text-[14.5px] font-medium text-[#16202A]">
            {dossiers.length === 0
              ? 'Chưa có hồ sơ nào được lưu'
              : 'Không tìm thấy hồ sơ khớp bộ lọc'}
          </p>
          <p className="text-[13px] text-[#5B6876] max-w-md mx-auto">
            {dossiers.length === 0
              ? 'Hãy tải lên file .doc/.docx hoặc tạo mới một hồ sơ từ kho mẫu chuẩn để bắt đầu.'
              : 'Thử xóa từ khóa tìm kiếm hoặc chọn lại trạng thái Tất cả.'}
          </p>
          {dossiers.length === 0 && (
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#1B4D3E] rounded-md hover:bg-[#143A2F] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tạo hồ sơ đầu tiên
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-md border border-[#E2E5E9] bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E5E9] bg-[#FAFBFB] text-[12px] font-medium text-[#5B6876]">
                <th className="py-2.5 px-4">Tên hồ sơ</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Mẫu</th>
                <th className="py-2.5 px-3">Chủ đất</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Thửa / Tờ</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Trạng thái</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Cập nhật</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F2] text-[13px]">
              {filtered.map((dossier) => {
                const tpl = LAND_TEMPLATES.find((t) => t.kind === dossier.kind);
                const statusMeta = STATUS_LABELS[dossier.status];
                const parcelInfo = [dossier.fields.parcelNumber, dossier.fields.mapSheetNumber]
                  .filter(Boolean)
                  .join(' / ');
                return (
                  <tr
                    key={dossier.id}
                    className={`hover:bg-[#FAFBFB] transition-colors ${
                      dossier.id === activeId ? 'bg-[#F4F8F6]' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 min-w-[220px]">
                      <button
                        type="button"
                        onClick={() => onOpen(dossier.id)}
                        className="font-medium text-[#16202A] hover:text-[#1B4D3E] text-left cursor-pointer"
                      >
                        {dossier.title || 'Hồ sơ chưa đặt tên'}
                      </button>
                      {dossier.sources.length > 0 && (
                        <div className="text-[11.5px] text-[#687584] tabular-nums">
                          {dossier.sources.length} tệp đính kèm
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px] text-[#4A5866] whitespace-nowrap">
                      {tpl?.code ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-[#2F3B47] whitespace-nowrap">
                      {dossier.fields.ownerName || '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px] text-[#4A5866] tabular-nums whitespace-nowrap">
                      {parcelInfo || '—'}
                    </td>
                    <td className={`py-2.5 px-3 text-[12.5px] font-medium whitespace-nowrap ${statusMeta.color}`}>
                      {statusMeta.text}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[12px] text-[#5B6876] tabular-nums whitespace-nowrap">
                      {formatShortDate(dossier.updatedAt)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpen(dossier.id)}
                          className="p-1.5 text-[#5B6876] hover:text-[#1B4D3E] rounded cursor-pointer"
                          title="Mở hồ sơ"
                        >
                          <FolderOpen className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(dossier.id)}
                          className="p-1.5 text-[#5B6876] hover:text-[#1B4D3E] rounded cursor-pointer"
                          title="Nhân bản"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportDocx(dossier)}
                          className="p-1.5 text-[#5B6876] hover:text-[#1B4D3E] rounded cursor-pointer"
                          title="Xuất file Word (.docx)"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(dossier.id)}
                          className="p-1.5 text-[#5B6876] hover:text-[#B42318] rounded cursor-pointer"
                          title="Xóa hồ sơ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
