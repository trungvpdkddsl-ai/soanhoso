import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Images,
  Loader2,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserRound,
  UsersRound,
} from 'lucide-react';
import type {
  DocIdType,
  LandParcelInfo,
  PartyInfo,
  PoaPartyInfo,
  ProcedureFormData,
  ProcedureMeta,
} from '../types/procedure';
import {
  DEFAULT_SIGNING_PLACE,
  POA_B_PRESETS,
  buildCertOwnerName,
  createEmptyParty,
} from '../data/procedureTemplates';
import {
  ID_ISSUER_OPTIONS,
  areaToVietnameseWords,
  autoIssuePlace,
  formatNumberVn,
  maskDateInput,
  moneyToVietnameseWords,
  parseCccdQr,
  shortenSigningPlace,
  splitAddressVN,
  toTitleCaseVN,
  validateDossierForm,
} from '../utils/vietnamese';

interface FormSidebarProps {
  procedure: ProcedureMeta;
  data: ProcedureFormData;
  verifiedChecked: boolean;
  onVerifiedChange: (checked: boolean) => void;
  onChange: (next: ProcedureFormData) => void;
  onFillSample: () => void;
  onClearAll: () => void;
  onToast: (msg: string) => void;
}

async function compressImageForOcr(file: File, maxDim = 1800, quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function mergeOcrPeople(existing: PoaPartyInfo[], incoming: Partial<PoaPartyInfo>[]): PoaPartyInfo[] {
  const result = [...existing];
  for (const p of incoming) {
    const fullName = toTitleCaseVN(p.fullName || '');
    const idNumber = (p.idNumber || '').trim();
    if (!fullName && !idNumber) continue;
    const dup = result.some(
      (r) =>
        (idNumber && r.idNumber && r.idNumber === idNumber) ||
        (fullName && r.fullName && r.fullName.toLowerCase() === fullName.toLowerCase())
    );
    if (!dup) {
      const auto = autoIssuePlace(p.issueDate || '');
      result.push({
        gender: p.gender === 'Bà' ? 'Bà' : 'Ông',
        fullName,
        birthDate: p.birthDate || '',
        idType:
          p.idType === 'Căn cước' || p.idType === 'CMTND' || p.idType === 'CCCD'
            ? p.idType
            : auto.loai,
        idNumber,
        issueDate: p.issueDate || '',
        issuePlace: p.issuePlace || auto.noi || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
        address: p.address || '',
      });
    }
  }
  return result;
}

interface PartyListBlockProps {
  title: string;
  icon: React.ReactNode;
  list: PartyInfo[];
  ocrPeople: PoaPartyInfo[];
  sampleQr: string;
  placeholderQr: string;
  showSpouseToggle?: boolean;
  onUpdateList: (nextList: PartyInfo[]) => void;
  onToast: (msg: string) => void;
}

const PartyListBlock: React.FC<PartyListBlockProps> = ({
  title,
  icon,
  list,
  ocrPeople,
  sampleQr,
  placeholderQr,
  showSpouseToggle = true,
  onUpdateList,
  onToast,
}) => {
  const [open, setOpen] = useState(true);
  const [qrInput, setQrInput] = useState('');
  const [isScanningIdx, setIsScanningIdx] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scanTargetIdxRef = useRef<number>(0);

  const safeList = list.length > 0 ? list : [createEmptyParty('Ông')];

  const updateAt = (idx: number, next: PartyInfo) => {
    const updated = safeList.map((item, i) => (i === idx ? next : item));
    onUpdateList(updated);
  };

  const applyIssueDateChange = (idx: number, raw: string) => {
    const formatted = maskDateInput(raw);
    const current = safeList[idx];
    const auto = autoIssuePlace(formatted);
    const next: PartyInfo = {
      ...current,
      issueDate: formatted,
      ...(auto.noi && !current.noiManual ? { idType: auto.loai, issuePlace: auto.noi } : {}),
    };
    updateAt(idx, next);
  };

  const handleScanImage = async (file: File, targetIdx: number) => {
    setIsScanningIdx(targetIdx);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('docKind', 'cccd');
      const res = await fetch('/api/read', { method: 'POST', body: fd });
      const json = (await res.json()) as { data?: Partial<PartyInfo>; error?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.error || 'Không đọc được ảnh CCCD');
      }
      const d = json.data;
      const cur = safeList[targetIdx];
      const issueDate = d.issueDate || cur.issueDate;
      const auto = autoIssuePlace(issueDate);
      updateAt(targetIdx, {
        ...cur,
        gender: d.gender === 'Bà' ? 'Bà' : d.gender === 'Ông' ? 'Ông' : cur.gender,
        fullName: d.fullName ? toTitleCaseVN(d.fullName) : cur.fullName,
        birthDate: d.birthDate || cur.birthDate,
        idType:
          d.idType === 'Căn cước' || d.idType === 'CMTND' || d.idType === 'CCCD'
            ? d.idType
            : auto.loai,
        idNumber: d.idNumber || cur.idNumber,
        issueDate,
        issuePlace: d.issuePlace || auto.noi || cur.issuePlace,
        noiManual: Boolean(d.issuePlace),
        address: d.address || cur.address,
      });
      onToast(`Đã quét ảnh CCCD${d.fullName ? `: ${toTitleCaseVN(d.fullName)}` : ''}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi quét ảnh CCCD');
    } finally {
      setIsScanningIdx(null);
    }
  };

  const applyQrString = (raw: string) => {
    const parsed = parseCccdQr(raw);
    if (!parsed) return false;
    const cur = safeList[0];
    updateAt(0, {
      ...cur,
      gender: parsed.gender,
      fullName: parsed.fullName,
      birthDate: parsed.birthDate,
      idType: parsed.idType,
      idNumber: parsed.idNumber,
      issueDate: parsed.issueDate || cur.issueDate,
      issuePlace: parsed.issuePlace || cur.issuePlace,
      noiManual: false,
      address: parsed.address,
    });
    setQrInput('');
    onToast(`Đã quét CCCD: ${parsed.fullName}`);
    return true;
  };

  return (
    <section className="rounded-lg border border-[#DCE2EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
      <input
        ref={fileRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void handleScanImage(f, scanTargetIdxRef.current);
            e.target.value = '';
          }
        }}
      />

      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#EDF0F4]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B] cursor-pointer text-left min-w-0"
        >
          {icon}
          <span className="truncate">{title}</span>
          <span className="text-[10.5px] font-mono text-[#64748B] shrink-0">({safeList.length})</span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          )}
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isScanningIdx !== null}
            onClick={() => {
              scanTargetIdxRef.current = 0;
              fileRef.current?.click();
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:text-[#1E40AF] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {isScanningIdx === 0 ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Camera className="w-3 h-3" />
            )}
            Quét ảnh
          </button>
          <span className="text-[#CBD5E1]" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => applyQrString(sampleQr)}
            className="text-[11px] font-semibold text-[#D97706] hover:text-[#B45309] whitespace-nowrap cursor-pointer"
          >
            QR mẫu
          </button>
        </div>
      </div>

      {open && (
        <div className="p-3.5 space-y-3">
          {/* QR scanner input for first owner */}
          <div className="relative">
            <QrCode className="w-3.5 h-3.5 text-[#D97706] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={qrInput}
              onChange={(e) => {
                const val = e.target.value;
                setQrInput(val);
                if (val.split('|').length >= 7) {
                  applyQrString(val);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && qrInput.trim()) {
                  e.preventDefault();
                  const ok = applyQrString(qrInput);
                  if (!ok) {
                    onToast('Chuỗi QR chưa đúng định dạng CCCD');
                  }
                }
              }}
              placeholder={placeholderQr}
              className="w-full rounded-md border border-[#F5C58A] bg-[#FFFBF5] pl-8 pr-2.5 py-1.5 text-[12px] text-[#78350F] placeholder:text-[#C27834] focus:outline-none focus:border-[#D97706]"
            />
          </div>

          {safeList.map((party, idx) => (
            <div
              key={idx}
              className={idx > 0 ? 'pt-3 border-t border-dashed border-[#CBD5E1] space-y-2' : 'space-y-2'}
            >
              {(safeList.length > 1 || ocrPeople.length > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] font-semibold text-[#334155] shrink-0">
                    Người #{idx + 1}
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                    {ocrPeople.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          const picked = ocrPeople[Number(e.target.value)];
                          if (!picked) return;
                          updateAt(idx, {
                            ...party,
                            gender: picked.gender,
                            fullName: toTitleCaseVN(picked.fullName),
                            birthDate: picked.birthDate,
                            idType: picked.idType,
                            idNumber: picked.idNumber,
                            issueDate: picked.issueDate,
                            issuePlace: picked.issuePlace,
                            noiManual: false,
                            address: picked.address,
                          });
                        }}
                        aria-label="Chọn từ kết quả OCR"
                        className="text-[10.5px] border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] rounded px-1.5 py-0.5 max-w-[170px] truncate cursor-pointer"
                      >
                        <option value="">— chọn lại từ OCR —</option>
                        {ocrPeople.map((op, oIdx) => (
                          <option key={oIdx} value={oIdx}>
                            {op.fullName} ({op.idNumber || 'không số'})
                          </option>
                        ))}
                      </select>
                    )}
                    {idx > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVisible = party.showOnDoc === false;
                            updateAt(idx, { ...party, showOnDoc: nextVisible });
                            onToast(
                              nextVisible
                                ? `Đã hiện Người #${idx + 1} trên văn bản`
                                : `Đã ẩn Người #${idx + 1} khỏi văn bản`
                            );
                          }}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-semibold rounded border cursor-pointer transition-colors whitespace-nowrap ${
                            party.showOnDoc === false
                              ? 'text-[#64748B] bg-[#F1F5F9] border-[#CBD5E1] hover:bg-[#E2E8F0]'
                              : 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4] hover:bg-[#CCFBF1]'
                          }`}
                          title={
                            party.showOnDoc === false
                              ? 'Bấm để hiện người này lên văn bản'
                              : 'Bấm để tạm ẩn người này khỏi văn bản'
                          }
                        >
                          {party.showOnDoc === false ? (
                            <>
                              <EyeOff className="w-3 h-3" />
                              Đang ẩn
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" />
                              Hiện trên văn bản
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            scanTargetIdxRef.current = idx;
                            fileRef.current?.click();
                          }}
                          className="text-[11px] text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                          title="Quét ảnh CCCD cho người này"
                        >
                          {isScanningIdx === idx ? 'Đang quét...' : 'Quét'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateList(safeList.filter((_, i) => i !== idx))}
                          className="p-0.5 text-[#DC2626] hover:bg-[#FEE2E2] rounded cursor-pointer"
                          title="Xóa người này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-[84px_1fr] gap-2">
                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Giới tính</span>
                  <select
                    value={party.gender}
                    onChange={(e) =>
                      updateAt(idx, { ...party, gender: e.target.value as 'Ông' | 'Bà' })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-[12.5px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="Ông">Ông</option>
                    <option value="Bà">Bà</option>
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Họ và tên</span>
                  <input
                    type="text"
                    value={party.fullName}
                    onChange={(e) =>
                      updateAt(idx, { ...party, fullName: e.target.value })
                    }
                    onBlur={(e) =>
                      updateAt(idx, { ...party, fullName: toTitleCaseVN(e.target.value) })
                    }
                    placeholder="Nguyễn Văn An"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] font-medium text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-[1fr_92px_1fr] gap-2">
                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Ngày sinh</span>
                  <input
                    type="text"
                    value={party.birthDate}
                    onChange={(e) =>
                      updateAt(idx, { ...party, birthDate: maskDateInput(e.target.value) })
                    }
                    placeholder="dd/mm/yyyy"
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Loại giấy</span>
                  <select
                    value={party.idType}
                    onChange={(e) =>
                      updateAt(idx, { ...party, idType: e.target.value as DocIdType })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-1.5 py-1.5 text-[11.5px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="CCCD">CCCD</option>
                    <option value="Căn cước">Căn cước</option>
                    <option value="CMTND">CMTND</option>
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Số giấy tờ</span>
                  <input
                    type="text"
                    value={party.idNumber}
                    onChange={(e) => updateAt(idx, { ...party, idNumber: e.target.value })}
                    placeholder="0250..."
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-[105px_1fr] gap-2">
                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Ngày cấp</span>
                  <input
                    type="text"
                    value={party.issueDate}
                    onChange={(e) => applyIssueDateChange(idx, e.target.value)}
                    placeholder="dd/mm/yyyy"
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-[#475569]">Nơi cấp (tự động)</span>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          updateAt(idx, { ...party, issuePlace: e.target.value, noiManual: true });
                        }
                      }}
                      aria-label="Chọn nhanh nơi cấp"
                      className="text-[10px] text-[#2563EB] bg-transparent border border-[#BFDBFE] rounded px-1 py-0 cursor-pointer max-w-[100px]"
                    >
                      <option value="">Chọn nhanh</option>
                      {ID_ISSUER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={party.issuePlace}
                    onChange={(e) =>
                      updateAt(idx, { ...party, issuePlace: e.target.value, noiManual: true })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <label className="block space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Địa chỉ thường trú</span>
                <input
                  type="text"
                  value={party.address}
                  onChange={(e) => updateAt(idx, { ...party, address: e.target.value })}
                  placeholder="Thôn/Khu, Xã/Phường, Tỉnh/TP"
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </label>

              {idx === 0 && (
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Số điện thoại</span>
                  <input
                    type="text"
                    value={party.phone}
                    onChange={(e) => updateAt(idx, { ...party, phone: e.target.value })}
                    placeholder="09xx..."
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px] font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              )}

              {showSpouseToggle && idx === 0 && (
                <div className="pt-1 border-t border-[#F1F5F9]">
                  <label className="inline-flex items-center gap-2 text-[11.5px] font-medium text-[#334155] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={party.hasSpouse}
                      onChange={(e) => updateAt(idx, { ...party, hasSpouse: e.target.checked })}
                      className="accent-[#2563EB] w-3.5 h-3.5"
                    />
                    Thêm vợ/chồng đồng sở hữu
                  </label>

                  {party.hasSpouse && (
                    <div className="mt-2 space-y-2 rounded-md bg-[#F8FAFC] p-2.5 border border-[#E2E8F0]">
                      <div className="grid grid-cols-[80px_1fr] gap-2">
                        <select
                          value={party.spouseGender}
                          onChange={(e) =>
                            updateAt(idx, { ...party, spouseGender: e.target.value as 'Ông' | 'Bà' })
                          }
                          className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px]"
                        >
                          <option value="Ông">Ông</option>
                          <option value="Bà">Bà</option>
                        </select>
                        <input
                          type="text"
                          value={party.spouseName}
                          onChange={(e) =>
                            updateAt(idx, { ...party, spouseName: e.target.value })
                          }
                          onBlur={(e) =>
                            updateAt(idx, { ...party, spouseName: toTitleCaseVN(e.target.value) })
                          }
                          placeholder="Họ tên vợ/chồng"
                          className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={party.spouseBirthDate}
                          onChange={(e) =>
                            updateAt(idx, { ...party, spouseBirthDate: maskDateInput(e.target.value) })
                          }
                          placeholder="dd/mm/yyyy"
                          className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px] font-mono tabular-nums"
                        />
                        <input
                          type="text"
                          value={party.spouseIdNumber}
                          onChange={(e) =>
                            updateAt(idx, { ...party, spouseIdNumber: e.target.value })
                          }
                          placeholder="Số CCCD"
                          className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px] font-mono tabular-nums"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              const nextNum = safeList.length + 1;
              onUpdateList([...safeList, { ...createEmptyParty('Ông'), showOnDoc: true }]);
              onToast(`Đã thêm Người #${nextNum} — đã hiện trên văn bản`);
            }}
            className="w-full inline-flex items-center justify-center gap-1 py-1.5 text-[11.5px] font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-dashed border-[#93C5FD] rounded-md cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm người (đồng sở hữu / đồng thừa kế)
          </button>
        </div>
      )}
    </section>
  );
};

