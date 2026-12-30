import type { ProcedureFormData, ProcedureId } from '../types/procedure';

export interface ParsedCccd {
  idType: 'CCCD' | 'Căn cước' | 'CMTND';
  idNumber: string;
  oldIdNumber: string;
  fullName: string;
  birthDate: string;
  gender: 'Ông' | 'Bà';
  address: string;
  issueDate: string;
  issuePlace: string;
}

export interface ParsedDmy {
  d: number;
  mo: number;
  y: number;
  norm: string;
}

export function parseDMY(raw: string): ParsedDmy | null {
  const m = String(raw || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return {
    d,
    mo,
    y,
    norm: `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${y}`,
  };
}

/**
 * Automatically determine ID type & issuing authority based on issue date:
 * - >= 01/07/2024: Căn cước / Bộ Công an
 * - >= 10/10/2018: CCCD / Cục Cảnh sát quản lý hành chính về trật tự xã hội
 * - Earlier: CCCD / Cục Cảnh sát đăng ký, quản lý cư trú và dữ liệu quốc gia về dân cư
 */
export function autoIssuePlace(ncStr: string): { loai: 'CCCD' | 'Căn cước'; noi: string } {
  const p = parseDMY(ncStr);
  if (!p) return { loai: 'CCCD', noi: '' };
  const val = p.y * 10000 + p.mo * 100 + p.d;
  if (val >= 20240701) {
    return { loai: 'Căn cước', noi: 'Bộ Công an' };
  }
  if (val >= 20181010) {
    return { loai: 'CCCD', noi: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội' };
  }
  return {
    loai: 'CCCD',
    noi: 'Cục Cảnh sát đăng ký, quản lý cư trú và dữ liệu quốc gia về dân cư',
  };
}

export function maskDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length > 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }
  if (digits.length > 2) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export function extractYear(dateStr: string): string {
  const m = String(dateStr || '').match(/(\d{4})/);
  return m ? m[1] : '';
}

function formatCompactDate(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 8) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(raw.trim())) {
    const [d, m, y] = raw.trim().split('/');
    return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
  }
  return raw.trim();
}

/**
 * Parse Vietnamese CCCD QR payload:
 * CCCD|OldCMND|FullName|DDMMYYYY|Gender|Address|IssueDate
 */
export function parseCccdQr(rawInput: string): ParsedCccd | null {
  const cleaned = rawInput.trim();
  if (!cleaned) return null;

  const parts = cleaned.split('|').map((p) => p.trim());
  if (parts.length < 6) return null;

  const idNumber = parts[0].replace(/\s+/g, '');
  if (idNumber.length < 9) return null;

  const oldIdNumber = parts[1] || '';
  const fullName = toTitleCaseVN(parts[2] || '');
  const birthDate = formatCompactDate(parts[3] || '');
  const genderRaw = (parts[4] || '').toLowerCase();
  const gender: 'Ông' | 'Bà' =
    genderRaw.includes('nữ') || genderRaw.includes('nu') || genderRaw === 'female' ? 'Bà' : 'Ông';
  const address = parts[5] || '';
  const issueDate = formatCompactDate(parts[6] || '');
  const auto = autoIssuePlace(issueDate);

  return {
    idType: idNumber.length === 12 ? auto.loai : 'CMTND',
    idNumber,
    oldIdNumber,
    fullName,
    birthDate,
    gender,
    address,
    issueDate,
    issuePlace: auto.noi || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
  };
}

export function formatIsoToVnDate(iso: string): string {
  if (!iso) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(iso)) return iso;
  const parts = iso.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return iso;
}

export function formatVnDatePhrase(dateStr: string): string {
  const vn = formatIsoToVnDate(dateStr);
  const parts = vn.split('/');
  if (parts.length === 3) {
    return `ngày ${parts[0]} tháng ${parts[1]} năm ${parts[2]}`;
  }
  return 'ngày ... tháng ... năm ......';
}

