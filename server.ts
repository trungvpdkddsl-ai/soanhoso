import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import mammoth from 'mammoth';
import WordExtractor from 'word-extractor';
import JSZip from 'jszip';
import { DOMParser, XMLSerializer, type Element as XmlElement, type Node as XmlNode } from '@xmldom/xmldom';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '25mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-helium';

function decodeFileName(originalName: string): string {
  try {
    return Buffer.from(originalName, 'latin1').toString('utf8');
  } catch {
    return originalName;
  }
}

function getFriendlyGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid/i.test(raw)) {
    return {
      status: 400,
      message: 'Khóa API Gemini chưa hợp lệ. Vui lòng kiểm tra trong mục Settings > Secrets.',
    };
  }
  if (/PERMISSION_DENIED|403/i.test(raw)) {
    return {
      status: 403,
      message: 'Không có quyền truy cập Gemini API. Vui lòng kiểm tra khóa API trong Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message: 'Đã vượt giới hạn lượt gọi tạm thời. Vui lòng thử lại sau giây lát.',
    };
  }
  return {
    status: 500,
    message: `Lỗi xử lý AI: ${raw}`,
  };
}

// 1. Parse uploaded .doc, .docx, .pdf, .txt, or image files
app.post('/api/documents/parse', upload.array('files', 10), async (req: Request, res: Response) => {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Chưa nhận được tệp tin nào.' });
      return;
    }

    const extractor = new WordExtractor();
    const parsedResults = [];

    for (const file of files) {
      const fileName = decodeFileName(file.originalname);
      const ext = path.extname(fileName).toLowerCase();
      let fileType: 'doc' | 'docx' | 'pdf' | 'txt' | 'image' = 'txt';
      let extractedText = '';
      let base64Data: string | undefined;
      let note = '';

      if (ext === '.docx') {
        fileType = 'docx';
        const result = await mammoth.extractRawText({ buffer: file.buffer });
        extractedText = result.value.trim();
        note = extractedText
          ? 'Đã bóc tách văn bản từ tệp Word (.docx).'
          : 'Tệp .docx có thể chủ yếu chứa hình ảnh scan; vui lòng kiểm tra lại nội dung.';
      } else if (ext === '.doc') {
        fileType = 'doc';
        try {
          const doc = await extractor.extract(file.buffer);
          const parts = [
            doc.getHeaders({ includeFooters: false }),
            doc.getBody(),
            doc.getTextboxes({ includeHeadersAndFooters: false }),
            doc.getFootnotes(),
          ]
            .map((s) => (s || '').trim())
            .filter(Boolean);
          extractedText = parts.join('\n\n').trim();
          note = 'Đã đọc nội dung từ tệp Word cũ (.doc).';
        } catch (docErr) {
          const msg = docErr instanceof Error ? docErr.message : String(docErr);
          extractedText = '';
          note = `Không đọc được định dạng .doc này (${msg}). Bạn có thể lưu sang .docx hoặc dán nội dung trực tiếp.`;
        }
      } else if (ext === '.pdf') {
        fileType = 'pdf';
        base64Data = file.buffer.toString('base64');
        note = 'Tệp PDF sẽ được AI đọc trực tiếp toàn bộ trang (kể cả bản scan).';
      } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
        fileType = 'image';
        base64Data = file.buffer.toString('base64');
        note = 'Ảnh hồ sơ/Giấy chứng nhận sẽ được AI nhận diện trực tiếp.';
      } else {
        fileType = 'txt';
        extractedText = file.buffer.toString('utf8').trim();
        note = 'Đã đọc nội dung tệp văn bản thuần.';
      }

      parsedResults.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fileName,
        fileType,
        fileSize: file.size,
        mimeType: file.mimetype || (ext === '.pdf' ? 'application/pdf' : 'application/octet-stream'),
        extractedText,
        base64Data,
        uploadedAt: new Date().toISOString(),
        note,
      });
    }

    res.json({ files: parsedResults });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: `Lỗi đọc tệp tải lên: ${message}` });
  }
});

