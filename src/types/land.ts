export type DossierStatus = 'draft' | 'reviewing' | 'completed';

export type ViewMode = 'analyze' | 'draft' | 'templates' | 'saved';

export type DocumentKind =
  | 'don-dang-ky-bien-dong'
  | 'don-dang-ky-lan-dau'
  | 'don-tach-hop-thua'
  | 'to-trinh'
  | 'phieu-chuyen-tt'
  | 'bien-ban-thuc-dia'
  | 'cong-van-huong-dan';

export interface UploadedSourceDoc {
  id: string;
  fileName: string;
  fileType: 'doc' | 'docx' | 'pdf' | 'txt' | 'image' | 'pasted';
  fileSize: number;
  mimeType: string;
  extractedText: string;
  base64Data?: string;
  uploadedAt: string;
  note?: string;
}

export interface DossierFields {
  // Header & authority (Nghị định 30/2020/NĐ-CP)
  parentAgency: string;
  issuingAgency: string;
  documentNumber: string;
  place: string;
  documentDate: string;
  recipient: string;
  documentTitle: string;
  documentSubtitle: string;

  // Land user information
  ownerName: string;
  ownerBirthYear: string;
  ownerIdNumber: string;
  ownerIdDate: string;
  ownerIdPlace: string;
  ownerAddress: string;
  ownerPhone: string;
  coOwnerInfo: string;

  // Parcel & Certificate (GCN) information
  parcelNumber: string;
  mapSheetNumber: string;
  parcelAddress: string;
  areaSqm: string;
  areaInWords: string;
  sharedAreaSqm: string;
  privateAreaSqm: string;
  landUsePurpose: string;
  landUseDuration: string;
  landUseOrigin: string;
  certSerial: string;
  certBookNumber: string;
  certIssueDate: string;
  certIssuer: string;

  // Procedure details
  procedureSummary: string;
  changeContent: string;
  legalBases: string;
  attachedDocuments: string;

  // Signature block
  receivers: string;
  signerTitle: string;
  signerName: string;
  showNationalHeader: boolean;
}

export interface ChecklistItem {
  id: string;
  label: string;
  status: 'present' | 'missing' | 'verify';
  note: string;
  checked: boolean;
}

export interface AnalysisIssue {
  severity: 'high' | 'medium' | 'info';
  title: string;
  detail: string;
  suggestion: string;
}

export interface DocumentAnalysis {
  summary: string;
  detectedProcedure: string;
  recommendedKind: DocumentKind;
  urgencyNote: string;
  legalBases: string[];
  issues: AnalysisIssue[];
  checklist: ChecklistItem[];
  extractedFields: Partial<DossierFields>;
  draftingGuidance: string;
  analyzedAt: string;
}

export interface LandDossier {
  id: string;
  title: string;
  kind: DocumentKind;
  status: DossierStatus;
  fields: DossierFields;
  bodyContent: string;
  sources: UploadedSourceDoc[];
  analysis: DocumentAnalysis | null;
  aiNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface LandTemplate {
  id: string;
  kind: DocumentKind;
  code: string;
  category: 'Đăng ký đất đai' | 'Biến động & Tách thửa' | 'Thẩm định & Tờ trình' | 'Thực địa & Công văn';
  name: string;
  legalReference: string;
  description: string;
  defaultFields: Partial<DossierFields>;
  sampleBody: string;
}