export function toTitleCaseVN(str: string): string {
  return String(str || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

const ADMIN_PREFIXES = [
  'thành phố',
  'thị trấn',
  'thị xã',
  'đặc khu',
  'phường',
  'huyện',
  'quận',
  'tỉnh',
  'thôn',
  'xóm',
  'bản',
  'ấp',
  'tổ',
  'khu',
  'xã',
];

export function toTitlePlaceVN(str: string): string {
  const raw = String(str || '').trim();
  if (!raw) return '';
  return raw
    .split(',')
    .map((seg) => {
      let s = seg.trim();
      if (!s) return '';
      if (/^tp\.?\s+/i.test(s)) {
        const rest = toTitleCaseVN(s.replace(/^tp\.?\s+/i, ''));
        return `TP. ${rest}`;
      }
      const lower = s.toLowerCase();
      for (const prefix of ADMIN_PREFIXES) {
        if (lower.startsWith(`${prefix} `)) {
          const rest = toTitleCaseVN(s.slice(prefix.length).trim());
          return `${prefix.charAt(0).toUpperCase()}${prefix.slice(1)} ${rest}`;
        }
      }
      return toTitleCaseVN(s);
    })
    .filter(Boolean)
    .join(', ');
}

export function splitAddressVN(addr: string): {
  thon: string;
  xa: string;
  xaTen: string;
  tinh: string;
  tinhTen: string;
} {
  const parts = String(addr || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return { thon: '', xa: '', xaTen: '', tinh: '', tinhTen: '' };
  if (parts.length === 1) return { thon: parts[0], xa: '', xaTen: '', tinh: '', tinhTen: '' };
  if (parts.length === 2) {
    const xa = parts[0];
    const tinh = parts[1];
    return {
      thon: '',
      xa,
      xaTen: xa.replace(/^(xã|phường|thị trấn|đặc khu)\s+/i, ''),
      tinh,
      tinhTen: tinh.replace(/^(tỉnh|thành phố|tp\.?)\s+/i, ''),
    };
  }
  const tinh = parts[parts.length - 1];
  const xa = parts[parts.length - 2];
  const thon = parts.slice(0, -2).join(', ');
  return {
    thon,
    xa,
    xaTen: xa.replace(/^(xã|phường|thị trấn|đặc khu)\s+/i, ''),
    tinh,
    tinhTen: tinh.replace(/^(tỉnh|thành phố|tp\.?)\s+/i, ''),
  };
}

export function shortenSigningPlace(noiKy: string): string {
  const raw = String(noiKy || '').trim();
  if (!raw) return '';
  return raw
    .replace(/Trung tâm phục vụ hành chính công/gi, 'TTPVHCC')
    .replace(/,\s*(tỉnh|thành phố|TP\.?)\s+[^,]+$/i, '')
    .trim();
}

const ONES = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function readThreeDigits(num: number, showZeroHundred: boolean, zeroTenWord = 'linh'): string {
  const hundred = Math.floor(num / 100);
  const ten = Math.floor((num % 100) / 10);
  const one = num % 10;
  const parts: string[] = [];

  if (hundred > 0 || showZeroHundred) {
    parts.push(`${ONES[hundred]} trăm`);
  }

  if (ten > 1) {
    parts.push(`${ONES[ten]} mươi`);
    if (one === 1) parts.push('mốt');
    else if (one === 4) parts.push('tư');
    else if (one === 5) parts.push('lăm');
    else if (one > 0) parts.push(ONES[one]);
  } else if (ten === 1) {
    parts.push('mười');
    if (one === 5) parts.push('lăm');
    else if (one > 0) parts.push(ONES[one]);
  } else if (one > 0) {
    if (hundred > 0 || showZeroHundred) parts.push(zeroTenWord);
    parts.push(ONES[one]);
  }

  return parts.join(' ');
}

function readIntegerVietnamese(n: number, zeroTenWord = 'linh'): string {
  if (n === 0) return 'không';
  if (!Number.isFinite(n) || n < 0) return '';

  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
  const groups: number[] = [];
  let temp = Math.floor(n);
  while (temp > 0) {
    groups.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }

  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const isLeading = i === groups.length - 1;
    const chunk = readThreeDigits(g, !isLeading, zeroTenWord);
    words.push(units[i] ? `${chunk} ${units[i]}` : chunk);
  }
  return words.join(' ').replace(/\s+/g, ' ').trim();
}

function capitalizeFirst(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function areaToVietnameseWords(raw: string): string {
  const normalized = String(raw || '').replace(/\s+/g, '').replace(',', '.');
  if (!normalized || isNaN(Number(normalized))) return '';
  const num = Number(normalized);
  if (num <= 0) return '';

  const [intPart, fracPart] = normalized.split('.');
  const intNum = parseInt(intPart, 10) || 0;
  let result = readIntegerVietnamese(intNum, 'linh');

  if (fracPart && parseInt(fracPart, 10) > 0) {
    const fracClean = fracPart.replace(/0+$/, '');
    const fracWords =
      fracClean.length === 1
        ? ONES[parseInt(fracClean, 10)]
        : readIntegerVietnamese(parseInt(fracClean, 10), 'linh');
    result = `${result} phẩy ${fracWords}`;
  }

  return `${capitalizeFirst(result)} mét vuông`;
}

export function moneyToVietnameseWords(raw: string): string {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const num = Number(digits);
  if (!Number.isFinite(num) || num <= 0) return '';
  return `${capitalizeFirst(readIntegerVietnamese(num, 'linh'))} đồng`;
}

export function formatVnDateWords(dateStr: string): string {
  const vn = formatIsoToVnDate(dateStr);
  const m = vn.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return 'ngày ..., tháng ..., năm ...';
  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const year = parseInt(m[3], 10);
  const dayWords = readIntegerVietnamese(day, 'linh');
  const monthWords = readIntegerVietnamese(month, 'linh');
  const yearWords = readIntegerVietnamese(year, 'linh');
  return `ngày ${dayWords}, tháng ${monthWords}, năm ${yearWords}`;
}

export function formatNumberVn(raw: string): string {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('de-DE');
}

export function parseNumericArea(raw: string): number {
  const num = parseFloat(String(raw || '').replace(',', '.'));
  return Number.isFinite(num) ? num : 0;
}

export interface ValidationWarning {
  severity: 'error' | 'warn';
  message: string;
}

export function validateDossierForm(
  data: ProcedureFormData,
  procedureId: ProcedureId
): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  const listA = data.partiesA?.length ? data.partiesA : [data.partyA];
  const listB = data.partiesB?.length ? data.partiesB : [data.partyB];

  if (!listA.length || !listA.some((p) => p.fullName.trim())) {
    warnings.push({ severity: 'error', message: 'Chưa nhập họ tên Bên A.' });
  }
  if (!listB.length || !listB.some((p) => p.fullName.trim())) {
    warnings.push({ severity: 'error', message: 'Chưa nhập họ tên Bên B.' });
  }

  const idsA = new Set<string>();
  listA.forEach((p, idx) => {
    const label = `Bên A #${idx + 1}`;
    const id = p.idNumber.replace(/\s+/g, '');
    if (p.fullName.trim() && id && !/^\d{12}$/.test(id)) {
      warnings.push({
        severity: 'warn',
        message: `${label}: Số CCCD "${id}" chưa đủ 12 chữ số.`,
      });
    }
    if (id && /^\d{12}$/.test(id)) idsA.add(id);
    if (p.birthDate.trim() && !parseDMY(p.birthDate)) {
      warnings.push({ severity: 'warn', message: `${label}: Ngày sinh chưa đúng dd/mm/yyyy.` });
    }
    if (p.issueDate.trim() && !parseDMY(p.issueDate)) {
      warnings.push({ severity: 'warn', message: `${label}: Ngày cấp chưa đúng dd/mm/yyyy.` });
    }
  });

  listB.forEach((p, idx) => {
    const label = `Bên B #${idx + 1}`;
    const id = p.idNumber.replace(/\s+/g, '');
    if (p.fullName.trim() && id && !/^\d{12}$/.test(id)) {
      warnings.push({
        severity: 'warn',
        message: `${label}: Số CCCD "${id}" chưa đủ 12 chữ số.`,
      });
    }
    if (id && idsA.has(id)) {
      warnings.push({
        severity: 'error',
        message: `Trùng số CCCD (${id}) giữa Bên A và Bên B!`,
      });
    }
    if (p.birthDate.trim() && !parseDMY(p.birthDate)) {
      warnings.push({ severity: 'warn', message: `${label}: Ngày sinh chưa đúng dd/mm/yyyy.` });
    }
    if (p.issueDate.trim() && !parseDMY(p.issueDate)) {
      warnings.push({ severity: 'warn', message: `${label}: Ngày cấp chưa đúng dd/mm/yyyy.` });
    }
  });

  if (data.parcel.certIssueDate.trim() && !parseDMY(data.parcel.certIssueDate)) {
    warnings.push({ severity: 'warn', message: 'Ngày cấp GCN chưa đúng định dạng dd/mm/yyyy.' });
  }

  const dt = parseNumericArea(data.parcel.totalArea);
  const ont = parseNumericArea(data.parcel.residentialArea);
  const cln = parseNumericArea(data.parcel.gardenArea);
  if (dt > 0 && Math.abs(ont + cln - dt) > 0.05 && (ont > 0 || cln > 0)) {
    warnings.push({
      severity: 'warn',
      message: `Tổng đất ở (${ont}) + CLN (${cln}) = ${(ont + cln).toFixed(1)} m² khác diện tích thửa (${dt} m²).`,
    });
  }

  if (!data.parcel.certSerial.trim()) {
    warnings.push({ severity: 'warn', message: 'Thiếu số phát hành GCN (Sổ đỏ).' });
  }
  if (!data.parcel.parcelNumber.trim()) {
    warnings.push({ severity: 'warn', message: 'Thiếu số thửa đất.' });
  }
  if (!data.parcel.totalArea.trim()) {
    warnings.push({ severity: 'warn', message: 'Thiếu tổng diện tích thửa đất.' });
  }
  if (!data.parcel.parcelAddress.trim()) {
    warnings.push({ severity: 'warn', message: 'Thiếu địa chỉ thửa đất.' });
  }
  if (procedureId === 'chuyen-nhuong' && !data.transferPrice.replace(/\D/g, '')) {
    warnings.push({ severity: 'warn', message: 'Chưa nhập giá chuyển nhượng.' });
  }

  return warnings;
}

export const ID_ISSUER_OPTIONS = [
  'Bộ Công an',
  'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
  'Cục Cảnh sát đăng ký, quản lý cư trú và dữ liệu quốc gia về dân cư',
  'Cục cảnh sát',
  'Công an tỉnh Phú Thọ',
  'Công an thành phố Hà Nội',
  'Công an tỉnh Bắc Ninh',
  'Công an TP. Hồ Chí Minh',
];