// 2. Analyze uploaded .doc/.docx/PDF documents & extract fields for Chuyển nhượng / Thừa kế / Tặng cho
app.post('/api/documents/analyze', async (req: Request, res: Response) => {
  try {
    const { sources, userContext } = req.body as {
      sources?: Array<{
        fileName: string;
        fileType: string;
        mimeType: string;
        extractedText?: string;
        base64Data?: string;
      }>;
      userContext?: string;
    };

    if ((!sources || sources.length === 0) && (!userContext || !userContext.trim())) {
      res.status(400).json({ error: 'Vui lòng tải lên ít nhất một tài liệu hoặc mô tả vấn đề.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập trong Settings > Secrets.',
      });
      return;
    }

    const contentBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'document'; mime_type: string; data: string }
    > = [];
    const textParts: string[] = [];

    for (const src of sources || []) {
      if (src.base64Data && src.fileType === 'image') {
        contentBlocks.push({
          type: 'image',
          mime_type: src.mimeType.startsWith('image/') ? src.mimeType : 'image/jpeg',
          data: src.base64Data,
        });
        textParts.push(`[Ảnh hồ sơ: ${src.fileName}]`);
      } else if (src.base64Data && src.fileType === 'pdf') {
        contentBlocks.push({
          type: 'document',
          mime_type: 'application/pdf',
          data: src.base64Data,
        });
        textParts.push(`[Tệp PDF: ${src.fileName}]`);
      } else if (src.extractedText && src.extractedText.trim()) {
        textParts.push(`--- NỘI DUNG TỆP: ${src.fileName} ---\n${src.extractedText.trim().slice(0, 45000)}`);
      }
    }

    if (userContext && userContext.trim()) {
      textParts.push(`--- GHI CHÚ CỦA NGƯỜI DÙNG ---\n${userContext.trim()}`);
    }

    contentBlocks.push({
      type: 'text',
      text: `Hãy đọc kỹ tài liệu trên và bóc tách chính xác dữ liệu cho bộ hồ sơ đất đai (chuyển nhượng, thừa kế hoặc tặng cho) theo Luật Đất đai 2024 và Nghị định 101/2024/NĐ-CP.\n\n${textParts.join('\n\n')}`,
    });

    const systemInstruction = `Bạn là chuyên viên Văn phòng Đăng ký đất đai Việt Nam.
Hãy phân tích tài liệu tải lên (.doc, .docx, PDF, ảnh sổ đỏ/CCCD) và:
1. Xác định thuộc thủ tục nào trong 3 loại ("chuyen-nhuong", "thua-ke", "tang-cho").
2. Tóm tắt ngắn gọn bản chất vụ việc và chỉ rõ thiếu sót/vướng mắc pháp lý.
3. Bóc tách trung thực các trường có trong tài liệu (KHÔNG bịa số liệu nếu không có — để chuỗi rỗng "").
4. Liệt kê thành phần hồ sơ cần kiểm tra.
Viết bằng tiếng Việt hành chính chuẩn mực.`;

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: systemInstruction,
      input: contentBlocks,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            detectedProcedure: { type: 'string' },
            detectedProcedureId: {
              type: 'string',
              description: 'Một trong: chuyen-nhuong, thua-ke, tang-cho',
            },
            urgencyNote: { type: 'string' },
            legalBases: { type: 'array', items: { type: 'string' } },
            issues: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string' },
                  title: { type: 'string' },
                  detail: { type: 'string' },
                  suggestion: { type: 'string' },
                },
                required: ['severity', 'title', 'detail', 'suggestion'],
              },
            },
            checklist: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  status: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['label', 'status', 'note'],
              },
            },
            extractedFields: {
              type: 'object',
              properties: {
                docPlace: { type: 'string' },
                receivingAgency: { type: 'string' },
                aFullName: { type: 'string' },
                aBirthDate: { type: 'string' },
                aIdNumber: { type: 'string' },
                aIssueDate: { type: 'string' },
                aIssuePlace: { type: 'string' },
                aAddress: { type: 'string' },
                bFullName: { type: 'string' },
                bBirthDate: { type: 'string' },
                bIdNumber: { type: 'string' },
                bIssueDate: { type: 'string' },
                bIssuePlace: { type: 'string' },
                bAddress: { type: 'string' },
                cFullName: { type: 'string' },
                cBirthDate: { type: 'string' },
                cIdNumber: { type: 'string' },
                cIssueDate: { type: 'string' },
                cAddress: { type: 'string' },
                parcelNumber: { type: 'string' },
                mapSheetNumber: { type: 'string' },
                totalArea: { type: 'string' },
                residentialArea: { type: 'string' },
                gardenArea: { type: 'string' },
                landPurpose: { type: 'string' },
                landDuration: { type: 'string' },
                landOrigin: { type: 'string' },
                parcelAddress: { type: 'string' },
                certSerial: { type: 'string' },
                certBookNumber: { type: 'string' },
                certIssueDate: { type: 'string' },
                certIssuer: { type: 'string' },
                transferPrice: { type: 'string' },
                relationship: { type: 'string' },
                deathDate: { type: 'string' },
                deathCertNumber: { type: 'string' },
              },
            },
            draftingGuidance: { type: 'string' },
          },
          required: [
            'summary',
            'detectedProcedure',
            'detectedProcedureId',
            'legalBases',
            'issues',
            'checklist',
            'extractedFields',
            'draftingGuidance',
          ],
        },
      },
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({ error: 'AI không trả về kết quả phân tích.' });
      return;
    }

    const parsed = JSON.parse(outputText);
    const validProcs = ['chuyen-nhuong', 'thua-ke', 'tang-cho'];
    if (!validProcs.includes(parsed.detectedProcedureId)) {
      parsed.detectedProcedureId = 'chuyen-nhuong';
    }

    res.json({
      analysis: {
        ...parsed,
        checklist: (parsed.checklist || []).map(
          (item: { label: string; status: string; note: string }, idx: number) => ({
            id: `chk-${idx}-${Date.now()}`,
            label: item.label,
            status:
              item.status === 'present' || item.status === 'missing' || item.status === 'verify'
                ? item.status
                : 'verify',
            note: item.note || '',
            checked: item.status === 'present',
          })
        ),
        analyzedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const mapped = getFriendlyGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 2b. Fast direct OCR for CCCD or Sổ đỏ (GCN) images/PDF — supports single multipart OR batch JSON (up to 3 images), zero server-side storage
app.post('/api/read', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập trong Settings > Secrets.',
      });
      return;
    }

    // Mode A: Batch JSON request matching original workflow ({ images: [...], mode?: 'batch' })
    const bodyImages = Array.isArray(req.body?.images) ? req.body.images : null;
    if (bodyImages && bodyImages.length > 0) {
      if (bodyImages.length > 3) {
        res.status(400).json({ error: 'Mỗi lượt quét chỉ gửi tối đa 3 ảnh.' });
        return;
      }

      const contentBlocks: Array<
        { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
      > = [];
      for (const item of bodyImages) {
        if (typeof item === 'string') {
          const match = item.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
          contentBlocks.push({
            type: 'image',
            mime_type: match ? match[1] : 'image/jpeg',
            data: match ? match[2] : item,
          });
        } else if (item && typeof item === 'object' && typeof item.data === 'string') {
          contentBlocks.push({
            type: 'image',
            mime_type: String(item.mimeType || item.media_type || 'image/jpeg'),
            data: item.data,
          });
        }
      }

      const batchPrompt =
        typeof req.body?.prompt === 'string' && req.body.prompt.trim()
          ? req.body.prompt.trim()
          : 'Đọc toàn bộ CCCD/CMND và Giấy chứng nhận quyền sử dụng đất (Sổ đỏ) trong các ảnh. Trả về JSON gồm danh sách people[] và thông tin đất land{}. Để chuỗi rỗng "" nếu không rõ.';

      contentBlocks.push({ type: 'text', text: batchPrompt });

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction:
          'Bạn là chuyên gia OCR giấy tờ tùy thân (CCCD/Căn cước/CMND) và Giấy chứng nhận QSDĐ (Sổ đỏ/Sổ hồng) Việt Nam. Chỉ trích xuất dữ liệu nhìn thấy rõ trên ảnh, không suy đoán hay bịa số. Ngày dạng dd/mm/yyyy, giới tính "Ông" (Nam) hoặc "Bà" (Nữ).',
        input: contentBlocks,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              people: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    gender: { type: 'string', description: 'Ông hoặc Bà' },
                    fullName: { type: 'string' },
                    birthDate: { type: 'string', description: 'dd/mm/yyyy' },
                    idType: { type: 'string', description: 'CCCD, Căn cước hoặc CMTND' },
                    idNumber: { type: 'string' },
                    issueDate: { type: 'string', description: 'dd/mm/yyyy' },
                    issuePlace: { type: 'string' },
                    address: { type: 'string' },
                  },
                },
              },
              land: {
                type: 'object',
                properties: {
                  parcelNumber: { type: 'string' },
                  mapSheetNumber: { type: 'string' },
                  mapSheet2Cap: { type: 'string' },
                  totalArea: { type: 'string' },
                  residentialArea: { type: 'string' },
                  gardenArea: { type: 'string' },
                  landPurpose: { type: 'string' },
                  landDuration: { type: 'string' },
                  hanCln: { type: 'string' },
                  landOrigin: { type: 'string' },
                  parcelAddress: { type: 'string' },
                  certSerial: { type: 'string' },
                  certBookNumber: { type: 'string' },
                  certIssueDate: { type: 'string' },
                  certIssuer: { type: 'string' },
                  attachedAssets: { type: 'string' },
                  ghiChu: { type: 'string' },
                  bienDong1: { type: 'string' },
                },
              },
            },
          },
        },
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Không đọc được kết quả từ nhóm ảnh. Vui lòng thử ảnh rõ hơn.' });
        return;
      }
      res.json({ docKind: 'batch', ...JSON.parse(text) });
      return;
    }

    // Mode B: Single multipart file upload
    const file = req.file;
    const docKind = String(req.body?.docKind || 'cccd').toLowerCase();
    if (!file) {
      res.status(400).json({ error: 'Vui lòng chọn ảnh hoặc file PDF để quét.' });
      return;
    }

    const base64Data = file.buffer.toString('base64');
    const isPdf =
      file.mimetype === 'application/pdf' ||
      path.extname(decodeFileName(file.originalname)).toLowerCase() === '.pdf';
    const mediaBlock = isPdf
      ? { type: 'document' as const, mime_type: 'application/pdf', data: base64Data }
      : {
          type: 'image' as const,
          mime_type: file.mimetype.startsWith('image/') ? file.mimetype : 'image/jpeg',
          data: base64Data,
        };

    if (docKind === 'gcn') {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction:
          'Bạn là công cụ OCR chuyên đọc Giấy chứng nhận quyền sử dụng đất (Sổ đỏ / Sổ hồng) Việt Nam. Chỉ bóc tách thông tin thực sự nhìn thấy trên ảnh, để chuỗi rỗng "" nếu mờ hoặc không có.',
        input: [
          mediaBlock,
          {
            type: 'text',
            text: 'Đọc và trả về thông tin thửa đất và Giấy chứng nhận trên ảnh này.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              parcelNumber: { type: 'string' },
              mapSheetNumber: { type: 'string' },
              mapSheet2Cap: { type: 'string' },
              totalArea: { type: 'string' },
              residentialArea: { type: 'string' },
              gardenArea: { type: 'string' },
              landPurpose: { type: 'string' },
              landDuration: { type: 'string' },
              hanCln: { type: 'string' },
              landOrigin: { type: 'string' },
              parcelAddress: { type: 'string' },
              certSerial: { type: 'string' },
              certBookNumber: { type: 'string' },
              certIssueDate: { type: 'string' },
              certIssuer: { type: 'string' },
              attachedAssets: { type: 'string' },
              ghiChu: { type: 'string' },
              bienDong1: { type: 'string' },
            },
          },
        },
      });
      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Không đọc được thông tin từ ảnh Sổ đỏ.' });
        return;
      }
      res.json({ docKind: 'gcn', data: JSON.parse(text) });
      return;
    }

    // Default: CCCD / Căn cước / CMND
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      store: false,
      system_instruction:
        'Bạn là công cụ OCR chuyên đọc Căn cước công dân (CCCD) / Căn cước / CMND Việt Nam. Trả về họ tên IN HOA, ngày dạng dd/mm/yyyy, giới tính "Ông" (Nam) hoặc "Bà" (Nữ). Để chuỗi rỗng "" nếu không rõ.',
      input: [
        mediaBlock,
        {
          type: 'text',
          text: 'Đọc thông tin trên ảnh CCCD/Căn cước/CMND này và trả về đúng định dạng JSON.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            gender: { type: 'string', description: 'Ông hoặc Bà' },
            fullName: { type: 'string' },
            birthDate: { type: 'string', description: 'dd/mm/yyyy' },
            idType: { type: 'string', description: 'CCCD, Căn cước hoặc CMTND' },
            idNumber: { type: 'string' },
            issueDate: { type: 'string', description: 'dd/mm/yyyy' },
            issuePlace: { type: 'string' },
            address: { type: 'string' },
          },
        },
      },
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'Không đọc được thông tin từ ảnh CCCD.' });
      return;
    }
    res.json({ docKind: 'cccd', data: JSON.parse(text) });
  } catch (err) {
    const mapped = getFriendlyGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 3. Export single or bundled multi-template .docx following Decree 30/2020/ND-CP
interface CoOwner14aPayloadRow {
  stt: number;
  fullName: string;
  birthYear: string;
  idType: string;
  idNumber: string;
  issueDate: string;
  issuePlace: string;
  address: string;
}

interface ExportDocPayload {
  title: string;
  subtitle?: string;
  headerMode?: 'national' | 'tax-form' | 'none';
  topFormLabel?: string;
  topItalicNote?: string;
  hideDateLine?: boolean;
  topDateLine?: string;
  signerDateLine?: string;
  plainSignerNames?: boolean;
  centerSignerHeading?: boolean;
  coOwners14aRows?: CoOwner14aPayloadRow[];
  formCode?: string;
  formSubtitle?: string;
  tncnPartyARows?: Array<{ stt: number; fullName: string; idNumber: string; birthYear: string; phone: string; share: string }>;
  tncnPartyBRows?: Array<{ stt: number; fullName: string; idNumber: string; birthYear: string; share: string }>;
  lptbCoOwnersRows?: Array<{ stt: number; fullName: string; idNumber: string; share: string }>;
  pnnTaxpayersRows?: Array<{ stt: number; fullName: string; idNumber: string; share: string }>;
  recipientLine?: string;
  docPlace?: string;
  docDatePhrase?: string;
  leftSignerTitle?: string;
  leftSignerHint?: string;
  leftSignerNote?: string;
  leftSignerName?: string;
  rightSignerTitle?: string;
  rightSignerHint?: string;
  rightSignerName?: string;
  body: string;
}

function noBorders() {
  return {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };
}

function thinBorder() {
  return {
    top: { style: BorderStyle.SINGLE, size: 4, color: '333333' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: '333333' },
    left: { style: BorderStyle.SINGLE, size: 4, color: '333333' },
    right: { style: BorderStyle.SINGLE, size: 4, color: '333333' },
  };
}

function buildTextRuns(
  text: string,
  sizeHalfPt = 26,
  defaultBold = false,
  defaultItalic = false,
  defaultUnderline = false
): TextRun[] {
  const runs: TextRun[] = [];
  const regex = /(\*\*\*[\s\S]+?\*\*\*|\*\*[\s\S]+?\*\*|__[\s\S]+?__|\*[^*\n]+?\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push(
        new TextRun({
          text: text.slice(lastIndex, match.index),
          font: 'Times New Roman',
          size: sizeHalfPt,
          bold: defaultBold,
          italics: defaultItalic,
          underline: defaultUnderline ? { type: UnderlineType.SINGLE } : undefined,
        })
      );
    }
    const token = match[0];
    if (token.startsWith('***') && token.endsWith('***')) {
      runs.push(...buildTextRuns(token.slice(3, -3), sizeHalfPt, true, true, defaultUnderline));
    } else if (token.startsWith('**') && token.endsWith('**')) {
      runs.push(...buildTextRuns(token.slice(2, -2), sizeHalfPt, true, defaultItalic, defaultUnderline));
    } else if (token.startsWith('__') && token.endsWith('__')) {
      runs.push(...buildTextRuns(token.slice(2, -2), sizeHalfPt, defaultBold, defaultItalic, true));
    } else if (token.startsWith('*') && token.endsWith('*')) {
      runs.push(...buildTextRuns(token.slice(1, -1), sizeHalfPt, defaultBold, true, defaultUnderline));
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    runs.push(
      new TextRun({
        text: text.slice(lastIndex),
        font: 'Times New Roman',
        size: sizeHalfPt,
        bold: defaultBold,
        italics: defaultItalic,
        underline: defaultUnderline ? { type: UnderlineType.SINGLE } : undefined,
      })
    );
  }

  return runs.length > 0
    ? runs
    : [
        new TextRun({
          text,
          font: 'Times New Roman',
          size: sizeHalfPt,
          bold: defaultBold,
          italics: defaultItalic,
          underline: defaultUnderline ? { type: UnderlineType.SINGLE } : undefined,
        }),
      ];
}

function buildCoOwners14aTable(rows: CoOwner14aPayloadRow[]): Table {
  const mkCell = (
    text: string,
    opts: {
      bold?: boolean;
      align?: (typeof AlignmentType)[keyof typeof AlignmentType];
      rowSpan?: number;
      columnSpan?: number;
      widthPct?: number;
      sizeHalfPt?: number;
    } = {}
  ) =>
    new TableCell({
      borders: thinBorder(),
      rowSpan: opts.rowSpan,
      columnSpan: opts.columnSpan,
      width: opts.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
      margins: { top: 65, bottom: 65, left: 70, right: 70 },
      children: [
        new Paragraph({
          alignment: opts.align ?? AlignmentType.CENTER,
          spacing: { before: 0, after: 0, line: 240 },
          children: [
            new TextRun({
              text,
              font: 'Times New Roman',
              size: opts.sizeHalfPt ?? 22,
              bold: Boolean(opts.bold),
            }),
          ],
        }),
      ],
    });

  const headerRow1 = new TableRow({
    children: [
      mkCell('STT', { bold: true, rowSpan: 2, widthPct: 6 }),
      mkCell('Tên người sử dụng đất, chủ sở hữu tài sản gắn liền với đất', {
        bold: true,
        rowSpan: 2,
        widthPct: 17,
      }),
      mkCell('Năm sinh', { bold: true, rowSpan: 2, widthPct: 9 }),
      mkCell('Giấy tờ pháp nhân, nhân thân', { bold: true, columnSpan: 4, widthPct: 46 }),
      mkCell('Địa chỉ', { bold: true, rowSpan: 2, widthPct: 22 }),
    ],
  });
  const headerRow2 = new TableRow({
    children: [
      mkCell('Loại giấy tờ', { bold: true, widthPct: 9 }),
      mkCell('Số', { bold: true, widthPct: 13 }),
      mkCell('Ngày, tháng, năm cấp', { bold: true, widthPct: 12 }),
      mkCell('Cơ quan cấp', { bold: true, widthPct: 12 }),
    ],
  });
  const indexRow = new TableRow({
    children: ['(1)', '(2)', '(3)', '(4)', '(5)', '(6)', '(7)', '(8)'].map((lbl) =>
      mkCell(lbl, { sizeHalfPt: 20 })
    ),
  });
  const dataRows = rows.map(
    (r) =>
      new TableRow({
        children: [
          mkCell(String(r.stt)),
          mkCell(r.fullName || '', { align: AlignmentType.LEFT }),
          mkCell(r.birthYear || ''),
          mkCell(r.idType || ''),
          mkCell(r.idNumber || ''),
          mkCell(r.issueDate || ''),
          mkCell(r.issuePlace || ''),
          mkCell(r.address || '', { align: AlignmentType.LEFT }),
        ],
      })
  );
  const blankRow = new TableRow({
    children: Array.from({ length: 8 }).map(() => mkCell(' ')),
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow1, headerRow2, indexRow, ...dataRows, blankRow],
  });
}

