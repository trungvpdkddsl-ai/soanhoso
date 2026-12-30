export type ProcedureId = 'chuyen-nhuong' | 'thua-ke' | 'tang-cho';

export type DocIdType = 'CCCD' | 'Căn cước' | 'CMTND';

export interface PartyInfo {
  gender: 'Ông' | 'Bà';
  fullName: string;
  birthDate: string;
  idType: DocIdType;
  idNumber: string;
  issueDate: string;
  issuePlace: string;
  noiManual?: boolean;
  showOnDoc?: boolean;
  address: string;
  phone: string;
  // Spouse / co-owner optional
  hasSpouse: boolean;
  spouseGender: 'Ông' | 'Bà';
  spouseName: string;
  spouseBirthDate: string;
  spouseIdNumber: string;
  spouseIssueDate: string;
  spouseIssuePlace: string;
  heirRelation?: string;
  heirOrder?: string;
  heirRelationToMain?: string;
}

export interface PoaPartyInfo {
  gender: 'Ông' | 'Bà';
  fullName: string;
  birthDate: string;
  idType: DocIdType;
  idNumber: string;
  issueDate: string;
  issuePlace: string;
  address: string;
}

export interface LandParcelInfo {
  parcelNumber: string;
  mapSheetNumber: string;
  mapSheet2Cap?: string;
  totalArea: string;
  residentialArea: string;
  gardenArea: string;
  otherArea: string;
  landPurpose: string;
  landDuration: string;
  hanCln?: string;
  landOrigin: string;
  parcelAddress: string;
  thon?: string;
  xaTen?: string;
  tinhTen?: string;
  certSerial: string;
  certBookNumber: string;
  certIssueDate: string;
  certIssuer: string;
  certOwnerType?: 'single' | 'couple' | 'household' | 'custom';
  certOwnerName?: string;
  attachedAssets: string;
  // Split-parcel / original parcel details from real template
  thuaGoc?: string;
  dtGoc?: string;
  ontGoc?: string;
  clnGoc?: string;
  tachThua?: string;
  ghiChu?: string;
  bienDong1?: string;
}

export interface ProcedureFormData {
  // General & Signing
  docDate: string; // YYYY-MM-DD
  ngayKy?: string;
  thangKy?: string;
  namKy?: string;
  docPlace: string;
  noiKy?: string;
  receivingAgency: string;
  notaryOffice: string;
  notaryAddress?: string;
  notaryOfficerName?: string;
  certAuthNumber?: string;

  // Parties (legacy single + multi-owner arrays)
  partyA: PartyInfo;
  partyB: PartyInfo;
  partyC: PartyInfo;
  partiesA?: PartyInfo[];
  partiesB?: PartyInfo[];
  ocrPeople?: PoaPartyInfo[];

  // Land parcel & GCN
  parcel: LandParcelInfo;

  // Coordinate system toggle (VN-2000)
  vn2000Mode?: 'vn2000' | 'chua_vn2000';

  // Optional Văn bản cam kết tài sản riêng
  hasCamKet?: boolean;
  vcRel?: 'vợ' | 'chồng';
  vcInfo?: PoaPartyInfo;

  // Optional Giấy ủy quyền
  hasPoa?: boolean;
  poaParty?: 'a' | 'b' | 'both';
  poaPreset?: 'hanh' | 'trung';
  poaA?: PoaPartyInfo;
  poaB?: PoaPartyInfo;

  // Transaction-specific fields
  transferPrice: string;
  taxPaymentParty: 'Bên A' | 'Bên B';
  relationship: string;
  relAtoB?: string;
  relBtoA?: string;
  taxExemptNote: string;
  deathDate: string;
  deathCertNumber: string;
  deathCertIssuer: string;
  deathCertDate: string;
  deathPlace?: string;
  inheritanceBasis: string;
  inheritanceShare?: string;
  householdMembers?: string;
  deceasedFatherInfo?: string;
  deceasedMotherInfo?: string;
  deceasedSpouseInfo?: string;
  childrenSummary?: string;
  mainHeirIndex?: number;
  heirRelationshipNote?: string;
  coHeirsRelationship?: string;
  taxDocDate?: string;
  taxAgency?: string;
  pnnLandCode?: string;
  mapSheetNote?: string;
  additionalHeirsNote: string;
  commissionFee: string;
}

export interface CoOwner14aRow {
  stt: number;
  fullName: string;
  birthYear: string;
  idType: string;
  idNumber: string;
  issueDate: string;
  issuePlace: string;
  address: string;
}

export interface DocSecondPageDef {
  headerMode: 'none' | 'national';
  topItalicNote?: string;
  title: string;
  subtitle?: string;
  body: string;
  signerDateLine?: string;
  plainSignerNames?: boolean;
  centerSignerHeading?: boolean;
  leftSignerTitle: string;
  leftSignerHint?: string;
  leftSignerName?: string;
  rightSignerTitle: string;
  rightSignerHint?: string;
  rightSignerName?: string;
}

export interface DocTemplateDef {
  id: string;
  procedureId: ProcedureId;
  shortLabel: string;
  title: string;
  subtitle: string;
  headerMode: 'national' | 'tax-form' | 'none';
  topFormLabel?: string;
  hideDateLine?: boolean;
  topDateLine?: string;
  signerDateLine?: string;
  plainSignerNames?: boolean;
  centerSignerHeading?: boolean;
  formCode?: string;
  formSubtitle?: string;
  recipientLine?: string;
  leftSignerTitle: string;
  leftSignerHint?: string;
  leftSignerNote?: string;
  leftSignerName?: string;
  rightSignerTitle: string;
  rightSignerHint?: string;
  rightSignerName?: string;
  body: string;
  secondPage?: DocSecondPageDef;
  isCustom?: boolean;
}

export interface ProcedureMeta {
  id: ProcedureId;
  order: number;
  shortTitle: string;
  badgeTitle: string;
  description: string;
  partyALabel: string;
  partyAShort: string;
  partyBLabel: string;
  partyBShort: string;
  sampleQrA: string;
  sampleQrB: string;
  sampleQrC: string;
}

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

export interface DocumentAnalysisResult {
  summary: string;
  detectedProcedure: string;
  detectedProcedureId?: ProcedureId;
  urgencyNote?: string;
  legalBases: string[];
  issues: Array<{
    severity: 'high' | 'medium' | 'info';
    title: string;
    detail: string;
    suggestion: string;
  }>;
  checklist: Array<{
    id: string;
    label: string;
    status: 'present' | 'missing' | 'verify';
    note: string;
    checked: boolean;
  }>;
  extractedFields: Record<string, string>;
  draftingGuidance: string;
  analyzedAt: string;
}
