import React from 'react';
import type { CoOwner14aRow, DocTemplateDef } from '../types/procedure';
import { buildBienDongSecondPage, buildUyQuyenSecondPage } from '../data/procedureTemplates';

interface TemplateSheetProps {
  template: DocTemplateDef;
  vars: Record<string, string>;
  autoAlign: boolean;
  pageBreakAfter?: boolean;
  compact?: boolean;
}

/**
 * Renders inline formatting:
 * - ***bold italic***
 * - **bold**
 * - __underline__
 * - *italic*
 * - {{variable}} highlighted in archival blue on screen (black ink on print)
 */
function renderDynamicText(
  raw: string,
  vars: Record<string, string>,
  inheritedBold = false,
  inheritedItalic = false,
  inheritedUnderline = false,
  keyPrefix = 'n'
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*\*[\s\S]+?\*\*\*|\*\*[\s\S]+?\*\*|__[\s\S]+?__|\*[^*\n]+?\*|\{\{\w+\}\})/g;
  let lastIndex = 0;
  let idx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const plain = raw.slice(lastIndex, match.index);
      nodes.push(
        <React.Fragment key={`${keyPrefix}-t-${idx++}`}>{plain}</React.Fragment>
      );
    }

    const token = match[0];
    if (token.startsWith('***') && token.endsWith('***')) {
      const inner = token.slice(3, -3);
      nodes.push(
        <strong key={`${keyPrefix}-bi-${idx++}`} className="font-bold italic">
          {renderDynamicText(inner, vars, true, true, inheritedUnderline, `${keyPrefix}-bi-${idx}`)}
        </strong>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-bold">
          {renderDynamicText(inner, vars, true, inheritedItalic, inheritedUnderline, `${keyPrefix}-b-${idx}`)}
        </strong>
      );
    } else if (token.startsWith('__') && token.endsWith('__')) {
      const inner = token.slice(2, -2);
      nodes.push(
        <span key={`${keyPrefix}-u-${idx++}`} className="underline underline-offset-2">
          {renderDynamicText(inner, vars, inheritedBold, inheritedItalic, true, `${keyPrefix}-u-${idx}`)}
        </span>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic">
          {renderDynamicText(inner, vars, inheritedBold, true, inheritedUnderline, `${keyPrefix}-i-${idx}`)}
        </em>
      );
    } else {
      const varMatch = token.match(/^\{\{(\w+)\}\}$/);
      if (varMatch) {
        const value = vars[varMatch[1]] ?? '';
        if (value) {
          const isBlankPlaceholder = value.trim().length === 0;
          if (isBlankPlaceholder) {
            nodes.push(
              <React.Fragment key={`${keyPrefix}-vs-${idx++}`}>{value}</React.Fragment>
            );
          } else {
            nodes.push(
              <span
                key={`${keyPrefix}-v-${idx++}`}
                className={`field-highlight ${
                  inheritedBold
                    ? `font-bold text-neutral-950 ${inheritedUnderline ? '' : 'bg-[#EEF2F7] px-1 rounded-[2px]'}`
                    : `text-[#1D4ED8] ${inheritedUnderline ? '' : 'bg-[#EFF6FF] px-0.5 rounded-[2px]'}`
                } ${inheritedItalic ? 'italic' : ''} ${inheritedUnderline ? 'underline underline-offset-2' : ''}`}
              >
                {value}
              </span>
            );
          }
        }
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < raw.length) {
    nodes.push(
      <React.Fragment key={`${keyPrefix}-e-${idx++}`}>{raw.slice(lastIndex)}</React.Fragment>
    );
  }

  return nodes;
}

function parseLineAlignment(rawLine: string): {
  alignClass: string | null;
  text: string;
} {
  const m = rawLine.match(/^\[(left|center|right|justify)\]\s*/i);
  if (!m) return { alignClass: null, text: rawLine };
  const dir = m[1].toLowerCase();
  const text = rawLine.slice(m[0].length);
  if (dir === 'center') return { alignClass: 'text-center indent-0', text };
  if (dir === 'right') return { alignClass: 'text-right indent-0', text };
  if (dir === 'left') return { alignClass: 'text-left indent-0', text };
  return { alignClass: 'text-justify indent-8', text };
}

function renderBody(templateBody: string, vars: Record<string, string>, autoAlign: boolean) {
  const expanded = templateBody
    .replace(/\{\{aSpouseBlock\}\}/g, vars.aSpouseBlock || '')
    .replace(/\{\{bSpouseBlock\}\}/g, vars.bSpouseBlock || '')
    .replace(/\{\{vn2000NoteBlock\}\}/g, vars.vn2000NoteBlock || '')
    .replace(/\{\{ghiChuBlock\}\}/g, vars.ghiChuBlock || '')
    .replace(/\{\{bienDong1Block\}\}/g, vars.bienDong1Block || '')
    .replace(/\{\{tachThuaBlock\}\}/g, vars.tachThuaBlock || '')
    .replace(/\{\{uyQuyenCertPeopleBlockA\}\}/g, vars.uyQuyenCertPeopleBlockA || '')
    .replace(/\{\{uyQuyenCertPeopleBlockB\}\}/g, vars.uyQuyenCertPeopleBlockB || '')
    .replace(/\{\{contractPartyABlock\}\}/g, vars.contractPartyABlock || '')
    .replace(/\{\{contractPartyBBlock\}\}/g, vars.contractPartyBBlock || '')
    .replace(/\{\{contractChangesBlock\}\}/g, vars.contractChangesBlock || '')
    .replace(/\{\{heirsListBlock\}\}/g, vars.heirsListBlock || '')
    .replace(/\{\{heirsTableBlock\}\}/g, vars.heirsTableBlock || '')
    .replace(/\{\{coHeirsRelationBlockTax\}\}/g, vars.coHeirsRelationBlockTax || '')
    .replace(/\{\{coHeirsRelationBlock\}\}/g, vars.coHeirsRelationBlock || '')
    .replace(/\{\{inheritanceDivisionBlock\}\}/g, vars.inheritanceDivisionBlock || '');

  const lines = expanded.replace(/\r\n/g, '\n').split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    // Special grouped-header table for Mẫu 14a (Danh sách những người sử dụng chung)
    if (trimmed === '[[CO_OWNERS_TABLE_14A]]') {
      let rows14a: CoOwner14aRow[] = [];
      try {
        rows14a = JSON.parse(vars.coOwners14aJson || '[]') as CoOwner14aRow[];
      } catch {
        rows14a = [];
      }
      elements.push(
        <div key={key++} className="my-3 overflow-x-auto">
          <table className="w-full border-collapse border border-neutral-900 text-[12px] leading-[1.35]">
            <thead>
              <tr>
                <th rowSpan={2} className="border border-neutral-900 px-1.5 py-1.5 text-center font-bold w-[6%]">
                  STT
                </th>
                <th rowSpan={2} className="border border-neutral-900 px-2 py-1.5 text-center font-bold w-[17%]">
                  Tên người sử dụng đất, chủ sở hữu tài sản gắn liền với đất
                </th>
                <th rowSpan={2} className="border border-neutral-900 px-1.5 py-1.5 text-center font-bold w-[9%]">
                  Năm sinh
                </th>
                <th colSpan={4} className="border border-neutral-900 px-2 py-1 text-center font-bold">
                  Giấy tờ pháp nhân, nhân thân
                </th>
                <th rowSpan={2} className="border border-neutral-900 px-2 py-1.5 text-center font-bold w-[22%]">
                  Địa chỉ
                </th>
              </tr>
              <tr>
                <th className="border border-neutral-900 px-1 py-1 text-center font-bold w-[9%]">
                  Loại giấy tờ
                </th>
                <th className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[13%]">
                  Số
                </th>
                <th className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[12%]">
                  Ngày, tháng, năm cấp
                </th>
                <th className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[12%]">
                  Cơ quan cấp
                </th>
              </tr>
              <tr className="text-[11px] font-normal">
                {['(1)', '(2)', '(3)', '(4)', '(5)', '(6)', '(7)', '(8)'].map((lbl) => (
                  <td key={lbl} className="border border-neutral-900 px-1 py-0.5 text-center">
                    {lbl}
                  </td>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows14a.map((r) => (
                <tr key={r.stt}>
                  <td className="border border-neutral-900 px-1 py-1.5 text-center align-top">{r.stt}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 align-top">{r.fullName}</td>
                  <td className="border border-neutral-900 px-1 py-1.5 text-center align-top">{r.birthYear}</td>
                  <td className="border border-neutral-900 px-1 py-1.5 text-center align-top">{r.idType}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center align-top break-all">{r.idNumber}</td>
                  <td className="border border-neutral-900 px-1 py-1.5 text-center align-top">{r.issueDate}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center align-top">{r.issuePlace}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 align-top">{r.address}</td>
                </tr>
              ))}
              <tr>
                {Array.from({ length: 8 }).map((_, cIdx) => (
                  <td key={cIdx} className="border border-neutral-900 px-1 py-3">
                    &nbsp;
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      );
      i++;
      continue;
    }

    // LPTB Section 5: Co-owners table
    if (trimmed === '[[LPTB_CO_OWNERS_TABLE]]') {
      let rows: Array<{ stt: number; fullName: string; idNumber: string; share: string }> = [];
      try {
        rows = JSON.parse(vars.lptbCoOwnersJson || '[]');
      } catch {
        rows = [];
      }
      const displayRows = rows.length > 0 ? rows : [{ stt: 1, fullName: '', idNumber: '', share: '' }];
      elements.push(
        <div key={key++} className="my-2 overflow-x-auto">
          <table className="w-full border-collapse border border-neutral-900 text-[12px] leading-[1.35]">
            <thead>
              <tr>
                <th className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[8%]">STT</th>
                <th className="border border-neutral-900 px-2 py-1 text-center font-bold w-[30%]">Tên tổ chức/cá nhân đồng sở hữu</th>
                <th className="border border-neutral-900 px-2 py-1 text-center font-bold w-[20%]">Mã số thuế</th>
                <th className="border border-neutral-900 px-2 py-1 text-center font-bold w-[25%]">Số định danh cá nhân /Số hộ chiếu</th>
                <th className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[17%]">Tỷ lệ sở hữu (%)</th>
              </tr>
            </thead>
            <tbody>
              {displayRows.map((r) => (
                <tr key={r.stt}>
                  <td className="border border-neutral-900 px-1 py-1.5 text-center">{r.fullName ? r.stt : '\u00A0'}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5">{r.fullName}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center">{r.idNumber}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center">{r.idNumber}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center">{r.share}</td>
                </tr>
              ))}
              <tr>
                {Array.from({ length: 5 }).map((_, cIdx) => (
                  <td key={cIdx} className="border border-neutral-900 px-1 py-2">&nbsp;</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      );
      i++;
      continue;
    }

    // PNN Section 3 [14]: Taxpayers table
    if (trimmed === '[[PNN_TAXPAYERS_TABLE]]') {
      let rows: Array<{ stt: number; fullName: string; idNumber: string; share: string }> = [];
      try {
        rows = JSON.parse(vars.pnnTaxpayersJson || '[]');
      } catch {
        rows = [];
      }
      elements.push(
        <div key={key++} className="my-2 overflow-x-auto">
          <table className="w-full border-collapse border border-neutral-900 text-[12px] leading-[1.35]">
            <thead>
              <tr>
                <th className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[8%]">STT</th>
                <th className="border border-neutral-900 px-2 py-1 text-center font-bold w-[28%]">Họ và tên</th>
                <th className="border border-neutral-900 px-2 py-1 text-center font-bold w-[22%]">Mã số thuế</th>
                <th className="border border-neutral-900 px-2 py-1 text-center font-bold w-[28%]">Số định danh cá nhân/ Số hộ chiếu</th>
                <th className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[14%]">Tỷ lệ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.stt}>
                  <td className="border border-neutral-900 px-1 py-1.5 text-center">{r.stt}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5">{r.fullName}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center">{r.idNumber}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center">{r.idNumber}</td>
                  <td className="border border-neutral-900 px-1.5 py-1.5 text-center">{r.share}</td>
                </tr>
              ))}
              <tr>
                {Array.from({ length: 5 }).map((_, cIdx) => (
                  <td key={cIdx} className="border border-neutral-900 px-1 py-2">&nbsp;</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      );
      i++;
      continue;
    }

    // TNCN Table I (Bên A — 10 columns)
    if (trimmed === '[[TNCN_PARTY_A_TABLE]]') {
      let rows: Array<{ stt: number; fullName: string; idNumber: string; birthYear: string; phone: string; share: string }> = [];
      try {
        rows = JSON.parse(vars.tncnPartyAJson || '[]');
      } catch {
        rows = [];
      }
      elements.push(
        <div key={key++} className="my-2 overflow-x-auto">
          <table className="w-full border-collapse border border-neutral-900 text-[10.5px] leading-[1.3]">
            <thead>
              <tr>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[5%]">STT</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[17%]">Họ và tên</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[15%]">Mã số thuế/Số định danh cá nhân</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[8%]">Ngày, tháng, năm sinh</th>
                <th colSpan={3} className="border border-neutral-900 px-1 py-1 text-center font-bold">Hộ chiếu (trường hợp cá nhân không có quốc tịch Việt Nam)</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[9%]">Điện thoại</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[8%]">Email</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[11%]">Diện tích sử dụng/Tỷ lệ sở hữu (%)</th>
              </tr>
              <tr>
                <th className="border border-neutral-900 px-1 py-0.5 text-center font-bold w-[9%]">Số</th>
                <th className="border border-neutral-900 px-1 py-0.5 text-center font-bold w-[9%]">Ngày cấp</th>
                <th className="border border-neutral-900 px-1 py-0.5 text-center font-bold w-[9%]">Nơi cấp</th>
              </tr>
              <tr className="text-[10px]">
                {['[04.1]', '[04.2]', '[04.3]', '[04.4]', '[04.5]', '[04.6]', '[04.7]', '[04.8]', '[04.9]', '[04.10]'].map((c) => (
                  <td key={c} className="border border-neutral-900 px-0.5 py-0.5 text-center font-bold">{c}</td>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.stt}>
                    <td className="border border-neutral-900 px-1 py-1 text-center">{r.stt}</td>
                    <td className="border border-neutral-900 px-1 py-1">{r.fullName}</td>
                    <td className="border border-neutral-900 px-1 py-1 text-center break-all">{r.idNumber}</td>
                    <td className="border border-neutral-900 px-1 py-1 text-center">{r.birthYear}</td>
                    <td className="border border-neutral-900 px-1 py-1"></td>
                    <td className="border border-neutral-900 px-1 py-1"></td>
                    <td className="border border-neutral-900 px-1 py-1"></td>
                    <td className="border border-neutral-900 px-1 py-1 text-center">{r.phone}</td>
                    <td className="border border-neutral-900 px-1 py-1"></td>
                    <td className="border border-neutral-900 px-1 py-1 text-center font-bold">{r.share}</td>
                  </tr>
                ))
              ) : (
                [1, 2].map((num) => (
                  <tr key={num}>
                    <td className="border border-neutral-900 px-1 py-1.5 text-center">{num}</td>
                    {Array.from({ length: 9 }).map((_, cIdx) => (
                      <td key={cIdx} className="border border-neutral-900 px-1 py-1.5">&nbsp;</td>
                    ))}
                  </tr>
                ))
              )}
              <tr>
                <td className="border border-neutral-900 px-1 py-1.5 text-center">....</td>
                {Array.from({ length: 9 }).map((_, cIdx) => (
                  <td key={cIdx} className="border border-neutral-900 px-1 py-1.5">&nbsp;</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      );
      i++;
      continue;
    }

    // TNCN Table II (Bên B — 8 columns)
    if (trimmed === '[[TNCN_PARTY_B_TABLE]]') {
      let rows: Array<{ stt: number; fullName: string; idNumber: string; birthYear: string; share: string }> = [];
      try {
        rows = JSON.parse(vars.tncnPartyBJson || '[]');
      } catch {
        rows = [];
      }
      elements.push(
        <div key={key++} className="my-2 overflow-x-auto">
          <table className="w-full border-collapse border border-neutral-900 text-[11px] leading-[1.3]">
            <thead>
              <tr>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[6%]">STT</th>
                <th rowSpan={2} className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[21%]">Họ và tên</th>
                <th rowSpan={2} className="border border-neutral-900 px-1.5 py-1 text-center font-bold w-[20%]">Mã số thuế/Số định danh cá nhân</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[10%]">Ngày, tháng, năm sinh</th>
                <th colSpan={3} className="border border-neutral-900 px-1 py-1 text-center font-bold">Hộ chiếu (trường hợp cá nhân không có quốc tịch Việt Nam)</th>
                <th rowSpan={2} className="border border-neutral-900 px-1 py-1 text-center font-bold w-[13%]">Tỷ lệ sở hữu (%)</th>
              </tr>
              <tr>
                <th className="border border-neutral-900 px-1 py-0.5 text-center font-bold w-[10%]">Số</th>
                <th className="border border-neutral-900 px-1 py-0.5 text-center font-bold w-[10%]">Ngày cấp</th>
                <th className="border border-neutral-900 px-1 py-0.5 text-center font-bold w-[10%]">Nơi cấp</th>
              </tr>
              <tr className="text-[10.5px]">
                {['[11.1]', '[11.2]', '[11.3]', '[11.4]', '[11.5]', '[11.6]', '[11.7]', '[11.8]'].map((c) => (
                  <td key={c} className="border border-neutral-900 px-0.5 py-0.5 text-center font-bold">{c}</td>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.stt}>
                  <td className="border border-neutral-900 px-1 py-1 text-center">{r.stt}</td>
                  <td className="border border-neutral-900 px-1.5 py-1">{r.fullName}</td>
                  <td className="border border-neutral-900 px-1.5 py-1 text-center break-all">{r.idNumber}</td>
                  <td className="border border-neutral-900 px-1 py-1 text-center">{r.birthYear}</td>
                  <td className="border border-neutral-900 px-1 py-1"></td>
                  <td className="border border-neutral-900 px-1 py-1"></td>
                  <td className="border border-neutral-900 px-1 py-1"></td>
                  <td className="border border-neutral-900 px-1 py-1 text-center font-bold">{r.share}</td>
                </tr>
              ))}
              <tr>
                {Array.from({ length: 8 }).map((_, cIdx) => (
                  <td key={cIdx} className="border border-neutral-900 px-1 py-2">&nbsp;</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      );
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const dataRows = tableLines.filter((tl) => !/^\|[\s:|-]+\|$/.test(tl));
      if (dataRows.length > 0) {
        const parsedRows = dataRows.map((rowStr) =>
          rowStr
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim())
        );
        const colCount = Math.max(...parsedRows.map((r) => r.length));
        elements.push(
          <div key={key++} className="my-3 overflow-x-auto">
            <table className="w-full border-collapse border border-neutral-800 text-[13px]">
              <thead>
                <tr className="bg-neutral-100">
                  {Array.from({ length: colCount }).map((_, cIdx) => (
                    <th
                      key={cIdx}
                      className="border border-neutral-800 px-2 py-1.5 text-center font-bold align-middle"
                    >
                      {renderDynamicText(parsedRows[0][cIdx] ?? '', vars, true, false, false, `th-${key}-${cIdx}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsedRows.slice(1).map((row, rIdx) => (
                  <tr key={rIdx}>
                    {Array.from({ length: colCount }).map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="border border-neutral-800 px-2 py-1.5 text-center align-top tabular-nums"
                      >
                        {renderDynamicText(row[cIdx] ?? '', vars, false, false, false, `td-${key}-${rIdx}-${cIdx}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    const { alignClass, text } = parseLineAlignment(trimmed);
    const isMajorHeading =
      /^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/.test(text) || /^Điều\s+\d+/i.test(text);
    const isBullet = /^[-•]\s+/.test(text);

    if (isMajorHeading) {
      elements.push(
        <p
          key={key++}
          className={`mt-4 mb-1.5 font-bold text-[14.5px] leading-[1.48] text-neutral-950 ${alignClass ?? 'text-left'}`}
        >
          {renderDynamicText(text, vars, true, false, false, `h-${key}`)}
        </p>
      );
    } else if (isBullet) {
      elements.push(
        <p
          key={key++}
          className={`mb-1 pl-6 -indent-3 text-[14px] leading-[1.52] ${
            alignClass ?? (autoAlign ? 'text-justify' : 'text-left')
          }`}
        >
          - {renderDynamicText(text.replace(/^[-•]\s+/, ''), vars, false, false, false, `li-${key}`)}
        </p>
      );
    } else {
      const isAddedPersonLine = /^Và\s+(ông|bà):/i.test(text);
      elements.push(
        <p
          key={key++}
          className={`mb-1.5 text-[14.5px] leading-[1.56] ${
            alignClass ?? (autoAlign ? 'indent-8 text-justify' : 'text-left')
          }`}
        >
          {isAddedPersonLine ? (
            <span className="field-highlight text-[#1D4ED8] bg-[#EFF6FF] px-1 py-0.5 rounded-[2px]">
              {renderDynamicText(text, vars, false, false, false, `p-${key}`)}
            </span>
          ) : (
            renderDynamicText(text, vars, false, false, false, `p-${key}`)
          )}
        </p>
      );
    }
    i++;
  }

  return elements;
}

export const TemplateSheet: React.FC<TemplateSheetProps> = ({
  template,
  vars,
  autoAlign,
  pageBreakAfter,
  compact = false,
}) => {
  const recipientResolved = template.recipientLine
    ? template.recipientLine.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '')
    : '';

  const isUyQuyen =
    template.id.endsWith('uy-quyen') || /giấy ủy quyền/i.test(template.title);
  const isBienDong = template.id.endsWith('bien-dong');
  const shouldHideDateLine = Boolean(template.hideDateLine) || isUyQuyen;

  const resolveTplText = (tplStr?: string) =>
    tplStr ? tplStr.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '') : '';

  const leftSignerLines = resolveTplText(
    template.leftSignerName ??
      (isUyQuyen
        ? template.procedureId === 'thua-ke'
          ? '{{bSignerNames}}'
          : '{{aSignerNames}}'
        : '')
  )
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const rightSignerLines = resolveTplText(
    template.rightSignerName ?? (isUyQuyen ? '{{cSignerName}}' : '')
  )
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const effectiveSecondPage =
    template.secondPage ??
    (isUyQuyen
      ? buildUyQuyenSecondPage(template.procedureId)
      : isBienDong
        ? buildBienDongSecondPage()
        : undefined);

  const renderSignerLines = (raw?: string) =>
    resolveTplText(raw)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const p2LeftLines = effectiveSecondPage ? renderSignerLines(effectiveSecondPage.leftSignerName) : [];
  const p2RightLines = effectiveSecondPage ? renderSignerLines(effectiveSecondPage.rightSignerName) : [];

  return (
    <>
      <article
        className={`doc-sheet mx-auto w-full bg-white text-[#111111] ${
          compact
            ? 'max-w-full px-6 py-7 min-h-[680px] shadow-[0_4px_16px_rgba(0,0,0,0.12)] border border-[#E2E8F0]'
            : 'max-w-[794px] px-10 py-11 sm:px-14 sm:py-12 min-h-[1040px] shadow-[0_8px_28px_rgba(0,0,0,0.28)]'
        } ${effectiveSecondPage || pageBreakAfter ? 'print-page-break' : ''}`}
      >
        {/* Header per mode */}
        {template.headerMode === 'national' && (
          <div className="text-center mb-5">
            {template.topFormLabel && (
              <div className="text-[13.5px] font-bold mb-1">
                {template.topFormLabel}
              </div>
            )}
            <div className="text-[13.5px] font-bold uppercase tracking-[0.01em]">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div className="text-[14.5px] font-bold">Độc lập - Tự do - Hạnh phúc</div>
            <div className="mx-auto mt-1 mb-2.5 w-44 border-b border-neutral-900" />
            {!shouldHideDateLine && (vars.docPlace || vars.docDatePhrase) && (
              <div className="text-right text-[13.5px] italic mt-2">
                {vars.docPlace}, {vars.docDatePhrase}
              </div>
            )}
          </div>
        )}

        {template.headerMode === 'tax-form' && (
          <div className="mb-5">
            <div className="flex justify-end mb-2">
              <div className="w-[235px] max-w-[46%] text-center border border-neutral-800 px-2.5 py-1.5 text-[11px] leading-[1.3]">
                <div className="font-bold">{template.formCode || 'Mẫu số'}</div>
                <div className="italic text-[10px]">
                  {template.formSubtitle || '(Ban hành theo TT 80/2021)'}
                </div>
              </div>
            </div>
            <div className="text-center">
              <div className="text-[13.5px] font-bold uppercase">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div className="text-[14.5px] font-bold">Độc lập - Tự do - Hạnh phúc</div>
              <div className="mx-auto mt-1 w-44 border-b border-neutral-900" />
            </div>
          </div>
        )}

        {/* Optional centered date line above title */}
        {template.topDateLine && (
          <div className="text-center italic text-[13.5px] text-neutral-900 mb-3">
            {resolveTplText(template.topDateLine)}
          </div>
        )}

        {/* Title */}
        <div className="text-center mb-5">
          <h1 className="text-[17px] font-bold uppercase leading-[1.35] text-neutral-950 whitespace-pre-line">
            {template.title}
          </h1>
          {template.subtitle && (
            <p className="mt-1 text-[13px] italic text-neutral-700">{template.subtitle}</p>
          )}
        </div>

        {/* Recipient */}
        {recipientResolved && (
          <div className="text-center mb-5 text-[14.5px]">
            <span className="font-bold">Kính gửi: </span>
            <span className="field-highlight text-[#1D4ED8] bg-[#EFF6FF] px-1 rounded-[2px]">
              {recipientResolved}
            </span>
          </div>
        )}

        {/* Body */}
        <div className={compact ? 'min-h-[240px]' : 'min-h-[360px]'}>
          {renderBody(template.body, vars, autoAlign)}
        </div>

        {/* Dual or Single-Center Signature block */}
        {template.centerSignerHeading ? (
          <div className="doc-signature-block mt-8 text-center text-[14px]">
            {template.signerDateLine && (
              <div className="italic text-[13px] text-neutral-900 mb-0.5">
                {resolveTplText(template.signerDateLine)}
              </div>
            )}
            {template.rightSignerTitle && (
              <div className={template.plainSignerNames ? 'font-bold leading-[1.35]' : 'font-bold uppercase leading-[1.35]'}>
                {template.rightSignerTitle}
              </div>
            )}
            {template.rightSignerHint && (
              <div className="italic text-[12.5px] text-neutral-700 mt-0.5">
                {template.rightSignerHint}
              </div>
            )}
            <div className={compact ? 'h-16' : 'h-24'} />
            {rightSignerLines.length > 0 && (
              <div className="space-y-0.5">
                {rightSignerLines.map((name, idx) => (
                  <div
                    key={idx}
                    className={
                      template.plainSignerNames
                        ? 'text-[14px] text-neutral-950'
                        : 'field-highlight inline-block mx-auto font-bold text-[14.5px] text-neutral-950 bg-[#EEF2F7] px-1.5 rounded-[2px]'
                    }
                  >
                    {name}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="doc-signature-block mt-8 grid grid-cols-2 gap-6 text-center text-[14px]">
            <div>
              {template.leftSignerTitle && (
                <div className="font-bold uppercase leading-[1.35]">{template.leftSignerTitle}</div>
              )}
              {(template.leftSignerHint || (!template.leftSignerNote && template.leftSignerTitle)) && (
                <div className="italic text-[12.5px] text-neutral-700 mt-0.5">
                  {template.leftSignerHint ?? '(Ký, ghi rõ họ tên)'}
                </div>
              )}
              {template.leftSignerNote && (
                <div className="text-left text-[12.5px] text-neutral-900 mt-1.5 whitespace-pre-line leading-[1.5]">
                  {template.leftSignerNote}
                </div>
              )}
              {(template.leftSignerTitle || leftSignerLines.length > 0) && !template.leftSignerNote && (
                <div className={compact ? 'h-16' : 'h-24'} />
              )}
              {leftSignerLines.length > 0 && (
                <div className="space-y-0.5">
                  {leftSignerLines.map((name, idx) => (
                    <div
                      key={idx}
                      className={
                        template.plainSignerNames
                          ? 'text-[14px] text-neutral-950'
                          : 'field-highlight inline-block mx-auto font-bold text-[14.5px] text-neutral-950 bg-[#EEF2F7] px-1.5 rounded-[2px]'
                      }
                    >
                      {name}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              {template.signerDateLine && (
                <div className="italic text-[13px] text-neutral-900 mb-0.5">
                  {resolveTplText(template.signerDateLine)}
                </div>
              )}
              <div className={template.plainSignerNames ? 'font-bold leading-[1.35]' : 'font-bold uppercase leading-[1.35]'}>
                {template.rightSignerTitle}
              </div>
              {(template.rightSignerTitle || template.rightSignerHint) && (
                <div className="italic text-[12.5px] text-neutral-700 mt-0.5">
                  {template.rightSignerHint ?? '(Ký, ghi rõ họ tên)'}
                </div>
              )}
              <div className={compact ? 'h-16' : 'h-24'} />
              {rightSignerLines.length > 0 && (
                <div className="space-y-0.5">
                  {rightSignerLines.map((name, idx) => (
                    <div
                      key={idx}
                      className={
                        template.plainSignerNames
                          ? 'text-[14px] text-neutral-950'
                          : 'field-highlight inline-block mx-auto font-bold text-[14.5px] text-neutral-950 bg-[#EEF2F7] px-1.5 rounded-[2px]'
                      }
                    >
                      {name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </article>

      {effectiveSecondPage && (
        <article
          className={`doc-sheet mx-auto w-full bg-white text-[#111111] ${
            compact
              ? 'mt-5 max-w-full px-6 py-7 min-h-[600px] shadow-[0_4px_16px_rgba(0,0,0,0.12)] border border-[#E2E8F0]'
              : 'mt-7 max-w-[794px] px-10 py-11 sm:px-14 sm:py-12 min-h-[1040px] shadow-[0_8px_28px_rgba(0,0,0,0.28)]'
          } ${pageBreakAfter ? 'print-page-break' : ''}`}
        >
          {effectiveSecondPage.topItalicNote && (
            <div className="text-[12px] italic text-neutral-900 mb-4 text-left">
              {effectiveSecondPage.topItalicNote}
            </div>
          )}

          {effectiveSecondPage.headerMode === 'national' && (
            <div className="text-center mb-6">
              <div className="text-[13.5px] font-bold uppercase tracking-[0.01em]">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div className="text-[14.5px] font-bold">Độc lập - Tự do - Hạnh phúc</div>
              <div className="mx-auto mt-1 mb-2.5 w-44 border-b border-neutral-900" />
            </div>
          )}

          {effectiveSecondPage.title && (
            <div className="text-center mb-4">
              <h2 className="text-[15.5px] font-bold uppercase leading-[1.4] text-neutral-950 whitespace-pre-line">
                {effectiveSecondPage.title}
              </h2>
              {effectiveSecondPage.subtitle && (
                <p className="mt-1 text-[13px] italic text-neutral-800">
                  {effectiveSecondPage.subtitle}
                </p>
              )}
            </div>
          )}

          <div className={compact ? 'min-h-[200px]' : 'min-h-[260px]'}>
            {renderBody(effectiveSecondPage.body, vars, autoAlign)}
          </div>

          {effectiveSecondPage.centerSignerHeading ? (
            <div className="doc-signature-block mt-8 text-center text-[14px]">
              {effectiveSecondPage.signerDateLine && (
                <div className="italic text-[13.5px] text-neutral-900 mb-1.5">
                  {resolveTplText(effectiveSecondPage.signerDateLine)}
                </div>
              )}
              {effectiveSecondPage.rightSignerTitle && (
                <div className="font-bold leading-[1.35]">
                  {effectiveSecondPage.rightSignerTitle}
                </div>
              )}
              {effectiveSecondPage.rightSignerHint && (
                <div className="italic text-[13px] text-neutral-800 mt-0.5">
                  {effectiveSecondPage.rightSignerHint}
                </div>
              )}
              <div className={compact ? 'h-16' : 'h-24'} />
              {p2LeftLines.length > 0 && (
                <div
                  className="grid gap-4 text-center"
                  style={{ gridTemplateColumns: `repeat(${Math.max(1, p2LeftLines.length)}, minmax(0, 1fr))` }}
                >
                  {p2LeftLines.map((name, idx) => (
                    <div key={idx} className="text-[14px] text-neutral-950">
                      {name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="doc-signature-block mt-8 grid grid-cols-2 gap-6 text-center text-[14px]">
              <div>
                {effectiveSecondPage.leftSignerTitle && (
                  <div className="font-bold uppercase leading-[1.35]">
                    {effectiveSecondPage.leftSignerTitle}
                  </div>
                )}
                {effectiveSecondPage.leftSignerHint && (
                  <div className="italic text-[12.5px] text-neutral-700 mt-0.5">
                    {effectiveSecondPage.leftSignerHint}
                  </div>
                )}
                {(effectiveSecondPage.leftSignerTitle || p2LeftLines.length > 0) && (
                  <div className={compact ? 'h-16' : 'h-24'} />
                )}
                {p2LeftLines.length > 0 && (
                  <div className="space-y-0.5">
                    {p2LeftLines.map((name, idx) => (
                      <div key={idx} className="font-bold text-[14.5px] text-neutral-950">
                        {name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                {effectiveSecondPage.rightSignerTitle && (
                  <div className="font-bold uppercase leading-[1.35]">
                    {effectiveSecondPage.rightSignerTitle}
                  </div>
                )}
                {effectiveSecondPage.rightSignerHint && (
                  <div className="italic text-[12.5px] text-neutral-700 mt-0.5">
                    {effectiveSecondPage.rightSignerHint}
                  </div>
                )}
                <div className={compact ? 'h-16' : 'h-24'} />
                {p2RightLines.length > 0 && (
                  <div className="space-y-0.5">
                    {p2RightLines.map((name, idx) => (
                      <div key={idx} className="font-bold text-[14.5px] text-neutral-950">
                        {name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </article>
      )}
    </>
  );
};