function buildSimpleTaxTable(
  headers: Array<{ label: string; widthPct: number }>,
  rows: string[][],
  sizeHalfPt = 21
): Table {
  const mk = (text: string, opts: { bold?: boolean; widthPct?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}) =>
    new TableCell({
      borders: thinBorder(),
      width: opts.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
      margins: { top: 55, bottom: 55, left: 65, right: 65 },
      children: [
        new Paragraph({
          alignment: opts.align ?? AlignmentType.CENTER,
          spacing: { before: 0, after: 0, line: 230 },
          children: [new TextRun({ text, font: 'Times New Roman', size: sizeHalfPt, bold: Boolean(opts.bold) })],
        }),
      ],
    });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ children: headers.map((h) => mk(h.label, { bold: true, widthPct: h.widthPct })) }),
      ...rows.map((cells) => new TableRow({ children: cells.map((c, idx) => mk(c, { align: idx === 1 ? AlignmentType.LEFT : AlignmentType.CENTER })) })),
      new TableRow({ children: headers.map(() => mk(' ')) }),
    ],
  });
}

function buildTncnPartyTable(
  isPartyA: boolean,
  rows: Array<{ stt: number; fullName: string; idNumber: string; birthYear: string; phone?: string; share: string }>
): Table {
  const mk = (
    text: string,
    opts: { bold?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; rowSpan?: number; columnSpan?: number; widthPct?: number; sizeHalfPt?: number } = {}
  ) =>
    new TableCell({
      borders: thinBorder(),
      rowSpan: opts.rowSpan,
      columnSpan: opts.columnSpan,
      width: opts.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
      margins: { top: 45, bottom: 45, left: 45, right: 45 },
      children: [
        new Paragraph({
          alignment: opts.align ?? AlignmentType.CENTER,
          spacing: { before: 0, after: 0, line: 220 },
          children: [new TextRun({ text, font: 'Times New Roman', size: opts.sizeHalfPt ?? 19, bold: Boolean(opts.bold) })],
        }),
      ],
    });

  const colCount = isPartyA ? 10 : 8;
  const headerRow1 = new TableRow({
    children: isPartyA
      ? [
          mk('STT', { bold: true, rowSpan: 2, widthPct: 5 }),
          mk('Họ và tên', { bold: true, rowSpan: 2, widthPct: 17 }),
          mk('Mã số thuế/Số định danh cá nhân', { bold: true, rowSpan: 2, widthPct: 15 }),
          mk('Ngày, tháng, năm sinh', { bold: true, rowSpan: 2, widthPct: 8 }),
          mk('Hộ chiếu (trường hợp cá nhân không có quốc tịch Việt Nam)', { bold: true, columnSpan: 3, widthPct: 27 }),
          mk('Điện thoại', { bold: true, rowSpan: 2, widthPct: 9 }),
          mk('Email', { bold: true, rowSpan: 2, widthPct: 8 }),
          mk('Diện tích sử dụng/Tỷ lệ sở hữu (%)', { bold: true, rowSpan: 2, widthPct: 11 }),
        ]
      : [
          mk('STT', { bold: true, rowSpan: 2, widthPct: 6 }),
          mk('Họ và tên', { bold: true, rowSpan: 2, widthPct: 21 }),
          mk('Mã số thuế/Số định danh cá nhân', { bold: true, rowSpan: 2, widthPct: 20 }),
          mk('Ngày, tháng, năm sinh', { bold: true, rowSpan: 2, widthPct: 10 }),
          mk('Hộ chiếu (trường hợp cá nhân không có quốc tịch Việt Nam)', { bold: true, columnSpan: 3, widthPct: 30 }),
          mk('Tỷ lệ sở hữu (%)', { bold: true, rowSpan: 2, widthPct: 13 }),
        ],
  });
  const headerRow2 = new TableRow({
    children: [
      mk('Số', { bold: true, widthPct: isPartyA ? 9 : 10 }),
      mk('Ngày cấp', { bold: true, widthPct: isPartyA ? 9 : 10 }),
      mk('Nơi cấp', { bold: true, widthPct: isPartyA ? 9 : 10 }),
    ],
  });
  const indexLabels = isPartyA
    ? ['[04.1]', '[04.2]', '[04.3]', '[04.4]', '[04.5]', '[04.6]', '[04.7]', '[04.8]', '[04.9]', '[04.10]']
    : ['[11.1]', '[11.2]', '[11.3]', '[11.4]', '[11.5]', '[11.6]', '[11.7]', '[11.8]'];
  const indexRow = new TableRow({ children: indexLabels.map((lbl) => mk(lbl, { bold: true, sizeHalfPt: 18 })) });
  const dataRows = rows.map(
    (r) =>
      new TableRow({
        children: isPartyA
          ? [
              mk(String(r.stt)),
              mk(r.fullName || '', { align: AlignmentType.LEFT }),
              mk(r.idNumber || ''),
              mk(r.birthYear || ''),
              mk(''),
              mk(''),
              mk(''),
              mk(r.phone || ''),
              mk(''),
              mk(r.share || '', { bold: true }),
            ]
          : [
              mk(String(r.stt)),
              mk(r.fullName || '', { align: AlignmentType.LEFT }),
              mk(r.idNumber || ''),
              mk(r.birthYear || ''),
              mk(''),
              mk(''),
              mk(''),
              mk(r.share || '', { bold: true }),
            ],
      })
  );
  const blankRow = new TableRow({ children: Array.from({ length: colCount }).map(() => mk(' ')) });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow1, headerRow2, indexRow, ...dataRows, blankRow],
  });
}

