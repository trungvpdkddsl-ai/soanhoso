import React from 'react';
import type { DossierFields } from '../types/land';

interface DocumentPreviewProps {
  fields: DossierFields;
  bodyContent: string;
  fontChoice: 'times' | 'source';
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderBodyBlocks(content: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    // Markdown table
    if (line.startsWith('|') && line.endsWith('|')) {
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
        nodes.push(
          <div key={key++} className="my-3 overflow-x-auto">
            <table className="w-full border-collapse border border-neutral-800 text-[12.5px]">
              <thead>
                <tr className="bg-neutral-100/80">
                  {Array.from({ length: colCount }).map((_, cIdx) => (
                    <th
                      key={cIdx}
                      className="border border-neutral-800 px-2 py-1.5 text-center font-bold align-middle"
                    >
                      {renderInlineMarkdown(parsedRows[0][cIdx] ?? '')}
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
                        className="border border-neutral-800 px-2 py-1.5 text-left align-top tabular-nums"
                      >
                        {renderInlineMarkdown(row[cIdx] ?? '')}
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

    const isMajorHeading =
      /^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/.test(line) ||
      /^Điều\s+\d+/.test(line) ||
      /^#{1,3}\s+/.test(line);
    const cleanLine = line.replace(/^#{1,3}\s+/, '');

    if (isMajorHeading) {
      nodes.push(
        <p key={key++} className="mt-3.5 mb-1.5 font-bold text-[13.5px] leading-[1.45] text-neutral-950">
          {renderInlineMarkdown(cleanLine)}
        </p>
      );
    } else if (/^[-•]\s+/.test(line)) {
      nodes.push(
        <p key={key++} className="mb-1 pl-5 -indent-3 text-[13.5px] leading-[1.48] text-justify">
          - {renderInlineMarkdown(line.replace(/^[-•]\s+/, ''))}
        </p>
      );
    } else {
      nodes.push(
        <p key={key++} className="mb-1.5 indent-7 text-[13.5px] leading-[1.5] text-justify">
          {renderInlineMarkdown(cleanLine)}
        </p>
      );
    }
    i++;
  }

  return nodes;
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  fields,
  bodyContent,
  fontChoice,
}) => {
  const hasAgencyBlock = Boolean(
    fields.parentAgency.trim() || fields.issuingAgency.trim() || fields.documentNumber.trim()
  );
  const datePlaceLine = [fields.place.trim(), fields.documentDate.trim()].filter(Boolean).join(', ');
  const receiverLines = fields.receivers
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const signerTitleLines = fields.signerTitle
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <article
      className={`print-only-sheet mx-auto w-full max-w-[794px] bg-white border border-[#DCE0E5] shadow-[0_1px_3px_rgba(16,24,40,0.05)] px-10 py-11 sm:px-14 sm:py-12 min-h-[1040px] ${
        fontChoice === 'times' ? 'doc-sheet' : 'doc-sheet-serif'
      }`}
    >
      {/* Header block per Nghị định 30/2020/NĐ-CP */}
      {fields.showNationalHeader && (
        <div
          className={`grid gap-4 mb-7 items-start ${
            hasAgencyBlock ? 'grid-cols-[42%_58%]' : 'grid-cols-1'
          }`}
        >
          {hasAgencyBlock && (
            <div className="text-center text-[12.5px] leading-[1.35]">
              {fields.parentAgency.trim() && (
                <div className="uppercase tracking-[0.01em]">{fields.parentAgency}</div>
              )}
              {fields.issuingAgency.trim() && (
                <>
                  <div className="font-bold uppercase tracking-[0.01em]">
                    {fields.issuingAgency}
                  </div>
                  <div className="mx-auto mt-1 mb-1.5 w-20 border-b border-neutral-900" />
                </>
              )}
              {fields.documentNumber.trim() && (
                <div className="mt-1 tabular-nums">Số: {fields.documentNumber}</div>
              )}
            </div>
          )}

          <div className="text-center leading-[1.35]">
            <div className="text-[12.5px] font-bold uppercase tracking-[0.01em]">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div className="text-[13.5px] font-bold">Độc lập - Tự do - Hạnh phúc</div>
            <div className="mx-auto mt-1 mb-2 w-40 border-b border-neutral-900" />
            {datePlaceLine && <div className="text-[13px] italic">{datePlaceLine}</div>}
          </div>
        </div>
      )}

      {/* Title & subtitle */}
      {(fields.documentTitle.trim() || fields.documentSubtitle.trim()) && (
        <div className="text-center mb-5">
          {fields.documentTitle.trim() && (
            <h1 className="text-[15.5px] font-bold uppercase leading-[1.38] text-neutral-950">
              {fields.documentTitle}
            </h1>
          )}
          {fields.documentSubtitle.trim() && (
            <p className="mt-1 text-[13px] italic text-neutral-800">{fields.documentSubtitle}</p>
          )}
        </div>
      )}

      {/* Recipient */}
      {fields.recipient.trim() && (
        <div className="text-center mb-5 text-[13.5px]">
          <span className="font-bold">Kính gửi: </span>
          <span>{fields.recipient}</span>
        </div>
      )}

      {/* Body */}
      <div className="min-h-[380px] text-neutral-900">
        {bodyContent.trim() ? (
          renderBodyBlocks(bodyContent)
        ) : (
          <div className="py-16 text-center text-[13px] italic text-neutral-400">
            Nội dung văn bản sẽ hiển thị tại đây. Hãy điền thông tin bên trái, chọn mẫu chuẩn hoặc nhấn
            “AI soạn thảo tự động”.
          </div>
        )}
      </div>

      {/* Signature & receivers block */}
      <div className="mt-10 grid grid-cols-[48%_52%] gap-4 items-start">
        <div className="text-[12px] leading-[1.45]">
          {receiverLines.length > 0 && (
            <>
              <div className="font-bold italic mb-1">Nơi nhận:</div>
              {receiverLines.map((line, idx) => (
                <div key={idx}>{line}</div>
              ))}
            </>
          )}
        </div>

        <div className="text-center text-[13px] leading-[1.4]">
          {signerTitleLines.map((line, idx) => (
            <div key={idx} className="font-bold uppercase">
              {line}
            </div>
          ))}
          <div className="italic text-[12px] text-neutral-700 mt-0.5">(Ký, ghi rõ họ tên)</div>
          <div className="h-20" />
          {fields.signerName.trim() && (
            <div className="font-bold">{fields.signerName}</div>
          )}
        </div>
      </div>
    </article>
  );
};