interface MiniPoaFormProps {
  label: string;
  value: PoaPartyInfo;
  ocrPeople: PoaPartyInfo[];
  onChange: (next: PoaPartyInfo) => void;
}

const MiniPoaForm: React.FC<MiniPoaFormProps> = ({ label, value, ocrPeople, onChange }) => (
  <div className="space-y-2 rounded-md bg-[#F8FAFC] p-2.5 border border-[#E2E8F0]">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-bold text-[#1E293B]">{label}</span>
      {ocrPeople.length > 0 && (
        <select
          value=""
          onChange={(e) => {
            const p = ocrPeople[Number(e.target.value)];
            if (p) onChange({ ...p });
          }}
          className="text-[10px] border border-[#BFDBFE] bg-white text-[#1D4ED8] rounded px-1 py-0.5 max-w-[140px]"
        >
          <option value="">Chọn từ OCR</option>
          {ocrPeople.map((op, i) => (
            <option key={i} value={i}>
              {op.fullName}
            </option>
          ))}
        </select>
      )}
    </div>
    <div className="grid grid-cols-[74px_1fr] gap-1.5">
      <select
        value={value.gender}
        onChange={(e) => onChange({ ...value, gender: e.target.value as 'Ông' | 'Bà' })}
        className="rounded border border-[#CBD5E1] bg-white px-1.5 py-1 text-[12px]"
      >
        <option value="Ông">Ông</option>
        <option value="Bà">Bà</option>
      </select>
      <input
        type="text"
        value={value.fullName}
        onChange={(e) => onChange({ ...value, fullName: e.target.value })}
        placeholder="Họ và tên"
        className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px]"
      />
    </div>
    <div className="grid grid-cols-[1fr_82px_1fr] gap-1.5">
      <input
        type="text"
        value={value.birthDate}
        onChange={(e) => onChange({ ...value, birthDate: maskDateInput(e.target.value) })}
        placeholder="Ngày sinh"
        className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11.5px] font-mono tabular-nums"
      />
      <select
        value={value.idType}
        onChange={(e) => onChange({ ...value, idType: e.target.value as DocIdType })}
        className="rounded border border-[#CBD5E1] bg-white px-1 py-1 text-[11.5px]"
      >
        <option value="CCCD">CCCD</option>
        <option value="Căn cước">Căn cước</option>
        <option value="CMTND">CMTND</option>
      </select>
      <input
        type="text"
        value={value.idNumber}
        onChange={(e) => onChange({ ...value, idNumber: e.target.value })}
        placeholder="Số giấy tờ"
        className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11.5px] font-mono tabular-nums"
      />
    </div>
    <div className="grid grid-cols-[100px_1fr] gap-1.5">
      <input
        type="text"
        value={value.issueDate}
        onChange={(e) => {
          const nc = maskDateInput(e.target.value);
          const auto = autoIssuePlace(nc);
          onChange({
            ...value,
            issueDate: nc,
            ...(auto.noi ? { issuePlace: auto.noi, idType: auto.loai } : {}),
          });
        }}
        placeholder="Ngày cấp"
        className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11.5px] font-mono tabular-nums"
      />
      <input
        type="text"
        value={value.issuePlace}
        onChange={(e) => onChange({ ...value, issuePlace: e.target.value })}
        placeholder="Nơi cấp"
        className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11.5px]"
      />
    </div>
    <input
      type="text"
      value={value.address}
      onChange={(e) => onChange({ ...value, address: e.target.value })}
      placeholder="Địa chỉ thường trú"
      className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px]"
    />
  </div>
);