function parseBodyToDocxElements(
  bodyContent: string,
  docMeta: Partial<ExportDocPayload> = {}
): Array<Paragraph | Table> {
  const elements: Array<Paragraph | Table> = [];
  const lines = bodyContent.replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i].trim();
    if (!rawLine) {
      i++;
      continue;
    }

    if (rawLine === '[[CO_OWNERS_TABLE_14A]]') {
      elements.push(buildCoOwners14aTable(docMeta.coOwners14aRows || []));
      i++;
      continue;
    }
    if (rawLine === '[[LPTB_CO_OWNERS_TABLE]]') {
      const lptbRows = (docMeta.lptbCoOwnersRows || []).map((r) => [String(r.stt), r.fullName, r.idNumber, r.idNumber, r.share]);
      elements.push(
        buildSimpleTaxTable(
          [
            { label: 'STT', widthPct: 8 },
            { label: 'Tên tổ chức/cá nhân đồng sở hữu', widthPct: 30 },
            { label: 'Mã số thuế', widthPct: 20 },
            { label: 'Số định danh cá nhân /Số hộ chiếu', widthPct: 25 },
            { label: 'Tỷ lệ sở hữu (%)', widthPct: 17 },
          ],
          lptbRows.length > 0 ? lptbRows : [[' ', ' ', ' ', ' ', ' ']]
        )
      );
      i++;
      continue;
    }
    if (rawLine === '[[PNN_TAXPAYERS_TABLE]]') {
      const pnnRows = (docMeta.pnnTaxpayersRows || []).map((r) => [String(r.stt), r.fullName, r.idNumber, r.idNumber, r.share]);
      elements.push(
        buildSimpleTaxTable(
          [
            { label: 'STT', widthPct: 8 },
            { label: 'Họ và tên', widthPct: 28 },
            { label: 'Mã số thuế', widthPct: 22 },
            { label: 'Số định danh cá nhân/ Số hộ chiếu', widthPct: 28 },
            { label: 'Tỷ lệ', widthPct: 14 },
          ],
          pnnRows
        )
      );
      i++;
      continue;
    }
    if (rawLine === '[[TNCN_PARTY_A_TABLE]]') {
      elements.push(buildTncnPartyTable(true, docMeta.tncnPartyARows || []));
      i++;
      continue;
    }
    if (rawLine === '[[TNCN_PARTY_B_TABLE]]') {
      elements.push(buildTncnPartyTable(false, docMeta.tncnPartyBRows || []));
      i++;
      continue;
    }

    if (rawLine.startsWith('|') && rawLine.endsWith('|')) {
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
        const colWidthPct = Math.floor(100 / colCount);

        elements.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: parsedRows.map(
              (cells, rowIdx) =>
                new TableRow({
                  tableHeader: rowIdx === 0,
                  children: Array.from({ length: colCount }).map((_, cIdx) => (
                    new TableCell({
                      borders: thinBorder(),
                      width: { size: colWidthPct, type: WidthType.PERCENTAGE },
                      shading: rowIdx === 0 ? { fill: 'F2F4F7' } : undefined,
                      margins: { top: 70, bottom: 70, left: 90, right: 90 },
                      children: [
                        new Paragraph({
                          alignment: rowIdx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                          spacing: { before: 30, after: 30 },
                          children: buildTextRuns(cells[cIdx] ?? '', 23, rowIdx === 0, false),
                        }),
                      ],
                    })
                  )),
                })
            ),
          })
        );
        elements.push(new Paragraph({ spacing: { before: 60, after: 60 }, children: [] }));
      }
      continue;
    }

    const alignMatch = rawLine.match(/^\[(left|center|right|justify)\]\s*/i);
    const customAlign = alignMatch ? alignMatch[1].toLowerCase() : null;
    const line = alignMatch ? rawLine.slice(alignMatch[0].length) : rawLine;

    const mappedAlign =
      customAlign === 'center'
        ? AlignmentType.CENTER
        : customAlign === 'right'
          ? AlignmentType.RIGHT
          : customAlign === 'left'
            ? AlignmentType.LEFT
            : customAlign === 'justify'
              ? AlignmentType.JUSTIFIED
              : null;

    const isMajorHeading = /^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/.test(line) || /^Điều\s+\d+/i.test(line);
    if (isMajorHeading) {
      elements.push(
        new Paragraph({
          alignment: mappedAlign ?? AlignmentType.LEFT,
          spacing: { before: 150, after: 60, line: 290 },
          children: buildTextRuns(line, 26, true, false),
        })
      );
    } else if (/^[-•]\s+/.test(line)) {
      elements.push(
        new Paragraph({
          alignment: mappedAlign ?? AlignmentType.JUSTIFIED,
          indent: mappedAlign === AlignmentType.CENTER || mappedAlign === AlignmentType.RIGHT
            ? undefined
            : { left: 360, hanging: 180 },
          spacing: { before: 35, after: 55, line: 305 },
          children: buildTextRuns(`- ${line.replace(/^[-•]\s+/, '')}`, 26, false, false),
        })
      );
    } else {
      elements.push(
        new Paragraph({
          alignment: mappedAlign ?? AlignmentType.JUSTIFIED,
          indent:
            mappedAlign === AlignmentType.CENTER ||
            mappedAlign === AlignmentType.RIGHT ||
            mappedAlign === AlignmentType.LEFT
              ? undefined
              : { firstLine: 520 },
          spacing: { before: 45, after: 65, line: 315 },
          children: buildTextRuns(line, 26, false, false),
        })
      );
    }
    i++;
  }

  return elements;
}

function buildSingleDocElements(docData: ExportDocPayload): Array<Paragraph | Table> {
  const els: Array<Paragraph | Table> = [];
  const headerMode = docData.headerMode ?? 'national';
  const dateLine = [docData.docPlace?.trim(), docData.docDatePhrase?.trim()].filter(Boolean).join(', ');

  if (headerMode === 'none' && docData.topItalicNote) {
    els.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: docData.topItalicNote,
            font: 'Times New Roman',
            size: 22,
            italics: true,
          }),
        ],
      })
    );
  }

  if (headerMode === 'national') {
    if (docData.topFormLabel) {
      els.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: docData.topFormLabel,
              font: 'Times New Roman',
              size: 24,
              bold: true,
            }),
          ],
        })
      );
    }
    els.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
            font: 'Times New Roman',
            size: 25,
            bold: true,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: 'Độc lập - Tự do - Hạnh phúc',
            font: 'Times New Roman',
            size: 26,
            bold: true,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        children: [
          new TextRun({ text: '————————————', font: 'Times New Roman', size: 20 }),
        ],
      })
    );
    if (!docData.hideDateLine && dateLine) {
      els.push(
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 80 },
          children: [
            new TextRun({ text: dateLine, font: 'Times New Roman', size: 24, italics: true }),
          ],
        })
      );
    }
  } else if (headerMode === 'tax-form') {
    els.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: noBorders(),
        rows: [
          new TableRow({
            children: [
              new TableCell({
                borders: noBorders(),
                width: { size: 64, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: [] })],
              }),
              new TableCell({
                borders: thinBorder(),
                width: { size: 36, type: WidthType.PERCENTAGE },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 20 },
                    children: [
                      new TextRun({
                        text: docData.formCode || '',
                        font: 'Times New Roman',
                        size: 21,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: docData.formSubtitle || '(Ban hành theo TT80/2021)',
                        font: 'Times New Roman',
                        size: 18,
                        italics: true,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 20 },
        children: [
          new TextRun({
            text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
            font: 'Times New Roman',
            size: 25,
            bold: true,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: 'Độc lập - Tự do - Hạnh phúc',
            font: 'Times New Roman',
            size: 26,
            bold: true,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        children: [
          new TextRun({ text: '————————————', font: 'Times New Roman', size: 20 }),
        ],
      })
    );
  }

  if (docData.topDateLine) {
    els.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 40 },
        children: [
          new TextRun({
            text: docData.topDateLine,
            font: 'Times New Roman',
            size: 25,
            italics: true,
          }),
        ],
      })
    );
  }

  if (docData.title) {
    const titleLines = docData.title.split('\n').map((l) => l.trim()).filter(Boolean);
    titleLines.forEach((tLine, idx) => {
      els.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: {
            before: idx === 0 ? 140 : 0,
            after: idx === titleLines.length - 1 ? 40 : 10,
          },
          children: [
            new TextRun({
              text: tLine.toUpperCase(),
              font: 'Times New Roman',
              size: 28,
              bold: true,
            }),
          ],
        })
      );
    });
  }
  if (docData.subtitle) {
    els.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: docData.subtitle,
            font: 'Times New Roman',
            size: 23,
            italics: true,
          }),
        ],
      })
    );
  }
  if (docData.recipientLine) {
    els.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
        children: [
          new TextRun({ text: 'Kính gửi: ', font: 'Times New Roman', size: 26, bold: true }),
          new TextRun({ text: docData.recipientLine, font: 'Times New Roman', size: 26 }),
        ],
      })
    );
  }

  els.push(...parseBodyToDocxElements(docData.body || '', docData));

  if (docData.centerSignerHeading) {
    if (docData.signerDateLine) {
      els.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 280, after: 40 },
          children: [
            new TextRun({
              text: docData.signerDateLine,
              font: 'Times New Roman',
              size: 24,
              italics: true,
            }),
          ],
        })
      );
    }
    if (docData.rightSignerTitle) {
      els.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: docData.signerDateLine ? 20 : 240, after: 20 },
          children: [
            new TextRun({
              text: docData.rightSignerTitle,
              font: 'Times New Roman',
              size: 24,
              bold: true,
            }),
          ],
        })
      );
    }
    if (docData.rightSignerHint) {
      els.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 900 },
          children: [
            new TextRun({
              text: docData.rightSignerHint,
              font: 'Times New Roman',
              size: 22,
              italics: true,
            }),
          ],
        })
      );
    }
    const multiNames = (docData.leftSignerName || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (multiNames.length > 0) {
      const colPct = Math.floor(100 / multiNames.length);
      els.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: noBorders(),
          rows: [
            new TableRow({
              children: multiNames.map(
                (nm) =>
                  new TableCell({
                    borders: noBorders(),
                    width: { size: colPct, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({
                            text: nm,
                            font: 'Times New Roman',
                            size: 24,
                            bold: !docData.plainSignerNames,
                          }),
                        ],
                      }),
                    ],
                  })
              ),
            }),
          ],
        })
      );
    }
    return els;
  }

  els.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: noBorders(),
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: noBorders(),
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                ...(docData.leftSignerTitle
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 240, after: 20 },
                        children: [
                          new TextRun({
                            text: docData.plainSignerNames
                              ? docData.leftSignerTitle
                              : docData.leftSignerTitle.toUpperCase(),
                            font: 'Times New Roman',
                            size: 24,
                            bold: true,
                          }),
                        ],
                      }),
                    ]
                  : []),
                ...(docData.leftSignerHint
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: docData.leftSignerName?.trim() ? 900 : 700 },
                        children: [
                          new TextRun({
                            text: docData.leftSignerHint,
                            font: 'Times New Roman',
                            size: 22,
                            italics: true,
                          }),
                        ],
                      }),
                    ]
                  : docData.leftSignerNote
                    ? docData.leftSignerNote.split('\n').map(
                        (ln) =>
                          new Paragraph({
                            alignment: AlignmentType.LEFT,
                            spacing: { before: 40, after: 40 },
                            children: [
                              new TextRun({
                                text: ln,
                                font: 'Times New Roman',
                                size: 22,
                              }),
                            ],
                          })
                      )
                    : docData.leftSignerTitle
                      ? [new Paragraph({ spacing: { after: docData.leftSignerName?.trim() ? 900 : 700 }, children: [] })]
                      : [new Paragraph({ children: [] })]),
                ...(docData.leftSignerName || '')
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map(
                    (signerName) =>
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 40 },
                        children: [
                          new TextRun({
                            text: signerName,
                            font: 'Times New Roman',
                            size: 24,
                            bold: !docData.plainSignerNames,
                          }),
                        ],
                      })
                  ),
              ],
            }),
            new TableCell({
              borders: noBorders(),
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                ...(docData.signerDateLine
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 200, after: 20 },
                        children: [
                          new TextRun({
                            text: docData.signerDateLine,
                            font: 'Times New Roman',
                            size: 23,
                            italics: true,
                          }),
                        ],
                      }),
                    ]
                  : []),
                ...(docData.rightSignerTitle
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: docData.signerDateLine ? 20 : 240, after: 20 },
                        children: [
                          new TextRun({
                            text: docData.plainSignerNames
                              ? docData.rightSignerTitle
                              : docData.rightSignerTitle.toUpperCase(),
                            font: 'Times New Roman',
                            size: 24,
                            bold: true,
                          }),
                        ],
                      }),
                    ]
                  : []),
                ...(docData.rightSignerTitle || docData.rightSignerHint
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: docData.rightSignerName?.trim() ? 900 : 700 },
                        children: docData.rightSignerHint
                          ? [
                              new TextRun({
                                text: docData.rightSignerHint,
                                font: 'Times New Roman',
                                size: 22,
                                italics: true,
                              }),
                            ]
                          : [],
                      }),
                    ]
                  : [new Paragraph({ children: [] })]),
                ...(docData.rightSignerName || '')
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map(
                    (signerName) =>
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 40 },
                        children: [
                          new TextRun({
                            text: signerName,
                            font: 'Times New Roman',
                            size: 24,
                            bold: !docData.plainSignerNames,
                          }),
                        ],
                      })
                  ),
              ],
            }),
          ],
        }),
      ],
    })
  );

  return els;
}