export const FormSidebar: React.FC<FormSidebarProps> = ({
  procedure,
  data,
  verifiedChecked,
  onVerifiedChange,
  onChange,
  onFillSample,
  onClearAll,
  onToast,
}) => {
  const [isScanningGcn, setIsScanningGcn] = useState(false);
  const [isBatchScanning, setIsBatchScanning] = useState(false);
  const [showSplitParcel, setShowSplitParcel] = useState(false);
  const gcnFileRef = useRef<HTMLInputElement>(null);
  const batchFileRef = useRef<HTMLInputElement>(null);

  const listA = data.partiesA?.length ? data.partiesA : [data.partyA];
  const listB = data.partiesB?.length ? data.partiesB : [data.partyB];
  const ocrPeople = data.ocrPeople || [];

  const warnings = useMemo(
    () => validateDossierForm(data, procedure.id),
    [data, procedure.id]
  );

  const updateParcel = <K extends keyof LandParcelInfo>(key: K, value: LandParcelInfo[K]) => {
    const nextParcel: LandParcelInfo = { ...data.parcel, [key]: value };
    if (key === 'parcelAddress' && typeof value === 'string') {
      const split = splitAddressVN(value);
      if (split.thon) nextParcel.thon = split.thon;
      if (split.xaTen) nextParcel.xaTen = split.xaTen;
      if (split.tinhTen) nextParcel.tinhTen = split.tinhTen;
    }
    onChange({ ...data, parcel: nextParcel });
  };

  const handleBatchScan = async (files: FileList) => {
    const picked = Array.from(files).slice(0, 3);
    if (!picked.length) return;
    setIsBatchScanning(true);
    try {
      const images = await Promise.all(picked.map((f) => compressImageForOcr(f)));
      const res = await fetch('/api/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images }),
      });
      const json = (await res.json()) as {
        people?: Partial<PoaPartyInfo>[];
        land?: Partial<LandParcelInfo>;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'Lỗi quét lô ảnh');

      const mergedPeople = mergeOcrPeople(ocrPeople, json.people || []);
      const d = json.land || {};
      const nextParcel: LandParcelInfo = {
        ...data.parcel,
        parcelNumber: d.parcelNumber || data.parcel.parcelNumber,
        mapSheetNumber: d.mapSheetNumber || data.parcel.mapSheetNumber,
        mapSheet2Cap: d.mapSheet2Cap || data.parcel.mapSheet2Cap,
        totalArea: d.totalArea || data.parcel.totalArea,
        residentialArea: d.residentialArea || data.parcel.residentialArea,
        gardenArea: d.gardenArea || data.parcel.gardenArea,
        landPurpose: d.landPurpose || data.parcel.landPurpose,
        landDuration: d.landDuration || data.parcel.landDuration,
        hanCln: d.hanCln || data.parcel.hanCln,
        landOrigin: d.landOrigin || data.parcel.landOrigin,
        parcelAddress: d.parcelAddress || data.parcel.parcelAddress,
        certSerial: d.certSerial || data.parcel.certSerial,
        certBookNumber: d.certBookNumber || data.parcel.certBookNumber,
        certIssueDate: d.certIssueDate || data.parcel.certIssueDate,
        certIssuer: d.certIssuer || data.parcel.certIssuer,
        attachedAssets: d.attachedAssets || data.parcel.attachedAssets,
        ghiChu: d.ghiChu || data.parcel.ghiChu,
        bienDong1: d.bienDong1 || data.parcel.bienDong1,
      };
      if (d.parcelAddress) {
        const sp = splitAddressVN(d.parcelAddress);
        if (sp.thon) nextParcel.thon = sp.thon;
        if (sp.xaTen) nextParcel.xaTen = sp.xaTen;
        if (sp.tinhTen) nextParcel.tinhTen = sp.tinhTen;
      }

      onChange({ ...data, ocrPeople: mergedPeople, parcel: nextParcel });
      onToast(
        `Đã quét ${picked.length} ảnh: nhận diện ${json.people?.length || 0} người${d.parcelNumber || d.certSerial ? ' & thông tin Sổ đỏ' : ''}`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi quét lô ảnh');
    } finally {
      setIsBatchScanning(false);
    }
  };

  const handleScanGcn = async (file: File) => {
    setIsScanningGcn(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('docKind', 'gcn');
      const res = await fetch('/api/read', { method: 'POST', body: fd });
      const json = (await res.json()) as { data?: Partial<LandParcelInfo>; error?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.error || 'Không đọc được ảnh Sổ đỏ (GCN)');
      }
      const d = json.data;
      const nextParcel: LandParcelInfo = {
        ...data.parcel,
        parcelNumber: d.parcelNumber || data.parcel.parcelNumber,
        mapSheetNumber: d.mapSheetNumber || data.parcel.mapSheetNumber,
        mapSheet2Cap: d.mapSheet2Cap || data.parcel.mapSheet2Cap,
        totalArea: d.totalArea || data.parcel.totalArea,
        residentialArea: d.residentialArea || data.parcel.residentialArea,
        gardenArea: d.gardenArea || data.parcel.gardenArea,
        landPurpose: d.landPurpose || data.parcel.landPurpose,
        landDuration: d.landDuration || data.parcel.landDuration,
        hanCln: d.hanCln || data.parcel.hanCln,
        landOrigin: d.landOrigin || data.parcel.landOrigin,
        parcelAddress: d.parcelAddress || data.parcel.parcelAddress,
        certSerial: d.certSerial || data.parcel.certSerial,
        certBookNumber: d.certBookNumber || data.parcel.certBookNumber,
        certIssueDate: d.certIssueDate || data.parcel.certIssueDate,
        certIssuer: d.certIssuer || data.parcel.certIssuer,
        attachedAssets: d.attachedAssets || data.parcel.attachedAssets,
        ghiChu: d.ghiChu || data.parcel.ghiChu,
        bienDong1: d.bienDong1 || data.parcel.bienDong1,
      };
      if (d.parcelAddress) {
        const sp = splitAddressVN(d.parcelAddress);
        if (sp.thon) nextParcel.thon = sp.thon;
        if (sp.xaTen) nextParcel.xaTen = sp.xaTen;
        if (sp.tinhTen) nextParcel.tinhTen = sp.tinhTen;
      }
      onChange({ ...data, parcel: nextParcel });
      onToast('Đã quét ảnh Sổ đỏ / Giấy chứng nhận thành công');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi quét ảnh Sổ đỏ');
    } finally {
      setIsScanningGcn(false);
    }
  };

  const areaWords = areaToVietnameseWords(data.parcel.totalArea);
  const priceWords = moneyToVietnameseWords(data.transferPrice);
  const priceDigits = Number(data.transferPrice.replace(/[^\d]/g, '')) || 0;
  const noiKyShort = shortenSigningPlace(data.noiKy || DEFAULT_SIGNING_PLACE);

  const vcInfo: PoaPartyInfo = data.vcInfo || {
    gender: data.vcRel === 'chồng' ? 'Ông' : 'Bà',
    fullName: '',
    birthDate: '',
    idType: 'CCCD',
    idNumber: '',
    issueDate: '',
    issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    address: '',
  };

  const poaA: PoaPartyInfo = data.poaA || {
    gender: listB[0].gender,
    fullName: listB[0].fullName,
    birthDate: listB[0].birthDate,
    idType: listB[0].idType,
    idNumber: listB[0].idNumber,
    issueDate: listB[0].issueDate,
    issuePlace: listB[0].issuePlace,
    address: listB[0].address,
  };

  const poaB: PoaPartyInfo = data.poaB || {
    gender: POA_B_PRESETS[0].gender,
    fullName: POA_B_PRESETS[0].fullName,
    birthDate: POA_B_PRESETS[0].birthDate,
    idType: POA_B_PRESETS[0].idType,
    idNumber: POA_B_PRESETS[0].idNumber,
    issueDate: POA_B_PRESETS[0].issueDate,
    issuePlace: POA_B_PRESETS[0].issuePlace,
    address: POA_B_PRESETS[0].address,
  };

  return (
    <aside className="no-print w-full lg:w-[416px] xl:w-[436px] shrink-0 bg-[#EEF1F5] border-r border-[#CBD5E1] flex flex-col lg:h-[calc(100vh-100px)]">
      {/* Sticky sub-header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border-b border-[#DCE2EA] shrink-0">
        <span className="text-[13px] font-semibold text-[#0F172A] whitespace-nowrap">
          Nhập liệu hồ sơ
        </span>
        <div className="flex items-center gap-1.5">
          <input
            ref={batchFileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleBatchScan(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            disabled={isBatchScanning}
            onClick={() => batchFileRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded hover:bg-[#CCFBF1] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            title="Chọn tối đa 3 ảnh CCCD/Sổ đỏ để AI nén và đọc cùng lúc (không lưu ảnh)"
          >
            {isBatchScanning ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Images className="w-3 h-3" />
            )}
            Quét 3 ảnh
          </button>
          <button
            type="button"
            onClick={onFillSample}
            className="px-2 py-1 text-[11px] font-medium text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded hover:bg-[#DBEAFE] transition-colors whitespace-nowrap cursor-pointer"
          >
            Mẫu
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="px-2 py-1 text-[11px] font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded hover:bg-[#FEE2E2] transition-colors whitespace-nowrap cursor-pointer"
          >
            Xóa
          </button>
        </div>
      </div>

      {/* Scrollable form sections */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* 1. General & Signing Info */}
        <section className="rounded-lg border border-[#DCE2EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[#EDF0F4] text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B]">
            <CalendarDays className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Thông tin ký & cơ quan tiếp nhận</span>
          </div>
          <div className="p-3.5 space-y-2.5">
            <div className="grid grid-cols-[1fr_52px_52px_68px] gap-1.5">
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Ngày lập</span>
                <input
                  type="date"
                  value={data.docDate}
                  onChange={(e) => {
                    const iso = e.target.value;
                    const parts = iso.split('-');
                    onChange({
                      ...data,
                      docDate: iso,
                      ...(parts.length === 3
                        ? { ngayKy: parts[2], thangKy: parts[1], namKy: parts[0] }
                        : {}),
                    });
                  }}
                  className="w-full rounded-md border border-[#CBD5E1] px-1.5 py-1.5 text-[11.5px] font-mono text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Ngày</span>
                <input
                  type="text"
                  value={data.ngayKy || ''}
                  onChange={(e) => onChange({ ...data, ngayKy: e.target.value.slice(0, 2) })}
                  placeholder="dd"
                  className="w-full rounded-md border border-[#CBD5E1] px-1.5 py-1.5 text-[12px] font-mono text-center tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Tháng</span>
                <input
                  type="text"
                  value={data.thangKy || ''}
                  onChange={(e) => onChange({ ...data, thangKy: e.target.value.slice(0, 2) })}
                  placeholder="mm"
                  className="w-full rounded-md border border-[#CBD5E1] px-1.5 py-1.5 text-[12px] font-mono text-center tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Năm</span>
                <input
                  type="text"
                  value={data.namKy || ''}
                  onChange={(e) => onChange({ ...data, namKy: e.target.value.slice(0, 4) })}
                  placeholder="yyyy"
                  className="w-full rounded-md border border-[#CBD5E1] px-1.5 py-1.5 text-[12px] font-mono text-center tabular-nums"
                />
              </label>
            </div>

            <label className="block space-y-0.5">
              <span className="text-[11px] font-medium text-[#475569]">
                Nơi ký (tự rút gọn trên đơn: <span className="font-semibold text-[#1D4ED8]">{noiKyShort || '—'}</span>)
              </span>
              <input
                type="text"
                value={data.noiKy ?? DEFAULT_SIGNING_PLACE}
                onChange={(e) =>
                  onChange({ ...data, noiKy: e.target.value, docPlace: e.target.value })
                }
                placeholder={DEFAULT_SIGNING_PLACE}
                className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-0.5">
              <span className="text-[11px] font-medium text-[#475569]">
                Cơ quan tiếp nhận (Kính gửi)
              </span>
              <input
                type="text"
                value={data.receivingAgency}
                onChange={(e) => onChange({ ...data, receivingAgency: e.target.value })}
                className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <div className="pt-2 border-t border-[#F1F5F9] space-y-2">
              <span className="text-[11px] font-semibold text-[#334155]">
                Thông tin chứng thực (Trang 2 Giấy ủy quyền)
              </span>
              <div className="grid grid-cols-[1fr_132px] gap-2">
                <label className="space-y-0.5">
                  <span className="text-[10.5px] font-medium text-[#475569]">VP Công chứng</span>
                  <input
                    type="text"
                    value={data.notaryOffice}
                    onChange={(e) => onChange({ ...data, notaryOffice: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-[11.5px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10.5px] font-medium text-[#475569]">Công chứng viên</span>
                  <input
                    type="text"
                    value={data.notaryOfficerName ?? 'Lý Thái Khôn'}
                    onChange={(e) => onChange({ ...data, notaryOfficerName: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-[11.5px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-[1fr_92px] gap-2">
                <label className="space-y-0.5">
                  <span className="text-[10.5px] font-medium text-[#475569]">Địa chỉ VPCC</span>
                  <input
                    type="text"
                    value={data.notaryAddress ?? 'Thôn Vĩnh Thịnh, xã Lập Thạch, tỉnh Phú Thọ'}
                    onChange={(e) => onChange({ ...data, notaryAddress: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-[11.5px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10.5px] font-medium text-[#475569]">Số chứng thực</span>
                  <input
                    type="text"
                    value={data.certAuthNumber || ''}
                    onChange={(e) => onChange({ ...data, certAuthNumber: e.target.value })}
                    placeholder="VD: 123"
                    className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-[11.5px] font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </div>
            </div>

            {/* Conditional fields by procedure */}
            {procedure.id === 'chuyen-nhuong' && (
              <div className="pt-2 border-t border-[#F1F5F9] space-y-1.5">
                <div className="grid grid-cols-[1fr_100px] gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">
                      Giá chuyển nhượng (VNĐ)
                    </span>
                    <input
                      type="text"
                      value={formatNumberVn(data.transferPrice)}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          transferPrice: e.target.value.replace(/[^\d]/g, ''),
                        })
                      }
                      placeholder="1.500.000.000"
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">Bên nộp thuế</span>
                    <select
                      value={data.taxPaymentParty}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          taxPaymentParty: e.target.value as 'Bên A' | 'Bên B',
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-[12px]"
                    >
                      <option value="Bên B">Bên B</option>
                      <option value="Bên A">Bên A</option>
                    </select>
                  </label>
                </div>
                {priceWords && (
                  <p className="text-[11px] text-[#475569] leading-[1.4]">
                    Bằng chữ: <span className="italic">{priceWords}</span>
                    {priceDigits > 0 && (
                      <>
                        {' '}· TNCN 2%: <span className="font-mono tabular-nums font-medium">{Math.round(priceDigits * 0.02).toLocaleString('de-DE')} đ</span>
                        {' '}· LPTB 0,5%: <span className="font-mono tabular-nums font-medium">{Math.round(priceDigits * 0.005).toLocaleString('de-DE')} đ</span>
                      </>
                    )}
                  </p>
                )}
              </div>
            )}

            {procedure.id === 'thua-ke' && (
              <div className="pt-2 border-t border-[#F1F5F9] space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">Ngày mất</span>
                    <input
                      type="text"
                      value={data.deathDate}
                      onChange={(e) =>
                        onChange({ ...data, deathDate: maskDateInput(e.target.value) })
                      }
                      placeholder="dd/mm/yyyy"
                      className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">Số Trích lục/GCT</span>
                    <input
                      type="text"
                      value={data.deathCertNumber}
                      onChange={(e) => onChange({ ...data, deathCertNumber: e.target.value })}
                      placeholder="08/2019/TLKT-BS"
                      className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">Ngày cấp TLKT</span>
                    <input
                      type="text"
                      value={data.deathCertDate}
                      onChange={(e) =>
                        onChange({ ...data, deathCertDate: maskDateInput(e.target.value) })
                      }
                      placeholder="dd/mm/yyyy"
                      className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">Phần di sản để lại</span>
                    <input
                      type="text"
                      value={data.inheritanceShare ?? ''}
                      onChange={(e) => onChange({ ...data, inheritanceShare: e.target.value })}
                      placeholder="VD: 1/5 (một phần năm)"
                      className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px]"
                    />
                  </label>
                </div>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Nơi cấp Trích lục khai tử</span>
                  <input
                    type="text"
                    value={data.deathCertIssuer}
                    onChange={(e) => onChange({ ...data, deathCertIssuer: e.target.value })}
                    placeholder="VD: UBND xã Đôn Nhân, tỉnh Vĩnh Phúc"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Nơi chết</span>
                  <input
                    type="text"
                    value={data.deathPlace ?? ''}
                    onChange={(e) => onChange({ ...data, deathPlace: e.target.value })}
                    placeholder="VD: Thôn Trung Kiên, xã Hải Lựu, tỉnh Phú Thọ"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Ghi chú tờ bản đồ (nếu có)</span>
                  <input
                    type="text"
                    value={data.mapSheetNote ?? ''}
                    onChange={(e) => onChange({ ...data, mapSheetNote: e.target.value })}
                    placeholder="VD: bản đồ 299"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Thành viên hộ tại thời điểm cấp GCN
                  </span>
                  <textarea
                    rows={2}
                    value={data.householdMembers ?? ''}
                    onChange={(e) => onChange({ ...data, householdMembers: e.target.value })}
                    placeholder="VD: 06 (sáu) thành viên gồm: Ông ..., bà ..."
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Bố đẻ người để lại di sản</span>
                  <input
                    type="text"
                    value={data.deceasedFatherInfo ?? ''}
                    onChange={(e) => onChange({ ...data, deceasedFatherInfo: e.target.value })}
                    placeholder="VD: ông Đỗ Văn Vụ, sinh năm 1932 - mất năm 2014"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Mẹ đẻ người để lại di sản</span>
                  <input
                    type="text"
                    value={data.deceasedMotherInfo ?? ''}
                    onChange={(e) => onChange({ ...data, deceasedMotherInfo: e.target.value })}
                    placeholder="VD: bà Đỗ Thị Bùi, sinh năm 1934 - mất năm 2017"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Vợ/chồng người để lại di sản (ghi chú ly hôn nếu có)
                  </span>
                  <textarea
                    rows={2}
                    value={data.deceasedSpouseInfo ?? ''}
                    onChange={(e) => onChange({ ...data, deceasedSpouseInfo: e.target.value })}
                    placeholder="VD: bà Nguyễn Thị Sơn (Đã ly hôn theo bản án số...)"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Số lượng &amp; danh sách các con</span>
                  <input
                    type="text"
                    value={data.childrenSummary ?? ''}
                    onChange={(e) => onChange({ ...data, childrenSummary: e.target.value })}
                    placeholder="Để trống sẽ tự động liệt kê theo danh sách đồng thừa kế"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">
                      Quan hệ hàng thừa kế (mặc định)
                    </span>
                    <input
                      type="text"
                      value={data.heirRelationshipNote ?? 'con đẻ'}
                      onChange={(e) => onChange({ ...data, heirRelationshipNote: e.target.value })}
                      placeholder="con đẻ"
                      className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px]"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">
                      Người nhận di sản cuối cùng
                    </span>
                    <select
                      value={Math.min(data.mainHeirIndex ?? 0, Math.max(0, listB.length - 1))}
                      onChange={(e) =>
                        onChange({ ...data, mainHeirIndex: Number(e.target.value) })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-[12px]"
                    >
                      {listB.map((p, idx) => (
                        <option key={idx} value={idx}>
                          {idx + 1}. {p.fullName.trim() || `Người thừa kế #${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">
                      Ngày lập tờ khai thuế (để trống = trùng ngày VB)
                    </span>
                    <input
                      type="date"
                      value={data.taxDocDate ?? ''}
                      onChange={(e) => onChange({ ...data, taxDocDate: e.target.value })}
                      className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px]"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">
                      Mã loại đất PNN/LPTB
                    </span>
                    <input
                      type="text"
                      value={data.pnnLandCode ?? ''}
                      onChange={(e) => onChange({ ...data, pnnLandCode: e.target.value })}
                      placeholder="VD: ONT + CLN"
                      className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px]"
                    />
                  </label>
                </div>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Cơ quan thuế (Mẫu 01/MGTH)
                  </span>
                  <input
                    type="text"
                    value={data.taxAgency ?? ''}
                    onChange={(e) => onChange({ ...data, taxAgency: e.target.value })}
                    placeholder="Mặc định: Thuế cơ sở 11 tỉnh ..."
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Quan hệ nhân thân / ghi chú miễn thuế
                  </span>
                  <input
                    type="text"
                    value={data.taxExemptNote}
                    onChange={(e) => onChange({ ...data, taxExemptNote: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
              </div>
            )}
          </div>
        </section>

        {/* 2. Party A (Multi-owner) */}
        <PartyListBlock
          title={procedure.partyALabel}
          icon={<UserRound className="w-3.5 h-3.5 text-[#334155]" />}
          list={listA}
          ocrPeople={ocrPeople}
          sampleQr={procedure.sampleQrA}
          placeholderQr="Đặt chuột vào đây & bấm máy quét mã QR trên CCCD..."
          showSpouseToggle={procedure.id !== 'thua-ke'}
          onUpdateList={(partiesA) => onChange({ ...data, partiesA, partyA: partiesA[0] })}
          onToast={onToast}
        />

        {/* 3. Party B (Multi-owner) */}
        <PartyListBlock
          title={procedure.partyBLabel}
          icon={<UsersRound className="w-3.5 h-3.5 text-[#334155]" />}
          list={listB}
          ocrPeople={ocrPeople}
          sampleQr={procedure.sampleQrB}
          placeholderQr="Đặt chuột vào đây & quét QR CCCD Bên B..."
          onUpdateList={(partiesB) => onChange({ ...data, partiesB, partyB: partiesB[0] })}
          onToast={onToast}
        />

        {/* 3a. Quan hệ giữa các người thừa kế (Thừa kế) */}
        {procedure.id === 'thua-ke' && (() => {
          const CO_HEIR_PRESETS = [
            'anh chị em ruột của nhau',
            'anh em ruột của nhau',
            'chị em ruột của nhau',
            'vợ/chồng và các con ruột',
            'mẹ con, anh chị em ruột của nhau',
            'cha con, anh chị em ruột của nhau',
            'bố mẹ và các con ruột',
          ];
          const REL_TO_DECEASED_OPTIONS = [
            'con đẻ',
            'con nuôi',
            'vợ',
            'chồng',
            'bố đẻ',
            'mẹ đẻ',
            'bố nuôi',
            'mẹ nuôi',
            'anh ruột',
            'chị ruột',
            'em ruột',
          ];
          const REL_TO_MAIN_OPTIONS = [
            'anh ruột',
            'chị ruột',
            'em ruột',
            'em trai',
            'em gái',
            'anh trai',
            'chị gái',
            'mẹ đẻ',
            'bố đẻ',
            'vợ',
            'chồng',
            'con đẻ',
          ];
          const safeMainIdx = Math.min(data.mainHeirIndex ?? 0, Math.max(0, listB.length - 1));
          const mainHeirItem = listB[safeMainIdx] || listB[0];
          const mainHeirNameDisplay =
            mainHeirItem?.fullName?.trim() || `Người thừa kế #${safeMainIdx + 1}`;
          const curGeneral = data.coHeirsRelationship ?? '';
          const matchedPreset = CO_HEIR_PRESETS.find((p) => p === curGeneral.trim());

          const updateHeirField = (idx: number, patch: Partial<PartyInfo>) => {
            const nextList = listB.map((item, i) => (i === idx ? { ...item, ...patch } : item));
            onChange({ ...data, partiesB: nextList, partyB: nextList[0] });
          };

          return (
            <section className="rounded-lg border border-[#DCE2EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[#EDF0F4] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B]">
                  <UsersRound className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Quan hệ giữa các thừa kế</span>
                </div>
                <span className="text-[10.5px] font-medium text-[#64748B]">
                  {listB.length} người
                </span>
              </div>
              <div className="p-3.5 space-y-2.5">
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Chọn nhanh quan hệ chung giữa các đồng thừa kế
                  </span>
                  <select
                    value={matchedPreset ? matchedPreset : curGeneral.trim() ? 'custom' : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== 'custom') {
                        onChange({ ...data, coHeirsRelationship: val });
                      }
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px]"
                  >
                    <option value="">-- Chưa chọn / tự nhập --</option>
                    {CO_HEIR_PRESETS.map((p) => (
                      <option key={p} value={p}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                    <option value="custom">Khác (tự nhập bên dưới)</option>
                  </select>
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Quan hệ chung (hiển thị trên VB phân chia &amp; miễn thuế)
                  </span>
                  <input
                    type="text"
                    value={curGeneral}
                    onChange={(e) => onChange({ ...data, coHeirsRelationship: e.target.value })}
                    placeholder="VD: anh chị em ruột của nhau"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>

                <datalist id="heir-rel-deceased-list">
                  {REL_TO_DECEASED_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} />
                  ))}
                </datalist>
                <datalist id="heir-rel-main-list">
                  {REL_TO_MAIN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} />
                  ))}
                </datalist>

                <div className="space-y-2 pt-1 border-t border-[#F1F5F9]">
                  <span className="block text-[11px] font-semibold text-[#334155]">
                    Chi tiết từng người thừa kế
                  </span>
                  {listB.map((heir, idx) => {
                    const isMain = idx === safeMainIdx;
                    return (
                      <div
                        key={idx}
                        className={`rounded-md border p-2.5 space-y-2 ${
                          isMain
                            ? 'border-[#BFDBFE] bg-[#EFF6FF]/60'
                            : 'border-[#E2E8F0] bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11.5px] font-semibold text-[#0F172A] truncate">
                            {idx + 1}. {heir.fullName.trim() || `Người thừa kế #${idx + 1}`}
                          </span>
                          {isMain ? (
                            <span className="shrink-0 rounded bg-[#DBEAFE] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                              Nhận cuối cùng
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onChange({ ...data, mainHeirIndex: idx })}
                              className="shrink-0 text-[10.5px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                            >
                              Đặt nhận chính
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-[1fr_68px] gap-2">
                          <label className="space-y-0.5">
                            <span className="text-[10.5px] font-medium text-[#475569]">
                              Với người để lại di sản
                            </span>
                            <input
                              type="text"
                              list="heir-rel-deceased-list"
                              value={heir.heirRelation ?? ''}
                              onChange={(e) =>
                                updateHeirField(idx, { heirRelation: e.target.value })
                              }
                              placeholder={data.heirRelationshipNote || 'con đẻ'}
                              className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11.5px]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10.5px] font-medium text-[#475569]">
                              Hàng TK
                            </span>
                            <select
                              value={heir.heirOrder ?? '1'}
                              onChange={(e) =>
                                updateHeirField(idx, { heirOrder: e.target.value })
                              }
                              className="w-full rounded border border-[#CBD5E1] bg-white px-1.5 py-1 text-[11.5px]"
                            >
                              <option value="1">1</option>
                              <option value="2">2</option>
                              <option value="3">3</option>
                            </select>
                          </label>
                        </div>
                        {!isMain && (
                          <label className="block space-y-0.5">
                            <span className="text-[10.5px] font-medium text-[#475569]">
                              Là gì của <strong className="text-[#1E293B]">{mainHeirNameDisplay}</strong> (người nhận)
                            </span>
                            <input
                              type="text"
                              list="heir-rel-main-list"
                              value={heir.heirRelationToMain ?? ''}
                              onChange={(e) =>
                                updateHeirField(idx, { heirRelationToMain: e.target.value })
                              }
                              placeholder="VD: anh ruột, chị ruột, em ruột, mẹ đẻ..."
                              className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11.5px]"
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })()}

        {/* 3b. Quan hệ giữa Bên tặng cho và Bên nhận tặng cho (Tặng cho) */}
        {procedure.id === 'tang-cho' && (() => {
          const GIFT_REL_PRESETS = [
            { label: 'Chồng với vợ', a: 'chồng', b: 'vợ' },
            { label: 'Vợ với chồng', a: 'vợ', b: 'chồng' },
            { label: 'Cha đẻ với con đẻ', a: 'cha đẻ', b: 'con đẻ' },
            { label: 'Mẹ đẻ với con đẻ', a: 'mẹ đẻ', b: 'con đẻ' },
            { label: 'Cha mẹ với con', a: 'cha mẹ', b: 'con' },
            { label: 'Ông/bà nội với cháu nội', a: 'ông/bà nội', b: 'cháu nội' },
            { label: 'Ông/bà ngoại với cháu ngoại', a: 'ông/bà ngoại', b: 'cháu ngoại' },
            { label: 'Anh/chị ruột với em ruột', a: 'anh/chị ruột', b: 'em ruột' },
          ];
          const curRelA =
            data.relAtoB !== undefined
              ? data.relAtoB
              : (() => {
                  const r = (data.relationship || '').trim();
                  const m = r.match(/^(.+?)\s+với\s+(.+)$/i);
                  if (m) return m[1].trim().toLowerCase();
                  if (/^vợ\s*chồng$|^chồng\s*vợ$/i.test(r)) return listA[0]?.gender === 'Ông' ? 'chồng' : 'vợ';
                  return r.toLowerCase();
                })();
          const curRelB =
            data.relBtoA !== undefined
              ? data.relBtoA
              : (() => {
                  const r = (data.relationship || '').trim();
                  const m = r.match(/^(.+?)\s+với\s+(.+)$/i);
                  if (m) return m[2].trim().toLowerCase();
                  if (/^vợ\s*chồng$|^chồng\s*vợ$/i.test(r)) return listA[0]?.gender === 'Ông' ? 'vợ' : 'chồng';
                  return r.toLowerCase();
                })();
          const matchedPreset = GIFT_REL_PRESETS.find(
            (p) => p.a === curRelA.trim().toLowerCase() && p.b === curRelB.trim().toLowerCase()
          );
          return (
            <section className="rounded-lg border border-[#DCE2EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[#EDF0F4] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B]">
                  <UsersRound className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Quan hệ Bên tặng cho &amp; Bên nhận tặng cho</span>
                </div>
              </div>
              <div className="p-3.5 space-y-2.5">
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Chọn nhanh quan hệ</span>
                  <select
                    value={matchedPreset ? matchedPreset.label : 'custom'}
                    onChange={(e) => {
                      const picked = GIFT_REL_PRESETS.find((p) => p.label === e.target.value);
                      if (picked) {
                        onChange({
                          ...data,
                          relAtoB: picked.a,
                          relBtoA: picked.b,
                          relationship: picked.label,
                        });
                      }
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px]"
                  >
                    {GIFT_REL_PRESETS.map((p) => (
                      <option key={p.label} value={p.label}>
                        {p.label}
                      </option>
                    ))}
                    <option value="custom">Khác (tự nhập bên dưới)</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">
                      Bên A là … của Bên B
                    </span>
                    <input
                      type="text"
                      value={curRelA}
                      onChange={(e) => {
                        const nextA = e.target.value;
                        onChange({
                          ...data,
                          relAtoB: nextA,
                          relationship: `${nextA.trim()} với ${curRelB.trim()}`.trim(),
                        });
                      }}
                      placeholder="VD: chồng / cha đẻ"
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[11px] font-medium text-[#475569]">
                      Bên B là … của Bên A
                    </span>
                    <input
                      type="text"
                      value={curRelB}
                      onChange={(e) => {
                        const nextB = e.target.value;
                        onChange({
                          ...data,
                          relBtoA: nextB,
                          relationship: `${curRelA.trim()} với ${nextB.trim()}`.trim(),
                        });
                      }}
                      placeholder="VD: vợ / con đẻ"
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                    />
                  </label>
                </div>
                <label className="block space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Ghi chú miễn thuế TNCN / LPTB
                  </span>
                  <input
                    type="text"
                    value={data.taxExemptNote}
                    onChange={(e) => onChange({ ...data, taxExemptNote: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
                  />
                </label>
              </div>
            </section>
          );
        })()}

        {/* 4. Land Parcel & GCN */}
        <section className="rounded-lg border border-[#DCE2EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#EDF0F4]">
            <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B] min-w-0">
              <MapPin className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
              <span className="truncate">Thông tin thửa đất & GCN</span>
            </div>
            <div className="shrink-0">
              <input
                ref={gcnFileRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    void handleScanGcn(f);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                disabled={isScanningGcn}
                onClick={() => gcnFileRef.current?.click()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:text-[#115E59] disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {isScanningGcn ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Camera className="w-3 h-3" />
                )}
                Quét Sổ đỏ
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-2.5">
            <div className="grid grid-cols-4 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Thửa số</span>
                <input
                  type="text"
                  value={data.parcel.parcelNumber}
                  onChange={(e) => updateParcel('parcelNumber', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Tờ BĐ</span>
                <input
                  type="text"
                  value={data.parcel.mapSheetNumber}
                  onChange={(e) => updateParcel('mapSheetNumber', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Tờ 2 cấp</span>
                <input
                  type="text"
                  value={data.parcel.mapSheet2Cap || ''}
                  onChange={(e) => updateParcel('mapSheet2Cap', e.target.value)}
                  placeholder="12"
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Tổng DT</span>
                <input
                  type="text"
                  value={data.parcel.totalArea}
                  onChange={(e) => updateParcel('totalArea', e.target.value)}
                  placeholder="150,0"
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
            </div>
            {areaWords && (
              <p className="text-[11px] text-[#1D4ED8] italic leading-[1.35]">
                Đọc thành chữ: {areaWords}
              </p>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Đất ở (ONT)</span>
                <input
                  type="text"
                  value={data.parcel.residentialArea}
                  onChange={(e) => updateParcel('residentialArea', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Đất CLN</span>
                <input
                  type="text"
                  value={data.parcel.gardenArea}
                  onChange={(e) => updateParcel('gardenArea', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Hạn CLN</span>
                <input
                  type="text"
                  value={data.parcel.hanCln || ''}
                  onChange={(e) => updateParcel('hanCln', e.target.value)}
                  placeholder="15/10/2063"
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[11.5px] font-mono tabular-nums"
                />
              </label>
            </div>

            <label className="block space-y-0.5">
              <span className="text-[11px] font-medium text-[#475569]">Địa chỉ thửa đất</span>
              <input
                type="text"
                value={data.parcel.parcelAddress}
                onChange={(e) => updateParcel('parcelAddress', e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-[12px]"
              />
            </label>

            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Thôn/Khu</span>
                <input
                  type="text"
                  value={data.parcel.thon || ''}
                  onChange={(e) => updateParcel('thon', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-[11.5px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Xã/Phường</span>
                <input
                  type="text"
                  value={data.parcel.xaTen || ''}
                  onChange={(e) => updateParcel('xaTen', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-[11.5px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] font-medium text-[#475569]">Tỉnh/TP</span>
                <input
                  type="text"
                  value={data.parcel.tinhTen || ''}
                  onChange={(e) => updateParcel('tinhTen', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-[11.5px]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Số phát hành GCN</span>
                <input
                  type="text"
                  value={data.parcel.certSerial}
                  onChange={(e) => updateParcel('certSerial', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Số vào sổ GCN</span>
                <input
                  type="text"
                  value={data.parcel.certBookNumber}
                  onChange={(e) => updateParcel('certBookNumber', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Ngày cấp GCN</span>
                <input
                  type="text"
                  value={data.parcel.certIssueDate}
                  onChange={(e) => updateParcel('certIssueDate', maskDateInput(e.target.value))}
                  placeholder="dd/mm/yyyy"
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[12px] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Nơi cấp / Cơ quan cấp GCN</span>
                <input
                  type="text"
                  value={data.parcel.certIssuer}
                  onChange={(e) => updateParcel('certIssuer', e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2 py-1.5 text-[11.5px]"
                />
              </label>
            </div>

            {/* Tên đứng tên trên sổ GCN */}
            <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#334155]">
                  Tên đứng tên trên sổ (GCN)
                </span>
                <select
                  value={data.parcel.certOwnerType || 'single'}
                  onChange={(e) => {
                    const nextType = e.target.value as 'single' | 'couple' | 'household' | 'custom';
                    updateParcel('certOwnerType', nextType);
                  }}
                  className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11.5px] font-medium text-[#0F172A] focus:outline-none focus:border-[#2563EB] cursor-pointer"
                >
                  <option value="single">Cá nhân Bên A</option>
                  <option value="couple">2 vợ chồng Bên A</option>
                  <option value="household">Hộ ông / Hộ bà (Bên A)</option>
                  <option value="custom">Tự nhập khác</option>
                </select>
              </div>
              {data.parcel.certOwnerType === 'custom' ? (
                <input
                  type="text"
                  value={data.parcel.certOwnerName || ''}
                  onChange={(e) => updateParcel('certOwnerName', e.target.value)}
                  placeholder="VD: hộ bà Nguyễn Thị Bình"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              ) : (
                <p className="text-[11.5px] text-[#1D4ED8] leading-[1.35]">
                  Hiển thị trên văn bản:{' '}
                  <span className="font-semibold">
                    {buildCertOwnerName(data.parcel, listA) || '—'}
                  </span>
                </p>
              )}
              {data.parcel.certOwnerType === 'couple' &&
                !listA.slice(1).some((p) => p.showOnDoc !== false && p.fullName.trim()) &&
                !(listA[0]?.hasSpouse && listA[0]?.spouseName.trim()) && (
                  <p className="text-[10.5px] text-[#B45309] leading-[1.3]">
                    Mẹo: Hãy thêm Người #2 hoặc tích “Thêm vợ/chồng đồng sở hữu” ở mục Bên A để tự ghép đủ tên 2 vợ chồng.
                  </p>
                )}
            </div>

            {/* VN-2000 Radio Toggle */}
            <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-2 space-y-1">
              <span className="text-[11px] font-semibold text-[#334155]">Hệ tọa độ bìa (VN-2000)</span>
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-1.5 text-[11.5px] text-[#0F172A] cursor-pointer">
                  <input
                    type="radio"
                    name="vn2000_mode"
                    checked={(data.vn2000Mode || 'vn2000') === 'vn2000'}
                    onChange={() => onChange({ ...data, vn2000Mode: 'vn2000' })}
                    className="accent-[#0F766E]"
                  />
                  Bìa đã VN-2000
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11.5px] text-[#0F172A] cursor-pointer">
                  <input
                    type="radio"
                    name="vn2000_mode"
                    checked={data.vn2000Mode === 'chua_vn2000'}
                    onChange={() => onChange({ ...data, vn2000Mode: 'chua_vn2000' })}
                    className="accent-[#D97706]"
                  />
                  Bìa chưa VN-2000
                </label>
              </div>
            </div>

            {/* Collapsible Split Parcel / Notes */}
            <button
              type="button"
              onClick={() => setShowSplitParcel((v) => !v)}
              className="flex items-center justify-between w-full text-[11px] font-semibold text-[#475569] hover:text-[#0F172A] pt-1 border-t border-[#F1F5F9] cursor-pointer"
            >
              <span>Tách thửa / Ghi chú nguồn / Biến động</span>
              {showSplitParcel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showSplitParcel && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-4 gap-1.5">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-[#475569]">Thửa gốc</span>
                    <input
                      type="text"
                      value={data.parcel.thuaGoc || ''}
                      onChange={(e) => updateParcel('thuaGoc', e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-1.5 py-1 text-[11.5px] font-mono"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-[#475569]">DT gốc</span>
                    <input
                      type="text"
                      value={data.parcel.dtGoc || ''}
                      onChange={(e) => updateParcel('dtGoc', e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-1.5 py-1 text-[11.5px] font-mono"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-[#475569]">ONT gốc</span>
                    <input
                      type="text"
                      value={data.parcel.ontGoc || ''}
                      onChange={(e) => updateParcel('ontGoc', e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-1.5 py-1 text-[11.5px] font-mono"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-[#475569]">CLN gốc</span>
                    <input
                      type="text"
                      value={data.parcel.clnGoc || ''}
                      onChange={(e) => updateParcel('clnGoc', e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-1.5 py-1 text-[11.5px] font-mono"
                    />
                  </label>
                </div>
                <label className="block space-y-0.5">
                  <span className="text-[10.5px] text-[#475569]">Câu mô tả tách thửa</span>
                  <textarea
                    rows={2}
                    value={data.parcel.tachThua || ''}
                    onChange={(e) => updateParcel('tachThua', e.target.value)}
                    placeholder="VD: Tách từ thửa đất số ... theo trích đo ngày ..."
                    className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[11.5px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[10.5px] text-[#475569]">Ghi chú nguồn cấp đổi (bỏ trống sẽ tự ẩn dòng)</span>
                  <input
                    type="text"
                    value={data.parcel.ghiChu || ''}
                    onChange={(e) => updateParcel('ghiChu', e.target.value)}
                    className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[11.5px]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[10.5px] text-[#475569]">Biến động sau khi cấp GCN (bỏ trống sẽ tự ẩn dòng)</span>
                  <input
                    type="text"
                    value={data.parcel.bienDong1 || ''}
                    onChange={(e) => updateParcel('bienDong1', e.target.value)}
                    className="w-full rounded border border-[#CBD5E1] px-2 py-1 text-[11.5px]"
                  />
                </label>
              </div>
            )}
          </div>
        </section>

        {/* 5. Optional Văn bản cam kết tài sản riêng */}
        <section className="rounded-lg border border-[#DCE2EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(data.hasCamKet)}
                onChange={(e) => onChange({ ...data, hasCamKet: e.target.checked })}
                className="accent-[#2563EB] w-3.5 h-3.5"
              />
              <span>Văn bản cam kết tài sản riêng</span>
            </label>
            <span className="text-[10.5px] text-[#64748B]">Tùy chọn</span>
          </div>
          {data.hasCamKet && (
            <div className="px-3.5 pb-3.5 pt-2 border-t border-[#EDF0F4] space-y-2">
              <label className="block space-y-0.5">
                <span className="text-[11px] font-medium text-[#475569]">Người cam kết là</span>
                <select
                  value={data.vcRel || 'vợ'}
                  onChange={(e) => {
                    const rel = e.target.value === 'chồng' ? 'chồng' : 'vợ';
                    onChange({
                      ...data,
                      vcRel: rel,
                      vcInfo: { ...vcInfo, gender: rel === 'chồng' ? 'Ông' : 'Bà' },
                    });
                  }}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-[12px]"
                >
                  <option value="vợ">Vợ của người nhận</option>
                  <option value="chồng">Chồng của người nhận</option>
                </select>
              </label>
              <MiniPoaForm
                label={`Thông tin ${data.vcRel === 'chồng' ? 'chồng' : 'vợ'}`}
                value={vcInfo}
                ocrPeople={ocrPeople}
                onChange={(next) => onChange({ ...data, vcInfo: next })}
              />
            </div>
          )}
        </section>

        {/* 6. Optional Giấy ủy quyền + 2 Presets */}
        <section className="rounded-lg border border-[#DCE2EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(data.hasPoa)}
                onChange={(e) => onChange({ ...data, hasPoa: e.target.checked })}
                className="accent-[#2563EB] w-3.5 h-3.5"
              />
              <UserCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Giấy ủy quyền nộp hồ sơ</span>
            </label>
            <span className="text-[10.5px] text-[#64748B]">Tùy chọn</span>
          </div>

          {data.hasPoa && (
            <div className="px-3.5 pb-3.5 pt-2 border-t border-[#EDF0F4] space-y-2.5">
              <div className="grid grid-cols-1 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Bên nhận ủy quyền có sẵn</span>
                  <select
                    value={data.poaPreset || 'hanh'}
                    onChange={(e) => {
                      const presetId = e.target.value === 'trung' ? 'trung' : 'hanh';
                      const preset = POA_B_PRESETS.find((p) => p.id === presetId) ?? POA_B_PRESETS[0];
                      onChange({
                        ...data,
                        poaPreset: presetId,
                        poaB: {
                          gender: preset.gender,
                          fullName: preset.fullName,
                          birthDate: preset.birthDate,
                          idType: preset.idType,
                          idNumber: preset.idNumber,
                          issueDate: preset.issueDate,
                          issuePlace: preset.issuePlace,
                          address: preset.address,
                        },
                      });
                      onToast(`Đã áp dụng Bên nhận ủy quyền: ${preset.fullName}`);
                    }}
                    className="w-full rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-1.5 text-[12px] font-medium text-[#1E3A8A]"
                  >
                    {POA_B_PRESETS.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-0.5">
                  <span className="text-[11px] font-medium text-[#475569]">Phạm vi bên ủy quyền</span>
                  <select
                    value={data.poaParty || 'both'}
                    onChange={(e) =>
                      onChange({ ...data, poaParty: e.target.value as 'a' | 'b' | 'both' })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-[12px]"
                  >
                    <option value="both">Cả Bên A và Bên B</option>
                    <option value="a">Chỉ Bên A</option>
                    <option value="b">Chỉ Bên B</option>
                  </select>
                </label>
              </div>

              <MiniPoaForm
                label="Bên ủy quyền (trên Giấy ủy quyền)"
                value={poaA}
                ocrPeople={ocrPeople}
                onChange={(next) => onChange({ ...data, poaA: next })}
              />

              <MiniPoaForm
                label="Bên nhận ủy quyền (Bên B - GUQ)"
                value={poaB}
                ocrPeople={ocrPeople}
                onChange={(next) => onChange({ ...data, poaB: next })}
              />
            </div>
          )}
        </section>

        {/* 7. Live Validation & Verification Checkbox */}
        <section className="rounded-lg border border-[#DCE2EA] bg-white p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.02em] text-[#1E293B]">
              {warnings.length > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
              )}
              Kiểm tra hồ sơ ({warnings.length})
            </span>
          </div>

          {warnings.length === 0 ? (
            <p className="text-[11.5px] text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] rounded px-2.5 py-1.5">
              Các trường bắt buộc, CCCD, ngày tháng và diện tích đều hợp lệ.
            </p>
          ) : (
            <ul className="space-y-1 max-h-36 overflow-y-auto">
              {warnings.map((w, idx) => (
                <li
                  key={idx}
                  className={`text-[11px] rounded px-2 py-1 border leading-[1.35] ${
                    w.severity === 'error'
                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                      : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                  }`}
                >
                  {w.message}
                </li>
              ))}
            </ul>
          )}

          <label className="flex items-start gap-2 text-[11.5px] text-[#334155] pt-1 border-t border-[#F1F5F9] cursor-pointer leading-[1.35]">
            <input
              type="checkbox"
              checked={verifiedChecked}
              onChange={(e) => onVerifiedChange(e.target.checked)}
              className="accent-[#15803D] w-3.5 h-3.5 mt-0.5 shrink-0"
            />
            <span>Tôi đã kiểm tra đúng bên bán, bên mua và mọi thông tin với giấy tờ gốc</span>
          </label>
        </section>
      </div>
    </aside>
  );
};