app.post('/api/documents/export-docx', async (req: Request, res: Response) => {
  try {
    const { documents, fileName } = req.body as {
      documents?: ExportDocPayload[];
      fileName?: string;
    };

    if (!Array.isArray(documents) || documents.length === 0) {
      res.status(400).json({ error: 'Không có nội dung mẫu văn bản để xuất Word.' });
      return;
    }

    const allChildren: Array<Paragraph | Table> = [];
    documents.forEach((docItem, idx) => {
      if (idx > 0) {
        allChildren.push(new Paragraph({ children: [new PageBreak()] }));
      }
      allChildren.push(...buildSingleDocElements(docItem));
    });

    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 }, // A4
              margin: { top: 1080, bottom: 1080, left: 1580, right: 850 }, // Decree 30/2020
            },
          },
          children: allChildren,
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    const safeBase = (fileName || 'ho-so-dat-dai')
      .replace(/[^a-zA-Z0-9_\-\u00C0-\u024F\u1E00-\u1EFF\s]/g, '')
      .trim()
      .replace(/\s+/g, '-');

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ho-so-dat-dai.docx"; filename*=UTF-8''${encodeURIComponent(`${safeBase || 'ho-so-dat-dai'}.docx`)}`
    );
    res.send(buffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: `Lỗi xuất tệp Word (.docx): ${message}` });
  }
});

// 4. Export REAL embedded base-dossier.docx template with all 82 placeholders, conditional section removal, and fixed gift/inherit DOM transforms
const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

function getElementChildren(parent: XmlElement): XmlElement[] {
  const out: XmlElement[] = [];
  for (let i = 0; i < parent.childNodes.length; i++) {
    const n = parent.childNodes[i];
    if (n && n.nodeType === 1) out.push(n as XmlElement);
  }
  return out;
}

function replaceTextInElement(el: XmlElement, replacer: (text: string) => string): void {
  const textNodes = el.getElementsByTagNameNS(WORD_NS, 't');
  for (let i = 0; i < textNodes.length; i++) {
    const t = textNodes[i];
    const current = t.textContent ?? '';
    const next = replacer(current);
    if (next !== current) {
      t.textContent = next;
    }
  }
}

app.post('/api/documents/export-real-docx', async (req: Request, res: Response) => {
  try {
    const {
      vars,
      procedureId,
      hasCamKet,
      hasPoa,
      fileName,
    } = req.body as {
      vars?: Record<string, string>;
      procedureId?: 'chuyen-nhuong' | 'tang-cho' | 'thua-ke';
      hasCamKet?: boolean;
      hasPoa?: boolean;
      fileName?: string;
    };

    if (!vars || typeof vars !== 'object') {
      res.status(400).json({ error: 'Thiếu dữ liệu trường biểu mẫu (vars).' });
      return;
    }

    const templatePath = path.resolve(process.cwd(), 'templates', 'base-dossier.docx');
    if (!fs.existsSync(templatePath)) {
      res.status(500).json({ error: 'Không tìm thấy tệp mẫu gốc templates/base-dossier.docx.' });
      return;
    }

    const templateBuf = fs.readFileSync(templatePath);
    const zip = await JSZip.loadAsync(templateBuf);
    const docXmlEntry = zip.file('word/document.xml');
    if (!docXmlEntry) {
      res.status(500).json({ error: 'Tệp mẫu Word không có word/document.xml.' });
      return;
    }

    const xmlStr = await docXmlEntry.async('string');
    const xmlDoc = new DOMParser().parseFromString(xmlStr, 'application/xml');
    const body = xmlDoc.getElementsByTagNameNS(WORD_NS, 'body')[0];
    if (!body) {
      res.status(500).json({ error: 'Cấu trúc word/document.xml không hợp lệ.' });
      return;
    }

    // Step 1: Remove Văn bản cam kết section cleanly WITHOUT deleting Mẫu 03/BĐS-TNCN header or Giấy ủy quyền
    if (!hasCamKet) {
      const kids = getElementChildren(body);
      const ckTitleIdx = kids.findIndex((el) => /VĂN BẢN CAM KẾT/i.test(el.textContent || ''));
      if (ckTitleIdx > -1) {
        let start = ckTitleIdx;
        while (start > 0 && !/CỘNG HO[ÀA]/i.test(kids[start - 1].textContent || '')) {
          start--;
        }
        if (start > 0) start--;
        // Stop BEFORE the floating 03/BĐS-TNCN marker or GIẤY ỦY QUYỀN / TỜ KHAI THUẾ THU NHẬP
        let end = kids.findIndex(
          (el, idx) =>
            idx > ckTitleIdx &&
            /(03\/BĐS-TNCN|GIẤY ỦY QUYỀN|TỜ KHAI THUẾ THU NHẬP)/i.test(el.textContent || '')
        );
        if (end > start) {
          for (let i = start; i < end; i++) {
            const node = kids[i];
            if (node.parentNode) node.parentNode.removeChild(node);
          }
        }
      }
    }

    // Step 2: Remove Giấy ủy quyền section independently when !hasPoa
    if (!hasPoa) {
      const kids = getElementChildren(body);
      const poaTitleIdx = kids.findIndex((el) => /GIẤY ỦY QUYỀN/i.test(el.textContent || ''));
      if (poaTitleIdx > -1) {
        let start = poaTitleIdx;
        while (start > 0 && !/CỘNG HO[ÀA]/i.test(kids[start - 1].textContent || '')) {
          start--;
        }
        if (start > 0) start--;
        const end = kids.findIndex(
          (el, idx) => idx > poaTitleIdx && /TỜ KHAI THUẾ THU NHẬP CÁ NHÂN/i.test(el.textContent || '')
        );
        if (end > start) {
          for (let i = start; i < end; i++) {
            const node = kids[i];
            if (node.parentNode) node.parentNode.removeChild(node);
          }
        }
      }
    }

    // Step 3: Populate all 82 {{key}} placeholders and remove empty optional lines (ghi_chu, bien_dong1, vn2000_note)
    const optionalBlankKeys = new Set(['ghi_chu', 'bien_dong1', 'vn2000_note', 'tach_thua']);
    const tNodes = Array.from(xmlDoc.getElementsByTagNameNS(WORD_NS, 't'));
    const paragraphsToRemove = new Set<XmlNode>();

    for (const t of tNodes) {
      const orig = t.textContent ?? '';
      if (!orig.includes('{{')) continue;

      const soloMatch = orig.trim().match(/^\{\{(\w+)\}\}$/);
      if (soloMatch && optionalBlankKeys.has(soloMatch[1]) && !(vars[soloMatch[1]] || '').trim()) {
        // Walk up to enclosing <w:p>
        let p: XmlNode | null = t.parentNode;
        while (p && p.nodeName !== 'w:p' && (p as XmlElement).localName !== 'p') p = p.parentNode;
        if (p && p.parentNode) paragraphsToRemove.add(p);
        continue;
      }

      t.textContent = orig.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
        const val = vars[key];
        if (typeof val === 'string' && val.trim().length > 0) return val;
        if (optionalBlankKeys.has(key)) return '';
        return '..........';
      });
    }

    paragraphsToRemove.forEach((p) => {
      if (p.parentNode) p.parentNode.removeChild(p);
    });

    // Step 4: Procedure-specific wording & DOM structural edits BEFORE serializing XML (fixes original bug!)
    if (procedureId === 'tang-cho') {
      const kidsBefore = getElementChildren(body);
      const d2Idx = kidsBefore.findIndex((el, idx) => {
        const t = (el.textContent || '').trim();
        const nextText = kidsBefore[Math.min(kidsBefore.length - 1, idx + 1)]?.textContent || '';
        return /^ĐIỀU\s*2\b/i.test(t) && /GIÁ|THANH TOÁN/i.test(nextText);
      });
      const d3Idx =
        d2Idx > -1
          ? kidsBefore.findIndex((el, idx) => idx > d2Idx && /^ĐIỀU\s*3\b/i.test((el.textContent || '').trim()))
          : -1;

      if (d2Idx > -1 && d3Idx > d2Idx) {
        for (let i = d2Idx; i < d3Idx; i++) {
          const node = kidsBefore[i];
          if (node.parentNode) node.parentNode.removeChild(node);
        }
        // Renumber ĐIỀU 3..7 -> ĐIỀU 2..6 directly on DOM before serialization
        const kidsAfter = getElementChildren(body);
        for (const el of kidsAfter) {
          const txt = (el.textContent || '').trim();
          const m = txt.match(/^ĐIỀU\s+([3-7])\b/i);
          if (m) {
            const newNum = parseInt(m[1], 10) - 1;
            replaceTextInElement(el, (s) => s.replace(/ĐIỀU\s+[3-7]\b/i, `ĐIỀU ${newNum}`));
          }
        }
      }
    }

    let finalXml = new XMLSerializer().serializeToString(xmlDoc);

    if (procedureId === 'tang-cho') {
      finalXml = finalXml
        .replace(/HỢP ĐỒNG CHUYỂN NHƯỢNG QUYỀN SỬ DỤNG ĐẤT/g, 'HỢP ĐỒNG TẶNG CHO QUYỀN SỬ DỤNG ĐẤT')
        .replace(/Hợp đồng chuyển nhượng quyền sử dụng đất/gi, 'Hợp đồng tặng cho quyền sử dụng đất')
        .replace(/Hợp đồng chuyển nhượng QSDĐ/gi, 'Hợp đồng tặng cho QSDĐ')
        .replace(/Bên nhận chuyển nhượng/gi, 'Bên nhận tặng cho')
        .replace(/Bên chuyển nhượng/gi, 'Bên tặng cho')
        .replace(/nhận chuyển nhượng/gi, 'nhận tặng cho')
        .replace(/chuyển nhượng quyền sử dụng đất/gi, 'tặng cho quyền sử dụng đất')
        .replace(/Phần đất chuyển nhượng/gi, 'Phần đất tặng cho')
        .replace(/thửa chuyển nhượng/gi, 'thửa tặng cho')
        .replace(/chuyển nhượng/gi, 'tặng cho');
    } else if (procedureId === 'thua-ke') {
      finalXml = finalXml
        .replace(/HỢP ĐỒNG CHUYỂN NHƯỢNG QUYỀN SỬ DỤNG ĐẤT/g, 'VĂN BẢN THỎA THUẬN PHÂN CHIA DI SẢN THỪA KẾ')
        .replace(/Hợp đồng chuyển nhượng QSDĐ/gi, 'Văn bản khai nhận/phân chia di sản thừa kế QSDĐ')
        .replace(/Bên nhận chuyển nhượng/gi, 'Người nhận di sản thừa kế')
        .replace(/Bên chuyển nhượng/gi, 'Người để lại di sản thừa kế')
        .replace(/nhận chuyển nhượng/gi, 'nhận thừa kế')
        .replace(/chuyển nhượng quyền sử dụng đất/gi, 'nhận di sản thừa kế quyền sử dụng đất');
    }

    zip.file('word/document.xml', finalXml);
    const outBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

    const prefix =
      procedureId === 'tang-cho'
        ? 'Ho_so_tang_cho_'
        : procedureId === 'thua-ke'
          ? 'Ho_so_thua_ke_'
          : 'Ho_so_chuyen_nhuong_';
    const rawBase = fileName || `${prefix}${vars.b_ten || 'ben_B'}_${vars.thua || ''}`;
    const safeBase = rawBase
      .replace(/[^a-zA-Z0-9_\-\u00C0-\u024F\u1E00-\u1EFF\s]/g, '')
      .trim()
      .replace(/\s+/g, '_');

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ho-so-dat-dai.docx"; filename*=UTF-8''${encodeURIComponent(`${safeBase || 'ho-so-dat-dai'}.docx`)}`
    );
    res.send(outBuffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: `Lỗi xuất tệp Word mẫu gốc: ${message}` });
  }
});

// Vite dev middleware or production static serving
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hồ Sơ Đất Đai server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
