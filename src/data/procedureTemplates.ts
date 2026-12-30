import type {
  DocTemplateDef,
  PartyInfo,
  PoaPartyInfo,
  ProcedureFormData,
  ProcedureId,
  ProcedureMeta,
} from '../types/procedure';
import {
  areaToVietnameseWords,
  extractYear,
  formatIsoToVnDate,
  formatNumberVn,
  formatVnDatePhrase,
  formatVnDateWords,
  moneyToVietnameseWords,
  shortenSigningPlace,
  splitAddressVN,
  toTitleCaseVN,
  toTitlePlaceVN,
} from '../utils/vietnamese';

export interface PoaPresetOption extends PoaPartyInfo {
  id: 'hanh' | 'trung';
  label: string;
}

export const POA_B_PRESETS: PoaPresetOption[] = [
  {
    id: 'hanh',
    label: '1. Bà Nguyễn Hồng Hạnh (Tam Sơn, Phú Thọ)',
    gender: 'Bà',
    fullName: 'Nguyễn Hồng Hạnh',
    birthDate: '15/06/1993',
    idType: 'CCCD',
    idNumber: '026193003059',
    issueDate: '24/04/2023',
    issuePlace: 'Cục cảnh sát',
    address: 'Thôn Ngọc Thụy, xã Tam Sơn, tỉnh Phú Thọ',
  },
  {
    id: 'trung',
    label: '2. Ông Lê Quang Trung (Bồ Đề, Hà Nội)',
    gender: 'Ông',
    fullName: 'Lê Quang Trung',
    birthDate: '30/04/1991',
    idType: 'CCCD',
    idNumber: '001091006605',
    issueDate: '25/04/2021',
    issuePlace: 'Cục cảnh sát',
    address: 'Tổ 40, phường Bồ Đề, thành phố Hà Nội',
  },
];

export const DEFAULT_SIGNING_PLACE = 'Trung tâm phục vụ hành chính công xã Tam Sơn, tỉnh Phú Thọ';

export function createEmptyParty(gender: 'Ông' | 'Bà' = 'Ông'): PartyInfo {
  return {
    gender,
    fullName: '',
    birthDate: '',
    idType: 'CCCD',
    idNumber: '',
    issueDate: '',
    issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    noiManual: false,
    showOnDoc: true,
    address: '',
    phone: '',
    hasSpouse: false,
    spouseGender: gender === 'Ông' ? 'Bà' : 'Ông',
    spouseName: '',
    spouseBirthDate: '',
    spouseIdNumber: '',
    spouseIssueDate: '',
    spouseIssuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
  };
}

export const PROCEDURES: ProcedureMeta[] = [
  {
    id: 'chuyen-nhuong',
    order: 1,
    shortTitle: 'Chuyển nhượng',
    badgeTitle: '1. THỦ TỤC CHUYỂN NHƯỢNG QUYỀN SỬ DỤNG ĐẤT',
    description:
      'Trọn bộ hồ sơ chuyển nhượng QSDĐ: Hợp đồng chuyển nhượng, Đơn biến động 11/ĐK, Tờ khai Lệ phí trước bạ, Tờ khai Thuế TNCN, Giấy ủy quyền nộp hồ sơ.',
    partyALabel: 'BÊN CHUYỂN NHƯỢNG (BÊN A)',
    partyAShort: 'Bên chuyển nhượng',
    partyBLabel: 'BÊN NHẬN CHUYỂN NHƯỢNG (BÊN B)',
    partyBShort: 'Bên nhận chuyển nhượng',
    sampleQrA:
      '025075004819|131234567|NGUYỄN VĂN AN|15051975|Nam|Khu 5, Xã Tam Sơn, Tỉnh Phú Thọ|10082021',
    sampleQrB:
      '001088009215|012345678|TRẦN THỊ BÌNH|22091988|Nữ|Tổ 3, Phường Nông Trang, TP. Việt Trì, Tỉnh Phú Thọ|14032022',
    sampleQrC:
      '026091003456|135678910|LÊ QUANG TRUNG|30041991|Nam|Phường Thanh Miếu, TP. Việt Trì, Tỉnh Phú Thọ|12052021',
  },
  {
    id: 'thua-ke',
    order: 2,
    shortTitle: 'Thừa kế',
    badgeTitle: '2. THỦ TỤC THỪA KẾ QUYỀN SỬ DỤNG ĐẤT',
    description:
      'Trọn bộ hồ sơ thừa kế QSDĐ: Văn bản thỏa thuận phân chia di sản & tặng cho, Đơn biến động 14/ĐK, Tờ khai LPTB (01/LPTB), Thuế TNCN (03/BĐS-TNCN), Thuế PNN (01/TK-SDDPNN), Đề nghị miễn giảm (01/MGTH), Giấy ủy quyền.',
    partyALabel: 'NGƯỜI ĐỂ LẠI DI SẢN THỪA KẾ',
    partyAShort: 'Người để lại di sản',
    partyBLabel: 'NGƯỜI THỪA KẾ / NHẬN DI SẢN',
    partyBShort: 'Người thừa kế',
    sampleQrA:
      '025048001234|130011223|NGUYỄN VĂN HÙNG|12031948|Nam|Khu 5, Xã Tam Sơn, Tỉnh Phú Thọ|15012018',
    sampleQrB:
      '025075004819|131234567|NGUYỄN VĂN AN|15051975|Nam|Khu 5, Xã Tam Sơn, Tỉnh Phú Thọ|10082021',
    sampleQrC:
      '026091003456|135678910|LÊ QUANG TRUNG|30041991|Nam|Phường Thanh Miếu, TP. Việt Trì, Tỉnh Phú Thọ|12052021',
  },
  {
    id: 'tang-cho',
    order: 3,
    shortTitle: 'Tặng cho',
    badgeTitle: '3. THỦ TỤC TẶNG CHO QUYỀN SỬ DỤNG ĐẤT',
    description:
      'Trọn bộ hồ sơ tặng cho QSDĐ: Hợp đồng tặng cho, Đơn biến động 11/ĐK, Tờ khai LPTB (kèm miễn thuế người thân), Tờ khai Thuế TNCN, Giấy ủy quyền.',
    partyALabel: 'BÊN TẶNG CHO (BÊN A)',
    partyAShort: 'Bên tặng cho',
    partyBLabel: 'BÊN NHẬN TẶNG CHO (BÊN B)',
    partyBShort: 'Bên nhận tặng cho',
    sampleQrA:
      '025075004819|131234567|NGUYỄN VĂN AN|15051975|Nam|Khu 5, Xã Tam Sơn, Tỉnh Phú Thọ|10082021',
    sampleQrB:
      '025099008812|132233445|NGUYỄN MINH ĐỨC|08111999|Nam|Khu 5, Xã Tam Sơn, Tỉnh Phú Thọ|20062022',
    sampleQrC:
      '026091003456|135678910|LÊ QUANG TRUNG|30041991|Nam|Phường Thanh Miếu, TP. Việt Trì, Tỉnh Phú Thọ|12052021',
  },
];

export const EMPTY_FORM_DATA: ProcedureFormData = {
  docDate: new Date().toISOString().slice(0, 10),
  ngayKy: String(new Date().getDate()).padStart(2, '0'),
  thangKy: String(new Date().getMonth() + 1).padStart(2, '0'),
  namKy: String(new Date().getFullYear()),
  docPlace: 'Tam Sơn, Phú Thọ',
  noiKy: DEFAULT_SIGNING_PLACE,
  receivingAgency: 'Chi nhánh Văn phòng Đăng ký đất đai',
  notaryOffice: 'Văn Phòng Công Chứng Lý Khôn',
  notaryAddress: 'Thôn Vĩnh Thịnh, xã Lập Thạch, tỉnh Phú Thọ',
  notaryOfficerName: 'Lý Thái Khôn',
  certAuthNumber: '',
  partyA: createEmptyParty('Ông'),
  partyB: createEmptyParty('Bà'),
  partyC: createEmptyParty('Ông'),
  partiesA: [createEmptyParty('Ông')],
  partiesB: [createEmptyParty('Bà')],
  ocrPeople: [],
  parcel: {
    parcelNumber: '',
    mapSheetNumber: '',
    mapSheet2Cap: '',
    totalArea: '',
    residentialArea: '',
    gardenArea: '',
    otherArea: '',
    landPurpose: 'Đất ở tại nông thôn (ONT); Đất trồng cây lâu năm (CLN)',
    landDuration: 'Đất ở: Lâu dài; Đất vườn: 50 năm',
    hanCln: '',
    landOrigin: 'Nhận chuyển nhượng đất được Công nhận QSDĐ như giao đất có thu tiền sử dụng đất',
    parcelAddress: '',
    thon: '',
    xaTen: '',
    tinhTen: '',
    certSerial: '',
    certBookNumber: '',
    certIssueDate: '',
    certIssuer: 'Sở Tài nguyên và Môi trường',
    certOwnerType: 'single',
    certOwnerName: '',
    attachedAssets: 'Không có tài sản gắn liền với đất',
    thuaGoc: '',
    dtGoc: '',
    ontGoc: '',
    clnGoc: '',
    tachThua: '',
    ghiChu: '',
    bienDong1: '',
  },
  vn2000Mode: 'vn2000',
  hasCamKet: false,
  vcRel: 'vợ',
  vcInfo: {
    gender: 'Bà',
    fullName: '',
    birthDate: '',
    idType: 'CCCD',
    idNumber: '',
    issueDate: '',
    issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    address: '',
  },
  hasPoa: false,
  poaParty: 'both',
  poaPreset: 'hanh',
  poaA: {
    gender: 'Bà',
    fullName: '',
    birthDate: '',
    idType: 'CCCD',
    idNumber: '',
    issueDate: '',
    issuePlace: '',
    address: '',
  },
  poaB: {
    gender: POA_B_PRESETS[0].gender,
    fullName: POA_B_PRESETS[0].fullName,
    birthDate: POA_B_PRESETS[0].birthDate,
    idType: POA_B_PRESETS[0].idType,
    idNumber: POA_B_PRESETS[0].idNumber,
    issueDate: POA_B_PRESETS[0].issueDate,
    issuePlace: POA_B_PRESETS[0].issuePlace,
    address: POA_B_PRESETS[0].address,
  },
  transferPrice: '',
  taxPaymentParty: 'Bên B',
  relationship: 'Cha đẻ với con đẻ',
  taxExemptNote: 'Thuộc diện miễn thuế TNCN và Lệ phí trước bạ theo quy định',
  deathDate: '',
  deathCertNumber: '',
  deathCertIssuer: 'Ủy ban nhân dân xã',
  deathCertDate: '',
  deathPlace: '',
  inheritanceBasis: 'không để lại di chúc, không để lại bất cứ giấy tờ, văn bản nào định đoạt về tài sản của mình cho bất kỳ ai',
  inheritanceShare: '1/2 (một phần hai)',
  householdMembers: '',
  deceasedFatherInfo: '',
  deceasedMotherInfo: '',
  deceasedSpouseInfo: '',
  childrenSummary: '',
  mainHeirIndex: 0,
  heirRelationshipNote: 'con đẻ',
  coHeirsRelationship: '',
  taxDocDate: '',
  taxAgency: '',
  pnnLandCode: '',
  mapSheetNote: '',
  additionalHeirsNote: 'Không còn người thừa kế nào khác thuộc hàng thừa kế thứ nhất',
  commissionFee: 'Không thù lao',
};

const SAMPLE_PARTY_A: PartyInfo = {
  gender: 'Ông',
  fullName: 'Nguyễn Văn An',
  birthDate: '15/05/1975',
  idType: 'CCCD',
  idNumber: '025075004819',
  issueDate: '10/08/2021',
  issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
  noiManual: false,
  address: 'Khu 5, Xã Tam Sơn, Tỉnh Phú Thọ',
  phone: '0912345678',
  hasSpouse: false,
  spouseGender: 'Bà',
  spouseName: 'Nguyễn Thị Lan',
  spouseBirthDate: '18/09/1978',
  spouseIdNumber: '025178005412',
  spouseIssueDate: '10/08/2021',
  spouseIssuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
};

const SAMPLE_PARTY_B: PartyInfo = {
  gender: 'Bà',
  fullName: 'Trần Thị Bình',
  birthDate: '22/09/1988',
  idType: 'CCCD',
  idNumber: '001088009215',
  issueDate: '14/03/2022',
  issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
  noiManual: false,
  address: 'Tổ 3, Phường Nông Trang, TP. Việt Trì, Tỉnh Phú Thọ',
  phone: '0987654321',
  hasSpouse: false,
  spouseGender: 'Ông',
  spouseName: '',
  spouseBirthDate: '',
  spouseIdNumber: '',
  spouseIssueDate: '',
  spouseIssuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
};

export const SAMPLE_FORM_DATA: ProcedureFormData = {
  docDate: '2026-11-19',
  ngayKy: '19',
  thangKy: '11',
  namKy: '2026',
  docPlace: 'Tam Sơn, Phú Thọ',
  noiKy: DEFAULT_SIGNING_PLACE,
  receivingAgency: 'Chi nhánh Văn phòng Đăng ký đất đai khu vực Tam Sơn',
  notaryOffice: 'Văn Phòng Công Chứng Lý Khôn',
  notaryAddress: 'Thôn Vĩnh Thịnh, xã Lập Thạch, tỉnh Phú Thọ',
  notaryOfficerName: 'Lý Thái Khôn',
  certAuthNumber: '',
  partyA: SAMPLE_PARTY_A,
  partyB: SAMPLE_PARTY_B,
  partyC: {
    gender: 'Bà',
    fullName: POA_B_PRESETS[0].fullName,
    birthDate: POA_B_PRESETS[0].birthDate,
    idType: POA_B_PRESETS[0].idType,
    idNumber: POA_B_PRESETS[0].idNumber,
    issueDate: POA_B_PRESETS[0].issueDate,
    issuePlace: POA_B_PRESETS[0].issuePlace,
    noiManual: true,
    address: POA_B_PRESETS[0].address,
    phone: '0966889900',
    hasSpouse: false,
    spouseGender: 'Ông',
    spouseName: '',
    spouseBirthDate: '',
    spouseIdNumber: '',
    spouseIssueDate: '',
    spouseIssuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
  },
  partiesA: [SAMPLE_PARTY_A],
  partiesB: [SAMPLE_PARTY_B],
  ocrPeople: [],
  parcel: {
    parcelNumber: '128',
    mapSheetNumber: '45',
    mapSheet2Cap: '12',
    totalArea: '150,0',
    residentialArea: '140',
    gardenArea: '10',
    otherArea: '0',
    landPurpose: 'Đất ở tại nông thôn (ONT); Đất trồng cây lâu năm (CLN)',
    landDuration: 'Đất ở: Lâu dài; Đất vườn: Đến ngày 15/10/2063',
    hanCln: '15/10/2063',
    landOrigin: 'Công nhận QSDĐ như giao đất có thu tiền sử dụng đất',
    parcelAddress: 'Khu 5, Xã Tam Sơn, Tỉnh Phú Thọ',
    thon: 'Khu 5',
    xaTen: 'Tam Sơn',
    tinhTen: 'Phú Thọ',
    certSerial: 'DL 482910',
    certBookNumber: 'VP 03125',
    certIssueDate: '20/04/2023',
    certIssuer: 'Sở Tài nguyên và Môi trường tỉnh Phú Thọ',
    attachedAssets: '01 nhà ở riêng lẻ cấp III, diện tích xây dựng 85 m²',
    thuaGoc: '128',
    dtGoc: '150,0',
    ontGoc: '140',
    clnGoc: '10',
    tachThua: '',
    ghiChu: '',
    bienDong1: '',
  },
  vn2000Mode: 'vn2000',
  hasCamKet: false,
  vcRel: 'chồng',
  vcInfo: {
    gender: 'Ông',
    fullName: 'Trần Văn Minh',
    birthDate: '12/04/1986',
    idType: 'CCCD',
    idNumber: '025086007788',
    issueDate: '15/06/2022',
    issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    address: 'Tổ 3, Phường Nông Trang, TP. Việt Trì, Tỉnh Phú Thọ',
  },
  hasPoa: true,
  poaParty: 'both',
  poaPreset: 'hanh',
  poaA: {
    gender: 'Bà',
    fullName: 'Trần Thị Bình',
    birthDate: '22/09/1988',
    idType: 'CCCD',
    idNumber: '001088009215',
    issueDate: '14/03/2022',
    issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    address: 'Tổ 3, Phường Nông Trang, TP. Việt Trì, Tỉnh Phú Thọ',
  },
  poaB: {
    gender: POA_B_PRESETS[0].gender,
    fullName: POA_B_PRESETS[0].fullName,
    birthDate: POA_B_PRESETS[0].birthDate,
    idType: POA_B_PRESETS[0].idType,
    idNumber: POA_B_PRESETS[0].idNumber,
    issueDate: POA_B_PRESETS[0].issueDate,
    issuePlace: POA_B_PRESETS[0].issuePlace,
    address: POA_B_PRESETS[0].address,
  },
  transferPrice: '1500000000',
  taxPaymentParty: 'Bên B',
  relationship: 'Cha đẻ với con đẻ',
  taxExemptNote: 'Thuộc diện miễn thuế TNCN và miễn Lệ phí trước bạ (giữa cha đẻ và con đẻ)',
  deathDate: '12/02/2026',
  deathCertNumber: '08/2026/GCT',
  deathCertIssuer: 'UBND xã Tam Sơn, tỉnh Phú Thọ',
  deathCertDate: '15/02/2026',
  deathPlace: 'Khu 5, xã Tam Sơn, tỉnh Phú Thọ',
  inheritanceBasis: 'không để lại di chúc, không để lại bất cứ giấy tờ, văn bản nào định đoạt về tài sản của mình cho bất kỳ ai',
  inheritanceShare: '1/2 (một phần hai)',
  householdMembers: '',
  deceasedFatherInfo: '',
  deceasedMotherInfo: '',
  deceasedSpouseInfo: '',
  childrenSummary: '',
  mainHeirIndex: 0,
  heirRelationshipNote: 'con đẻ',
  coHeirsRelationship: '',
  taxDocDate: '',
  taxAgency: '',
  pnnLandCode: '',
  mapSheetNote: '',
  additionalHeirsNote: 'Không còn người thừa kế nào khác thuộc hàng thừa kế thứ nhất',
  commissionFee: 'Không thù lao',
};

export const PLACEHOLDER_HELP_ITEMS: Array<{ key: string; label: string }> = [
  { key: 'docPlace', label: 'Nơi lập' },
  { key: 'docDatePhrase', label: 'Ngày tháng bằng chữ' },
  { key: 'docDateWords', label: 'Ngày tháng đọc chữ' },
  { key: 'receivingAgency', label: 'Cơ quan tiếp nhận' },
  { key: 'notaryOffice', label: 'VP Công chứng' },
  { key: 'notaryAddress', label: 'Địa chỉ VPCC' },
  { key: 'notaryOfficerName', label: 'Công chứng viên' },
  { key: 'certAuthNumber', label: 'Số chứng thực' },
  { key: 'aGender', label: 'Giới tính Bên A' },
  { key: 'aFullName', label: 'Họ tên Bên A' },
  { key: 'aBirthDate', label: 'Ngày sinh Bên A' },
  { key: 'aBirthYear', label: 'Năm sinh Bên A' },
  { key: 'aIdType', label: 'Loại giấy Bên A' },
  { key: 'aIdNumber', label: 'Số CCCD Bên A' },
  { key: 'aIssueDate', label: 'Ngày cấp Bên A' },
  { key: 'aIssuePlace', label: 'Nơi cấp Bên A' },
  { key: 'aAddress', label: 'Địa chỉ Bên A' },
  { key: 'aSpouseBlock', label: 'Đồng sở hữu Bên A' },
  { key: 'contractPartyABlock', label: 'Danh sách Bên A (đánh số)' },
  { key: 'bGender', label: 'Giới tính Bên B' },
  { key: 'bFullName', label: 'Họ tên Bên B' },
  { key: 'bBirthDate', label: 'Ngày sinh Bên B' },
  { key: 'bBirthYear', label: 'Năm sinh Bên B' },
  { key: 'bIdType', label: 'Loại giấy Bên B' },
  { key: 'bIdNumber', label: 'Số CCCD Bên B' },
  { key: 'bIssueDate', label: 'Ngày cấp Bên B' },
  { key: 'bIssuePlace', label: 'Nơi cấp Bên B' },
  { key: 'bAddress', label: 'Địa chỉ Bên B' },
  { key: 'bSpouseBlock', label: 'Đồng sở hữu Bên B' },
  { key: 'contractPartyBBlock', label: 'Danh sách Bên B (đánh số)' },
  { key: 'cGender', label: 'Giới tính nhận UQ' },
  { key: 'cFullName', label: 'Họ tên nhận UQ' },
  { key: 'cBirthDate', label: 'Ngày sinh nhận UQ' },
  { key: 'cBirthYear', label: 'Năm sinh nhận UQ' },
  { key: 'cIdType', label: 'Loại giấy nhận UQ' },
  { key: 'cIdNumber', label: 'Số CCCD nhận UQ' },
  { key: 'cIssueDate', label: 'Ngày cấp nhận UQ' },
  { key: 'cIssuePlace', label: 'Nơi cấp nhận UQ' },
  { key: 'cAddress', label: 'Địa chỉ nhận UQ' },
  { key: 'parcelNumber', label: 'Số thửa' },
  { key: 'mapSheetNumber', label: 'Tờ bản đồ' },
  { key: 'totalArea', label: 'Tổng diện tích' },
  { key: 'areaWords', label: 'Diện tích bằng chữ' },
  { key: 'parcelAddress', label: 'Địa chỉ thửa đất' },
  { key: 'landUsageFormA', label: 'Hình thức SD (Bên A)' },
  { key: 'landUsageFormB', label: 'Hình thức SD (Bên B)' },
  { key: 'transferLandDetail', label: 'Chi tiết loại đất CN' },
  { key: 'transferDurationDetail', label: 'Chi tiết thời hạn SD' },
  { key: 'contractChangesBlock', label: 'Ghi chú & Biến động sau GCN' },
  { key: 'certSerial', label: 'Số phát hành GCN' },
  { key: 'certBookNumber', label: 'Số vào sổ GCN' },
  { key: 'certIssueDate', label: 'Ngày cấp GCN' },
  { key: 'certIssuer', label: 'Nơi cấp GCN' },
  { key: 'certOwnerName', label: 'Tên trên sổ GCN' },
  { key: 'mapSheetDisplay', label: 'Tờ bản đồ (kèm 2 cấp)' },
  { key: 'b_thon', label: 'Thôn/Tổ cư trú Bên B' },
  { key: 'vc_ten', label: 'Họ tên vợ/chồng cam kết' },
  { key: 'vc_ns', label: 'Ngày sinh vợ/chồng cam kết' },
  { key: 'vc_loai', label: 'Loại giấy vợ/chồng cam kết' },
  { key: 'vc_cccd', label: 'Số CCCD vợ/chồng cam kết' },
  { key: 'vc_nc', label: 'Ngày cấp vợ/chồng cam kết' },
  { key: 'vc_noi', label: 'Nơi cấp vợ/chồng cam kết' },
  { key: 'vc_dc', label: 'Địa chỉ vợ/chồng cam kết' },
  { key: 'vcPartnerLabel', label: 'Quan hệ đối tác (Chồng/Vợ)' },
  { key: 'vcPartnerLower', label: 'Quan hệ đối tác (chồng/vợ)' },
  { key: 'transferPriceFormatted', label: 'Giá chuyển nhượng' },
  { key: 'relationship', label: 'Quan hệ nhân thân' },
  { key: 'relAtoB', label: 'Quan hệ Bên A với Bên B' },
  { key: 'relBtoA', label: 'Quan hệ Bên B với Bên A' },
  { key: 'deathDate', label: 'Ngày mất' },
  { key: 'deathPlace', label: 'Nơi chết' },
  { key: 'deathCertNumber', label: 'Số trích lục/GCT' },
  { key: 'deathCertIssuer', label: 'Nơi cấp trích lục khai tử' },
  { key: 'deathCertDate', label: 'Ngày cấp trích lục khai tử' },
  { key: 'inheritanceShare', label: 'Phần di sản để lại' },
  { key: 'householdMembersText', label: 'Thành viên hộ khi cấp GCN' },
  { key: 'deceasedFatherInfo', label: 'Bố đẻ người để lại DS' },
  { key: 'deceasedMotherInfo', label: 'Mẹ đẻ người để lại DS' },
  { key: 'deceasedSpouseInfo', label: 'Vợ/chồng người để lại DS' },
  { key: 'childrenSummary', label: 'Thông tin các con' },
  { key: 'heirsListBlock', label: 'Danh sách đồng thừa kế' },
  { key: 'heirsTableBlock', label: 'Bảng hàng thừa kế' },
  { key: 'coHeirsRelationship', label: 'Quan hệ chung giữa các thừa kế' },
  { key: 'coHeirsRelationBlock', label: 'Mô tả quan hệ giữa các thừa kế' },
  { key: 'inheritanceDivisionBlock', label: 'Nội dung phân chia & tặng cho DS' },
  { key: 'mainHeirFullName', label: 'Tên người nhận di sản cuối cùng' },
  { key: 'taxDocDatePhrase', label: 'Ngày lập tờ khai thuế' },
  { key: 'taxAgency', label: 'Cơ quan thuế tiếp nhận' },
  { key: 'pnnLandCode', label: 'Mã loại đất PNN/LPTB' },
];

export function buildCertOwnerName(
  parcel: ProcedureFormData['parcel'],
  listA: PartyInfo[]
): string {
  const mode = parcel.certOwnerType || 'single';
  if (mode === 'custom') {
    return (parcel.certOwnerName || '').trim();
  }
  const first = listA[0];
  if (!first) return '';
  const firstGender = first.gender === 'Bà' ? 'bà' : 'ông';
  const firstName = toTitleCaseVN(first.fullName || '');

  if (mode === 'household') {
    return firstName ? `hộ ${firstGender} ${firstName}` : `hộ ${firstGender}`;
  }

  if (mode === 'couple') {
    const firstLabel = firstName ? `${firstGender} ${firstName}` : firstGender;
    const extraSecond = listA.slice(1).find((p) => p.showOnDoc !== false && p.fullName.trim());
    if (extraSecond) {
      const sg = extraSecond.gender === 'Bà' ? 'bà' : 'ông';
      return `${firstLabel} và ${sg} ${toTitleCaseVN(extraSecond.fullName)}`;
    }
    if (first.hasSpouse && first.spouseName.trim()) {
      const sg = first.spouseGender === 'Bà' ? 'bà' : 'ông';
      return `${firstLabel} và ${sg} ${toTitleCaseVN(first.spouseName)}`;
    }
    const otherGender = first.gender === 'Bà' ? 'ông' : 'bà';
    return `${firstLabel} và ${otherGender} ................`;
  }

  return firstName ? `${firstGender} ${firstName}` : '';
}

function joinPartyField(list: PartyInfo[], getter: (p: PartyInfo) => string): string {
  return list
    .map((p) => getter(p).trim())
    .filter(Boolean)
    .join(', ');
}

function buildVn2000Note(
  mode: 'vn2000' | 'chua_vn2000' | undefined,
  benBName: string,
  procedureId?: ProcedureId
): string {
  if (mode !== 'chua_vn2000') return '';
  const name = benBName.trim() || 'bên B';
  const capName = name.charAt(0).toUpperCase() + name.slice(1);
  const actionPhrase =
    procedureId === 'thua-ke'
      ? 'nhận thừa kế'
      : procedureId === 'tang-cho'
        ? 'nhận tặng cho'
        : 'nhận chuyển nhượng';
  return `Khi kiểm tra hiện trạng để cấp giấy chứng nhận quyền sử dụng đất cho ${name} nếu diện tích thửa đất nêu trên có biến động thì tính theo diện tích thực tế. ${capName} có trách nhiệm làm thủ tục đăng ký biến động về số thửa, tờ bản đồ, diện tích và các biến động khác của thửa đất ${actionPhrase} nêu trên khi thực hiện đăng ký quyền sử dụng đất tại cơ quan có thẩm quyền theo quy định của pháp luật. Thực hiện nghĩa vụ tài chính với Nhà nước (nếu có) trong trường hợp thửa đất có biến động tăng diện tích.`;
}

/**
 * Produce all 82 exact placeholder keys used inside templates/base-dossier.docx
 */
export function buildRealTemplateVars(
  data: ProcedureFormData,
  procedureId: ProcedureId
): Record<string, string> {
  const rawListA = data.partiesA?.length ? data.partiesA : [data.partyA];
  const rawListB = data.partiesB?.length ? data.partiesB : [data.partyB];
  const listA = rawListA.filter((p, idx) => idx === 0 || p.showOnDoc !== false);
  const listB = rawListB.filter((p, idx) => idx === 0 || p.showOnDoc !== false);
  const firstA = listA[0] ?? data.partyA;
  const firstB = listB[0] ?? data.partyB;
  const parcel = data.parcel;

  const aTen = joinPartyField(listA, (p) => toTitleCaseVN(p.fullName));
  const bTen = joinPartyField(listB, (p) => toTitleCaseVN(p.fullName));
  const aDc = joinPartyField(listA, (p) => toTitlePlaceVN(p.address));
  const bDc = joinPartyField(listB, (p) => toTitlePlaceVN(p.address));

  const addrA = splitAddressVN(firstA.address || '');
  const addrB = splitAddressVN(firstB.address || '');
  const addrLand = splitAddressVN(parcel.parcelAddress || '');

  const dt = parcel.totalArea || '';
  const dtGoc = parcel.dtGoc || dt;
  const thuaGoc = parcel.thuaGoc || parcel.parcelNumber || '';
  const ontGoc = parcel.ontGoc || parcel.residentialArea || '';
  const clnGoc = parcel.clnGoc || parcel.gardenArea || '';

  const priceDigits = (data.transferPrice || '').replace(/\D/g, '');
  const priceNum = Number(priceDigits) || 0;
  const giaFormatted = priceNum > 0 ? priceNum.toLocaleString('de-DE') : '';
  const giaChu = priceNum > 0 ? moneyToVietnameseWords(priceDigits) : '';

  const vnDate = formatIsoToVnDate(data.docDate);
  const [dd = '', mm = '', yyyy = ''] = vnDate.split('/');
  const ngayKy = data.ngayKy || dd;
  const thangKy = data.thangKy || mm;
  const namKy = data.namKy || yyyy;
  const noiKy = data.noiKy || DEFAULT_SIGNING_PLACE;
  const noiKyNgan = shortenSigningPlace(noiKy);

  const aOngCap = firstA.gender === 'Bà' ? 'Bà' : 'Ông';
  const aOngLow = aOngCap.toLowerCase();
  const bOngCap = firstB.gender === 'Bà' ? 'Bà' : 'Ông';
  const bOngLow = bOngCap.toLowerCase();

  const vcRel = data.vcRel === 'chồng' ? 'chồng' : 'vợ';
  const vcInfo = data.vcInfo || {
    gender: vcRel === 'chồng' ? 'Ông' : 'Bà',
    fullName: '',
    birthDate: '',
    idType: 'CCCD',
    idNumber: '',
    issueDate: '',
    issuePlace: '',
    address: '',
  };

  const poaA = data.poaA || {
    gender: firstB.gender,
    fullName: firstB.fullName,
    birthDate: firstB.birthDate,
    idType: firstB.idType,
    idNumber: firstB.idNumber,
    issueDate: firstB.issueDate,
    issuePlace: firstB.issuePlace,
    address: firstB.address,
  };
  const poaB = data.poaB || POA_B_PRESETS[0];

  const xaTen = parcel.xaTen || addrLand.xaTen || '';
  const tinhTen = parcel.tinhTen || addrLand.tinhTen || '';
  const thon = parcel.thon || addrLand.thon || '';

  const nguonDat =
    procedureId === 'tang-cho'
      ? 'Nhận tặng cho QSDĐ'
      : procedureId === 'thua-ke'
        ? 'Nhận thừa kế QSDĐ'
        : parcel.landOrigin || 'Nhận chuyển nhượng QSDĐ';

  const vn2000Note = buildVn2000Note(
    data.vn2000Mode,
    `${bOngLow} ${bTen}`.trim(),
    procedureId
  );

  return {
    a_Ong: aOngCap,
    a_ong: aOngLow,
    a_ten: aTen,
    a_ns: joinPartyField(listA, (p) => p.birthDate),
    a_nam: joinPartyField(listA, (p) => extractYear(p.birthDate)),
    a_cccd: joinPartyField(listA, (p) => p.idNumber),
    a_nc: joinPartyField(listA, (p) => p.issueDate),
    a_noi: joinPartyField(listA, (p) => p.issuePlace),
    a_dc: aDc,
    a_xa: addrA.xa,
    a_tinh: addrA.tinh,

    b_Ong: bOngCap,
    b_ong: bOngLow,
    b_ten: bTen,
    b_ns: joinPartyField(listB, (p) => p.birthDate),
    b_nam: joinPartyField(listB, (p) => extractYear(p.birthDate)),
    b_cccd: joinPartyField(listB, (p) => p.idNumber),
    b_nc: joinPartyField(listB, (p) => p.issueDate),
    b_noi: joinPartyField(listB, (p) => p.issuePlace),
    b_dc: bDc,
    b_xa: addrB.xa,
    b_tinh: addrB.tinh,

    so_ph: parcel.certSerial || '',
    so_vs: parcel.certBookNumber || '',
    cq_cap: parcel.certIssuer || '',
    ngay_cap: parcel.certIssueDate || '',
    ten_tren_so: buildCertOwnerName(parcel, listA),
    to_bd: parcel.mapSheetNumber || '',
    to_2cap: parcel.mapSheet2Cap || parcel.mapSheetNumber || '',
    thua: parcel.parcelNumber || '',
    thua_goc: thuaGoc,
    dt,
    dt_chu: dt ? areaToVietnameseWords(dt) : '',
    dt_goc: dtGoc,
    dt_goc_chu: dtGoc ? areaToVietnameseWords(dtGoc) : '',
    ont: parcel.residentialArea || '0',
    ont_goc: ontGoc || '0',
    cln: parcel.gardenArea || '0',
    cln_goc: clnGoc || '0',
    han_cln: parcel.hanCln || parcel.landDuration || '',
    gia: giaFormatted,
    gia_so: priceDigits || '0',
    gia_chu: giaChu,
    dc_dat: toTitlePlaceVN(parcel.parcelAddress || ''),
    thon,
    xa: xaTen ? `Xã ${xaTen}` : addrLand.xa,
    xa_ten: xaTen,
    tinh: tinhTen ? `tỉnh ${tinhTen}` : addrLand.tinh,
    tinh_ten: tinhTen,
    ghi_chu: parcel.ghiChu || '',
    bien_dong1: parcel.bienDong1 || '',
    tach_thua: parcel.tachThua || '',
    nguon_dat: nguonDat,
    vn2000_note: vn2000Note,

    ngay_ky: ngayKy,
    thang_ky: thangKy,
    nam_ky: namKy,
    noi_ky: noiKy,
    noi_ky_ngan: noiKyNgan,

    vc_role: vcRel,
    Vc_role: vcRel.charAt(0).toUpperCase() + vcRel.slice(1),
    vc_ten: toTitleCaseVN(vcInfo.fullName || ''),
    vc_ns: vcInfo.birthDate || '',
    vc_cccd: vcInfo.idNumber || '',
    vc_nc: vcInfo.issueDate || '',
    vc_noi: vcInfo.issuePlace || '',
    vc_dc: toTitlePlaceVN(vcInfo.address || ''),

    poa_a_ong: poaA.gender || 'Bà',
    poa_a_ten: toTitleCaseVN(poaA.fullName || bTen),
    poa_a_nam: extractYear(poaA.birthDate) || extractYear(firstB.birthDate),
    poa_a_loai: poaA.idType || firstB.idType || 'CCCD',
    poa_a_cccd: poaA.idNumber || firstB.idNumber || '',
    poa_a_nc: poaA.issueDate || firstB.issueDate || '',
    poa_a_noi: poaA.issuePlace || firstB.issuePlace || '',
    poa_a_dc: toTitlePlaceVN(poaA.address || bDc),

    poa_b_ong: poaB.gender || 'Bà',
    poa_b_ten: toTitleCaseVN(poaB.fullName || ''),
    poa_b_nam: extractYear(poaB.birthDate),
    poa_b_loai: poaB.idType || 'CCCD',
    poa_b_cccd: poaB.idNumber || '',
    poa_b_nc: poaB.issueDate || '',
    poa_b_noi: poaB.issuePlace || '',
    poa_b_dc: toTitlePlaceVN(poaB.address || ''),
  };
}

export function buildVariableMap(
  data: ProcedureFormData,
  procedureId?: ProcedureId
): Record<string, string> {
  const listA = data.partiesA?.length ? data.partiesA : [data.partyA];
  const listB = data.partiesB?.length ? data.partiesB : [data.partyB];
  const partyA = listA[0] ?? data.partyA;
  const partyB = listB[0] ?? data.partyB;
  const partyC = data.hasPoa && data.poaB?.fullName ? data.poaB : data.partyC;
  const parcel = data.parcel;
  const priceDigits = data.transferPrice.replace(/[^\d]/g, '');
  const priceNum = Number(priceDigits) || 0;
  const pitAmount = priceNum > 0 ? Math.round(priceNum * 0.02) : 0;
  const lptbAmount = priceNum > 0 ? Math.round(priceNum * 0.005) : 0;

  const extraABlock = listA
    .slice(1)
    .filter((p) => p.showOnDoc !== false)
    .map((p) => {
      const displayName = p.fullName.trim() ? toTitleCaseVN(p.fullName) : '................';
      return `\nVà ${p.gender.toLowerCase()}: **${displayName}**, sinh ngày ${p.birthDate || '.../.../....'}, số ${p.idType}: ${p.idNumber || '............'}, cấp ngày ${p.issueDate || '.../.../....'} tại ${p.issuePlace || 'Cục CSQLHC về TTXH'}, thường trú: ${p.address || '................'}.`;
    })
    .join('');

  const extraBBlock = listB
    .slice(1)
    .filter((p) => p.showOnDoc !== false)
    .map((p) => {
      const displayName = p.fullName.trim() ? toTitleCaseVN(p.fullName) : '................';
      return `\nVà ${p.gender.toLowerCase()}: **${displayName}**, sinh ngày ${p.birthDate || '.../.../....'}, số ${p.idType}: ${p.idNumber || '............'}, cấp ngày ${p.issueDate || '.../.../....'} tại ${p.issuePlace || 'Cục CSQLHC về TTXH'}, thường trú: ${p.address || '................'}.`;
    })
    .join('');

  const spouseABlock =
    (partyA.hasSpouse && partyA.spouseName
      ? `\nVà ${partyA.spouseGender.toLowerCase()}: ${toTitleCaseVN(partyA.spouseName)}, sinh ngày ${partyA.spouseBirthDate || '.../.../....'}, số CCCD: ${partyA.spouseIdNumber || '............'}, cấp ngày ${partyA.spouseIssueDate || '.../.../....'} tại ${partyA.spouseIssuePlace || 'Cục CSQLHC về TTXH'}.`
      : '') + extraABlock;

  const spouseBBlock =
    (partyB.hasSpouse && partyB.spouseName
      ? `\nVà ${partyB.spouseGender.toLowerCase()}: ${toTitleCaseVN(partyB.spouseName)}, sinh ngày ${partyB.spouseBirthDate || '.../.../....'}, số CCCD: ${partyB.spouseIdNumber || '............'}, cấp ngày ${partyB.spouseIssueDate || '.../.../....'} tại ${partyB.spouseIssuePlace || 'Cục CSQLHC về TTXH'}.`
      : '') + extraBBlock;

  const areaWords = areaToVietnameseWords(parcel.totalArea) || '................';
  const priceFormatted = priceDigits ? `${formatNumberVn(priceDigits)} đồng` : '................';
  const priceWords = moneyToVietnameseWords(priceDigits) || '................';
  const vn2000Note = buildVn2000Note(
    data.vn2000Mode,
    `${partyB.gender.toLowerCase()} ${toTitleCaseVN(partyB.fullName)}`.trim(),
    procedureId
  );

  const realVars = buildRealTemplateVars(data, procedureId ?? 'chuyen-nhuong');

  const formatSignerList = (list: PartyInfo[]): string => {
    const names: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (i > 0 && p.showOnDoc === false) continue;
      if (p.fullName.trim()) names.push(toTitleCaseVN(p.fullName));
      if (i === 0 && p.hasSpouse && p.spouseName.trim()) {
        names.push(toTitleCaseVN(p.spouseName));
      }
    }
    return names.join('\n');
  };

  const formatCertPeopleList = (
    primaryList: PartyInfo[],
    attorney: PartyInfo | PoaPartyInfo
  ): string => {
    const blocks: string[] = [];
    let num = 1;
    for (let i = 0; i < primaryList.length; i++) {
      const p = primaryList[i];
      if (i > 0 && p.showOnDoc === false) continue;
      const g = p.gender === 'Bà' ? 'Bà' : 'Ông';
      const name = p.fullName.trim() ? toTitleCaseVN(p.fullName) : '................';
      blocks.push(
        `[left] ${num}. ${g} ${name}, sinh ngày: ${p.birthDate || '.../.../....'}\n[left] ${p.idType || 'CCCD'} số: ${p.idNumber || '............'} do ${p.issuePlace || 'Cục cảnh sát'} cấp ngày ${p.issueDate || '.../.../....'}\n[left] Nơi Thường Trú: ${p.address || '................'}`
      );
      num++;
      if (i === 0 && p.hasSpouse && p.spouseName.trim()) {
        const sg = p.spouseGender === 'Bà' ? 'Bà' : 'Ông';
        blocks.push(
          `[left] ${num}. ${sg} ${toTitleCaseVN(p.spouseName)}, sinh ngày: ${p.spouseBirthDate || '.../.../....'}\n[left] CCCD số: ${p.spouseIdNumber || '............'} do ${p.spouseIssuePlace || 'Cục cảnh sát'} cấp ngày ${p.spouseIssueDate || '.../.../....'}\n[left] Nơi Thường Trú: ${p.address || '................'}`
        );
        num++;
      }
    }
    const cg = attorney.gender === 'Bà' ? 'Bà' : 'Ông';
    const cName = attorney.fullName.trim() ? toTitleCaseVN(attorney.fullName) : '................';
    const cYear = extractYear(attorney.birthDate) || '....';
    blocks.push(
      `[left] ${num}. ${cg} ${cName}; Sinh năm: ${cYear}\n[left] ${attorney.idType || 'CCCD'} số: ${attorney.idNumber || '............'}; Cấp ngày: ${attorney.issueDate || '.../.../....'}; Nơi cấp: ${attorney.issuePlace || 'Cục cảnh sát'};\n[left] Địa chỉ: ${attorney.address || '................'}`
    );
    return blocks.join('\n');
  };

  const formatContractPeopleList = (
    primaryList: PartyInfo[],
    role: 'a' | 'b'
  ): { block: string; count: number; isCouple: boolean } => {
    const blocks: string[] = [];
    let num = 1;
    let isCouple = false;
    for (let i = 0; i < primaryList.length; i++) {
      const p = primaryList[i];
      if (i > 0 && p.showOnDoc === false) continue;
      const g = p.gender === 'Bà' ? 'Bà' : 'Ông';
      const name = p.fullName.trim() ? toTitleCaseVN(p.fullName) : '................';
      const idType = p.idType || 'CCCD';
      const issuePlace = p.issuePlace || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội';
      if (role === 'a') {
        blocks.push(
          `${num}. ${g}: ${name}, Sinh ngày ${p.birthDate || '.../.../....'},\n${idType} số: ${p.idNumber || '............'}; Ngày cấp: ${p.issueDate || '.../.../....'}, Nơi cấp: ${issuePlace}\nNơi thường trú: ${p.address || '................'}`
        );
      } else {
        blocks.push(
          `${num}. ${g}: ${name}; Sinh ngày ${p.birthDate || '.../.../....'}\n${idType} số: ${p.idNumber || '............'}; Ngày cấp: ${p.issueDate || '.../.../....'}, Nơi cấp: ${issuePlace}.\nĐịa chỉ: ${p.address || '................'}`
        );
      }
      num++;
      if (i === 0 && p.hasSpouse && p.spouseName.trim()) {
        isCouple = true;
        const sg = p.spouseGender === 'Bà' ? 'Bà' : 'Ông';
        const sName = toTitleCaseVN(p.spouseName);
        const sIssuePlace = p.spouseIssuePlace || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội';
        if (role === 'a') {
          blocks.push(
            `${num}. ${sg}: ${sName}, Sinh ngày ${p.spouseBirthDate || '.../.../....'},\nCCCD số: ${p.spouseIdNumber || '............'}; Ngày cấp: ${p.spouseIssueDate || '.../.../....'}, Nơi cấp: ${sIssuePlace}\nNơi thường trú: ${p.address || '................'}`
          );
        } else {
          blocks.push(
            `${num}. ${sg}: ${sName}; Sinh ngày ${p.spouseBirthDate || '.../.../....'}\nCCCD số: ${p.spouseIdNumber || '............'}; Ngày cấp: ${p.spouseIssueDate || '.../.../....'}, Nơi cấp: ${sIssuePlace}.\nĐịa chỉ: ${p.address || '................'}`
          );
        }
        num++;
      }
    }
    const count = num - 1;
    return {
      block: blocks.join('\n'),
      count,
      isCouple: isCouple || (count === 2 && primaryList.length === 2 && primaryList[0].gender !== primaryList[1].gender),
    };
  };

  const contractPartyA = formatContractPeopleList(listA, 'a');
  const contractPartyB = formatContractPeopleList(listB, 'b');

  const landUsageFormA =
    contractPartyA.count <= 1
      ? 'Sử dụng riêng'
      : contractPartyA.isCouple
        ? 'Sử dụng chung của vợ chồng'
        : 'Sử dụng chung';
  const landUsageFormB =
    contractPartyB.count <= 1
      ? 'Sử dụng riêng'
      : contractPartyB.isCouple
        ? 'Sử dụng chung của vợ chồng'
        : 'Sử dụng chung';

  const resNum = Number((parcel.residentialArea || '').replace(',', '.')) || 0;
  const gardenNum = Number((parcel.gardenArea || '').replace(',', '.')) || 0;
  const otherNum = Number((parcel.otherArea || '').replace(',', '.')) || 0;
  const detailParts: string[] = [];
  if (resNum > 0) detailParts.push(`Đất ở tại nông thôn: ${parcel.residentialArea}m²`);
  if (gardenNum > 0) detailParts.push(`Đất trồng cây lâu năm: ${parcel.gardenArea}m²`);
  if (otherNum > 0) detailParts.push(`Đất khác: ${parcel.otherArea}m²`);
  const transferLandDetail =
    detailParts.length > 0 ? detailParts.join('; ') : parcel.landPurpose || '................';

  const durParts: string[] = [];
  if (resNum > 0) durParts.push('Đất ở tại nông thôn: Lâu dài');
  if (gardenNum > 0) {
    durParts.push(`Đất trồng cây lâu năm: ${parcel.hanCln || parcel.landDuration || '................'}`);
  }
  const transferDurationDetail =
    durParts.length > 1
      ? durParts.join(' ; ')
      : parcel.landDuration || (resNum > 0 ? 'Lâu dài' : '................');

  const changeLines: string[] = [];
  if (parcel.ghiChu?.trim()) {
    changeLines.push(`Ghi chú: ${parcel.ghiChu.trim()}`);
  }
  if (parcel.bienDong1?.trim() || parcel.tachThua?.trim()) {
    changeLines.push('*Những thay đổi sau khi cấp giấy chứng nhận:*');
    if (parcel.bienDong1?.trim()) changeLines.push(`- ${parcel.bienDong1.trim()}`);
    if (parcel.tachThua?.trim()) changeLines.push(`- ${parcel.tachThua.trim()}`);
  }
  const contractChangesBlock = changeLines.length > 0 ? `\n${changeLines.join('\n')}` : '';

  const coOwners14aRows: Array<{
    stt: number;
    fullName: string;
    birthYear: string;
    idType: string;
    idNumber: string;
    issueDate: string;
    issuePlace: string;
    address: string;
  }> = [];
  for (let i = 0; i < listB.length; i++) {
    const p = listB[i];
    if (i > 0 && p.showOnDoc === false) continue;
    coOwners14aRows.push({
      stt: coOwners14aRows.length + 1,
      fullName: p.fullName.trim() ? toTitleCaseVN(p.fullName) : '',
      birthYear: extractYear(p.birthDate),
      idType: p.idType || 'CCCD',
      idNumber: p.idNumber || '',
      issueDate: p.issueDate || '',
      issuePlace: p.issuePlace || '',
      address: p.address || '',
    });
    if (i === 0 && p.hasSpouse && p.spouseName.trim()) {
      coOwners14aRows.push({
        stt: coOwners14aRows.length + 1,
        fullName: toTitleCaseVN(p.spouseName),
        birthYear: extractYear(p.spouseBirthDate),
        idType: 'CCCD',
        idNumber: p.spouseIdNumber || '',
        issueDate: p.spouseIssueDate || '',
        issuePlace: p.spouseIssuePlace || '',
        address: p.address || '',
      });
    }
  }

  const activeAEntries: Array<{ fullName: string; idNumber: string; birthYear: string; phone: string }> = [];
  for (let i = 0; i < listA.length; i++) {
    const p = listA[i];
    if (i > 0 && p.showOnDoc === false) continue;
    activeAEntries.push({
      fullName: p.fullName.trim() ? toTitleCaseVN(p.fullName) : '',
      idNumber: p.idNumber || '',
      birthYear: extractYear(p.birthDate),
      phone: p.phone || '',
    });
    if (i === 0 && p.hasSpouse && p.spouseName.trim()) {
      activeAEntries.push({
        fullName: toTitleCaseVN(p.spouseName),
        idNumber: p.spouseIdNumber || '',
        birthYear: extractYear(p.spouseBirthDate),
        phone: p.phone || '',
      });
    }
  }
  const activeBEntries: Array<{ fullName: string; idNumber: string; birthYear: string; phone: string }> = [];
  for (let i = 0; i < listB.length; i++) {
    const p = listB[i];
    if (i > 0 && p.showOnDoc === false) continue;
    activeBEntries.push({
      fullName: p.fullName.trim() ? toTitleCaseVN(p.fullName) : '',
      idNumber: p.idNumber || '',
      birthYear: extractYear(p.birthDate),
      phone: p.phone || '',
    });
    if (i === 0 && p.hasSpouse && p.spouseName.trim()) {
      activeBEntries.push({
        fullName: toTitleCaseVN(p.spouseName),
        idNumber: p.spouseIdNumber || '',
        birthYear: extractYear(p.spouseBirthDate),
        phone: p.phone || '',
      });
    }
  }
  const shareLabel = (len: number) => (len === 1 ? '100%' : '');
  const tncnPartyARows = activeAEntries.map((r, idx) => ({
    stt: idx + 1,
    ...r,
    share: shareLabel(activeAEntries.length),
  }));
  const tncnPartyBRows = activeBEntries.map((r, idx) => ({
    stt: idx + 1,
    ...r,
    share: shareLabel(activeBEntries.length),
  }));
  const lptbCoOwnersRows = activeBEntries.slice(1).map((r, idx) => ({
    stt: idx + 1,
    fullName: r.fullName,
    idNumber: r.idNumber,
    share: '',
  }));
  const pnnTaxpayersRows = activeBEntries.map((r, idx) => ({
    stt: idx + 1,
    fullName: r.fullName,
    idNumber: r.idNumber,
    share: shareLabel(activeBEntries.length),
  }));

  const taxPurposeParts: string[] = [];
  if (resNum > 0) taxPurposeParts.push(`ONT= ${parcel.residentialArea}m²`);
  if (gardenNum > 0) taxPurposeParts.push(`CLN=${parcel.gardenArea}m²`);
  if (otherNum > 0) taxPurposeParts.push(`Khác=${parcel.otherArea}m²`);
  const taxPurposeSummary =
    taxPurposeParts.length > 0 ? taxPurposeParts.join('; ') : parcel.landPurpose || '................';

  const mapSheetDisplay =
    parcel.mapSheet2Cap && parcel.mapSheet2Cap !== parcel.mapSheetNumber
      ? `${parcel.mapSheetNumber} (bản đồ 2 cấp là tờ ${parcel.mapSheet2Cap})`
      : parcel.mapSheetNumber || '...';

  const vcRel = data.vcRel === 'chồng' ? 'chồng' : 'vợ';
  const vcPartnerLower = vcRel === 'chồng' ? 'vợ' : 'chồng';
  const vcPartnerLabel = vcRel === 'chồng' ? 'Vợ' : 'Chồng';
  const vcInfo = data.vcInfo;
  const addrBForPnn = splitAddressVN(partyB.address || '');

  const rawRel = (data.relationship || '').trim();
  const relLower = rawRel.toLowerCase();
  let derivedAtoB = '................';
  let derivedBtoA = '................';
  if (rawRel) {
    const voiMatch = rawRel.match(/^(.+?)\s+với\s+(.+)$/i);
    if (voiMatch) {
      derivedAtoB = voiMatch[1].trim().toLowerCase();
      derivedBtoA = voiMatch[2].trim().toLowerCase();
    } else if (/^vợ\s*chồng$|^chồng\s*vợ$/i.test(rawRel)) {
      derivedAtoB = partyA.gender === 'Ông' ? 'chồng' : 'vợ';
      derivedBtoA = partyA.gender === 'Ông' ? 'vợ' : 'chồng';
    } else {
      derivedAtoB = relLower;
      derivedBtoA = relLower;
    }
  }
  const relAtoB = data.relAtoB?.trim() ? data.relAtoB.trim().toLowerCase() : derivedAtoB;
  const relBtoA = data.relBtoA?.trim() ? data.relBtoA.trim().toLowerCase() : derivedBtoA;

  // Inheritance-specific dynamic builders
  const visibleHeirs = listB.filter((p) => p.showOnDoc !== false && p.fullName.trim());
  const heirsForDoc = visibleHeirs.length > 0 ? visibleHeirs : [partyB];
  const rawMainIdx = typeof data.mainHeirIndex === 'number' ? data.mainHeirIndex : 0;
  const mainHeirIdx = Math.min(Math.max(0, rawMainIdx), Math.max(0, heirsForDoc.length - 1));
  const mainHeir = heirsForDoc[mainHeirIdx] || partyB;
  const mainHeirGenderLower = mainHeir.gender === 'Bà' ? 'bà' : 'ông';
  const mainHeirFullName = mainHeir.fullName.trim() ? toTitleCaseVN(mainHeir.fullName) : '................';
  const mainHeirUpperName = mainHeir.fullName.trim() ? mainHeir.fullName.trim().toUpperCase() : '................';
  const mainHeirBirthDate = mainHeir.birthDate || '.../.../......';
  const mainHeirBirthYear = extractYear(mainHeir.birthDate) || '....';
  const mainHeirAddrParts = splitAddressVN(mainHeir.address || '');
  const aGenderLower = partyA.gender === 'Bà' ? 'bà' : 'ông';
  const aDisplayName = partyA.fullName.trim() ? toTitleCaseVN(partyA.fullName) : '................';
  const defaultHeirRel = (data.heirRelationshipNote || 'con đẻ').trim();
  const getHeirRel = (p: PartyInfo) => (p.heirRelation && p.heirRelation.trim()) || defaultHeirRel;

  const heirsListBlock = heirsForDoc
    .map((p, idx) => {
      const nameUpper = p.fullName.trim() ? p.fullName.trim().toUpperCase() : '................';
      const ns = p.birthDate?.trim() || '.../.../......';
      const idType = p.idType || 'CCCD';
      const idNum = p.idNumber?.trim() || '............';
      const issueDate = p.issueDate?.trim() || '.../.../......';
      const issuePlace = p.issuePlace?.trim() || 'Cục cảnh sát QLHC về TTXH';
      const addr = p.address?.trim() || '................';
      return `${idx + 1}. ${p.gender}: **${nameUpper}**, sinh ngày: ${ns};\n${idType} số: ${idNum} do ${issuePlace} cấp ngày ${issueDate};\nHộ khẩu thường trú tại: ${addr}.`;
    })
    .join('\n');

  const heirsTableRows = heirsForDoc
    .map((p, idx) => {
      const name = p.fullName.trim() ? toTitleCaseVN(p.fullName) : '................';
      const rel = getHeirRel(p);
      const order = p.heirOrder?.trim() || '1';
      return `| ${idx + 1} | ${name} | Là ${rel} của ${aGenderLower} **${aDisplayName}** | ${order} |`;
    })
    .join('\n');
  const heirsTableBlock = `| STT | Họ và tên | Mối quan hệ | Thuộc hàng thừa kế |\n| --- | --- | --- | --- |\n${heirsTableRows}`;

  const donorHeirs = heirsForDoc.filter((_, idx) => idx !== mainHeirIdx);
  const shareText = data.inheritanceShare?.trim() || '1/2 (một phần hai)';
  const mainHeirLabel = `${mainHeirGenderLower} ${mainHeirFullName}`;
  const mainHeirLabelCap = `${mainHeir.gender} ${mainHeirFullName}`;
  const mainHeirRel = getHeirRel(mainHeir);
  const donorNamesList = donorHeirs
    .map((p) => `${p.gender === 'Bà' ? 'bà' : 'ông'} ${toTitleCaseVN(p.fullName || '')}`)
    .join(', ');
  const donorNamesListWithRel = donorHeirs
    .map((p) => {
      const base = `${p.gender === 'Bà' ? 'bà' : 'ông'} ${toTitleCaseVN(p.fullName || '')}`;
      const relToMain = (p.heirRelationToMain || '').trim();
      return relToMain ? `${base} (${relToMain})` : base;
    })
    .join(', ');
  const coHeirsRelGeneral = (data.coHeirsRelationship || '').trim();
  const donorRelDetails = donorHeirs
    .map((p) => {
      const relToMain = (p.heirRelationToMain || '').trim();
      if (!relToMain) return '';
      const pGenderLower = p.gender === 'Bà' ? 'bà' : 'ông';
      const pName = p.fullName.trim() ? toTitleCaseVN(p.fullName) : '................';
      return `${pGenderLower} ${pName} là ${relToMain} của ${mainHeirLabel}`;
    })
    .filter(Boolean);
  let coHeirsRelationBlock = '';
  if (heirsForDoc.length > 1) {
    if (coHeirsRelGeneral && donorRelDetails.length > 0) {
      coHeirsRelationBlock = `Quan hệ giữa những người thừa kế: ${coHeirsRelGeneral} (trong đó: ${donorRelDetails.join('; ')}).`;
    } else if (coHeirsRelGeneral) {
      coHeirsRelationBlock = `Quan hệ giữa những người thừa kế: ${coHeirsRelGeneral}.`;
    } else if (donorRelDetails.length > 0) {
      coHeirsRelationBlock = `Quan hệ giữa những người thừa kế: ${donorRelDetails.join('; ')}.`;
    }
  } else if (coHeirsRelGeneral) {
    coHeirsRelationBlock = `Quan hệ thừa kế: ${coHeirsRelGeneral}.`;
  }
  const coHeirsRelationBlockTax = coHeirsRelationBlock ? `[left] ${coHeirsRelationBlock}` : '';

  const inheritanceDivisionBlock =
    donorHeirs.length > 0
      ? `Bằng văn bản này chúng tôi đồng ý khai nhận di sản thừa kế của ${aGenderLower} **${aDisplayName}** để lại là ${shareText} quyền sử dụng đất nêu ở phần (2 mục II) của văn bản này và phân chia theo đúng kỷ phần bằng nhau mà mỗi người được hưởng. Tuy nhiên do các ông bà: ${donorNamesListWithRel} không có nhu cầu sử dụng kỷ phần được hưởng từ di sản của ${aGenderLower} **${aDisplayName}** để lại. Vì vậy, tại văn bản này ${donorNamesList} đã tự nguyện tặng cho lại toàn bộ kỷ phần mà mình được hưởng từ di sản của ${aGenderLower} **${aDisplayName}** cho ${mainHeirLabel} là ${mainHeirRel} ${aGenderLower} **${aDisplayName}** mà không tranh chấp, không khiếu nại, kiện cáo cũng như yêu cầu trả thêm tiền chênh lệch đối với quyền sử dụng đất nêu trên.\n${mainHeirLabelCap} đồng ý nhận toàn bộ phần quyền sử dụng đất là di sản thừa kế được những đồng thừa kế theo pháp luật của ${aGenderLower} **${aDisplayName}** tặng cho gộp chung với phần quyền sử dụng đất là di sản thừa kế mà mình được hưởng từ ${aGenderLower} **${aDisplayName}** để trở thành chủ sử dụng duy nhất đối với toàn bộ 01 thửa đất theo Giấy chứng nhận quyền sử dụng đất nêu ở phần (2 mục II) của văn bản này.`
      : `Bằng văn bản này, ${mainHeirLabel} đồng ý khai nhận toàn bộ di sản thừa kế của ${aGenderLower} **${aDisplayName}** để lại là ${shareText} quyền sử dụng đất nêu ở phần (2 mục II) của văn bản này để trở thành chủ sử dụng hợp pháp đối với thửa đất theo Giấy chứng nhận quyền sử dụng đất nêu trên.`;

  const taxDocDateIso = data.taxDocDate?.trim() || data.docDate;
  const taxDocDatePhraseRaw = formatVnDatePhrase(taxDocDateIso);
  const taxDocDatePhraseCap = taxDocDatePhraseRaw
    ? taxDocDatePhraseRaw.charAt(0).toUpperCase() + taxDocDatePhraseRaw.slice(1)
    : 'Ngày ... tháng ... năm ......';
  const taxYear = extractYear(formatIsoToVnDate(taxDocDateIso)) || String(new Date().getFullYear());
  const autoPnnCodes: string[] = [];
  if (resNum > 0) autoPnnCodes.push('ONT');
  if (gardenNum > 0) autoPnnCodes.push('CLN');
  const pnnLandCode =
    data.pnnLandCode?.trim() || (autoPnnCodes.length > 0 ? autoPnnCodes.join(' + ') : 'ONT');
  const mapSheetDisplayInherit = data.mapSheetNote?.trim()
    ? `${parcel.mapSheetNumber || '...'} (${data.mapSheetNote.trim()})`
    : mapSheetDisplay;
  const taxAgencyResolved =
    data.taxAgency?.trim() ||
    `Thuế cơ sở 11 tỉnh ${realVars.tinh_ten && realVars.tinh_ten !== '................' ? realVars.tinh_ten : 'Phú Thọ'}`;

  const isThuaKe = procedureId === 'thua-ke';
  const effectiveTncnPartyA = isThuaKe ? [] : tncnPartyARows;
  const effectiveTncnPartyB = isThuaKe
    ? [
        {
          stt: 1,
          fullName: mainHeirUpperName,
          idNumber: mainHeir.idNumber || '',
          birthYear: mainHeirBirthYear === '....' ? '' : mainHeirBirthYear,
          share: '',
        },
      ]
    : tncnPartyBRows;
  const effectiveLptbCoOwners = isThuaKe ? [] : lptbCoOwnersRows;
  const effectivePnnTaxpayers = isThuaKe
    ? [
        {
          stt: 1,
          fullName: mainHeirFullName,
          idNumber: mainHeir.idNumber || '',
          share: '100%',
        },
      ]
    : pnnTaxpayersRows;

  return {
    ...realVars,
    relAtoB,
    relBtoA,
    aGenderLower,
    deathPlace: data.deathPlace?.trim() || data.parcel.parcelAddress || '................',
    inheritanceShare: shareText,
    householdMembersText:
      data.householdMembers?.trim() || '.... (....) thành viên gồm: ................................',
    deceasedFatherInfo:
      data.deceasedFatherInfo?.trim() || 'ông ........................, sinh năm ......',
    deceasedMotherInfo:
      data.deceasedMotherInfo?.trim() || 'bà ........................, sinh năm ......',
    deceasedSpouseInfo:
      data.deceasedSpouseInfo?.trim() || 'ông/bà ........................',
    childrenSummary:
      data.childrenSummary?.trim() ||
      `${String(heirsForDoc.length).padStart(2, '0')} người con là: ${heirsForDoc.map((p) => `${p.gender === 'Bà' ? 'bà' : 'ông'} ${toTitleCaseVN(p.fullName || '')}`).join(', ')}`,
    heirsListBlock,
    heirsTableBlock,
    coHeirsRelationship: coHeirsRelGeneral,
    coHeirsRelationBlock,
    coHeirsRelationBlockTax,
    inheritanceDivisionBlock,
    heirsSignerNames: heirsForDoc.map((p) => toTitleCaseVN(p.fullName || '')).filter(Boolean).join('\n'),
    mainHeirFullName,
    mainHeirUpperName,
    mainHeirLabel,
    mainHeirLabelCap,
    mainHeirBirthDate,
    mainHeirBirthYear,
    mainHeirIdType: mainHeir.idType || 'CCCD',
    mainHeirIdNumber: mainHeir.idNumber || '............',
    mainHeirIssueDate: mainHeir.issueDate || '.../.../......',
    mainHeirIssuePlace: mainHeir.issuePlace || 'Cục cảnh sát QLHC về TTXH',
    mainHeirAddress: mainHeir.address || '................',
    mainHeirPhone: mainHeir.phone || '............',
    mainHeirThon: mainHeirAddrParts.thon || '................',
    mainHeirXa: mainHeirAddrParts.xa || '................',
    mainHeirTinh: mainHeirAddrParts.tinh || '................',
    taxDocDate: formatIsoToVnDate(taxDocDateIso) || '.../.../......',
    taxDocDatePhrase: taxDocDatePhraseRaw,
    taxDocDatePhraseCap,
    taxYear,
    signPlace: realVars.xa_ten?.trim() || '............',
    taxAgency: taxAgencyResolved,
    pnnLandCode,
    mapSheetDisplayInherit,
    b_thon: addrBForPnn.thon || '................',
    vc_loai: vcInfo?.idType || 'CCCD',
    vc_ten: vcInfo?.fullName?.trim() ? toTitleCaseVN(vcInfo.fullName) : '................',
    vc_ns: vcInfo?.birthDate?.trim() || '.../.../......',
    vc_cccd: vcInfo?.idNumber?.trim() || '............',
    vc_nc: vcInfo?.issueDate?.trim() || '.../.../......',
    vc_noi: vcInfo?.issuePlace?.trim() || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    vc_dc: vcInfo?.address?.trim() ? toTitlePlaceVN(vcInfo.address) : '................',
    vcPartnerLower,
    vcPartnerLabel,
    aSignerNames: formatSignerList(listA),
    bSignerNames: formatSignerList(listB),
    cSignerName: partyC.fullName.trim() ? toTitleCaseVN(partyC.fullName) : '',
    coOwners14aJson: JSON.stringify(coOwners14aRows),
    tncnPartyAJson: JSON.stringify(effectiveTncnPartyA),
    tncnPartyBJson: JSON.stringify(effectiveTncnPartyB),
    lptbCoOwnersJson: JSON.stringify(effectiveLptbCoOwners),
    pnnTaxpayersJson: JSON.stringify(effectivePnnTaxpayers),
    taxPurposeSummary,
    mapSheetDisplay,
    uyQuyenCertPeopleBlockA: formatCertPeopleList(listA, partyC),
    uyQuyenCertPeopleBlockB: formatCertPeopleList(listB, partyC),
    contractPartyABlock: contractPartyA.block,
    contractPartyBBlock: contractPartyB.block,
    contractChangesBlock,
    landUsageFormA,
    landUsageFormB,
    transferLandDetail,
    transferDurationDetail,
    docDate: formatIsoToVnDate(data.docDate) || '.../.../......',
    docDatePhrase: formatVnDatePhrase(data.docDate),
    docDatePhraseCap: (() => {
      const p = formatVnDatePhrase(data.docDate);
      return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Ngày ... tháng ... năm ......';
    })(),
    docDateWords: formatVnDateWords(data.docDate),
    docPlace: data.noiKy || data.docPlace || '........',
    receivingAgency: data.receivingAgency || 'Chi nhánh Văn phòng Đăng ký đất đai ........',
    notaryOffice: data.notaryOffice || 'Văn Phòng Công Chứng Lý Khôn',
    notaryAddress: data.notaryAddress || 'Thôn Vĩnh Thịnh, xã Lập Thạch, tỉnh Phú Thọ',
    notaryOfficerName: data.notaryOfficerName || 'Lý Thái Khôn',
    certAuthNumber: data.certAuthNumber?.trim() || '\u00A0\u00A0\u00A0\u00A0',

    aGender: partyA.gender,
    aFullName: partyA.fullName.trim() ? toTitleCaseVN(partyA.fullName) : '................',
    aBirthDate: partyA.birthDate || '.../.../......',
    aBirthYear: extractYear(partyA.birthDate) || '....',
    aIdType: partyA.idType,
    aIdNumber: partyA.idNumber || '............',
    aIssueDate: partyA.issueDate || '.../.../......',
    aIssuePlace: partyA.issuePlace || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    aAddress: partyA.address || '................',
    aPhone: partyA.phone || '............',
    aSpouseBlock: spouseABlock,

    bGender: partyB.gender,
    bFullName: partyB.fullName.trim() ? toTitleCaseVN(partyB.fullName) : '................',
    bBirthDate: partyB.birthDate || '.../.../......',
    bBirthYear: extractYear(partyB.birthDate) || '....',
    bIdType: partyB.idType,
    bIdNumber: partyB.idNumber || '............',
    bIssueDate: partyB.issueDate || '.../.../......',
    bIssuePlace: partyB.issuePlace || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    bAddress: partyB.address || '................',
    bPhone: partyB.phone || '............',
    bSpouseBlock: spouseBBlock,

    cGender: partyC.gender,
    cFullName: partyC.fullName.trim() ? toTitleCaseVN(partyC.fullName) : '................',
    cBirthDate: partyC.birthDate || '.../.../......',
    cBirthYear: extractYear(partyC.birthDate) || '....',
    cIdType: partyC.idType,
    cIdNumber: partyC.idNumber || '............',
    cIssueDate: partyC.issueDate || '.../.../......',
    cIssuePlace: partyC.issuePlace || 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
    cAddress: partyC.address || '................',
    cPhone:
      'phone' in partyC && typeof partyC.phone === 'string' && partyC.phone
        ? partyC.phone
        : '............',

    parcelNumber: parcel.parcelNumber || '...',
    mapSheetNumber: parcel.mapSheetNumber || '...',
    totalArea: parcel.totalArea || '...',
    areaWords,
    residentialArea: parcel.residentialArea || '0',
    gardenArea: parcel.gardenArea || '0',
    otherArea: parcel.otherArea || '0',
    landPurpose: parcel.landPurpose || '................',
    landDuration: parcel.landDuration || 'Lâu dài',
    landOrigin: parcel.landOrigin || '................',
    parcelAddress: parcel.parcelAddress || '................',
    certSerial: parcel.certSerial || '............',
    certBookNumber: parcel.certBookNumber || '............',
    certIssueDate: parcel.certIssueDate || '.../.../......',
    certIssuer: parcel.certIssuer || '................',
    certOwnerName: buildCertOwnerName(parcel, listA) || '................',
    attachedAssets: parcel.attachedAssets || 'Không có',
    vn2000NoteBlock: vn2000Note ? `\n\n${vn2000Note}` : '',
    ghiChuBlock: parcel.ghiChu ? `\n- Ghi chú nguồn cấp đổi: ${parcel.ghiChu}` : '',
    bienDong1Block: parcel.bienDong1 ? `\n- Biến động sau khi cấp GCN: ${parcel.bienDong1}` : '',
    tachThuaBlock: parcel.tachThua ? `\n- Nội dung tách thửa: ${parcel.tachThua}` : '',

    transferPriceFormatted: priceFormatted,
    transferPriceWords: priceWords,
    taxPaymentParty: data.taxPaymentParty,
    pitEstimated: pitAmount > 0 ? `${pitAmount.toLocaleString('de-DE')} đồng` : 'Theo thông báo cơ quan Thuế',
    lptbEstimated: lptbAmount > 0 ? `${lptbAmount.toLocaleString('de-DE')} đồng` : 'Theo thông báo cơ quan Thuế',
    relationship: data.relationship || '................',
    taxExemptNote: data.taxExemptNote || '',
    deathDate: data.deathDate || '.../.../......',
    deathCertNumber: data.deathCertNumber || '......',
    deathCertIssuer: data.deathCertIssuer || '................',
    deathCertDate: data.deathCertDate || '.../.../......',
    inheritanceBasis: data.inheritanceBasis || 'Theo pháp luật',
    additionalHeirsNote: data.additionalHeirsNote || '',
    commissionFee: data.commissionFee || 'Không thù lao',
  };
}

export function renderTemplatePlainText(templateBody: string, vars: Record<string, string>): string {
  return templateBody.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '');
}

const SHARED_UY_QUYEN_BODY = `Hôm nay, {{docDatePhrase}}, tại {{docPlace}}, chúng tôi gồm có:

I. BÊN ỦY QUYỀN:
Họ và tên: {{aGender}} **{{aFullName}}**
Ngày, tháng, năm sinh: {{aBirthDate}}
Số {{aIdType}}: {{aIdNumber}} cấp ngày {{aIssueDate}} tại {{aIssuePlace}}
Đăng ký thường trú tại: {{aAddress}}{{aSpouseBlock}}
Là người sử dụng đất / có quyền lợi liên quan đến thửa đất có diện tích: **{{totalArea}}** m² ({{areaWords}}), trong đó: Đất ở: {{residentialArea}} m²; Đất vườn: {{gardenArea}} m², tại thửa số: **{{parcelNumber}}**; tờ bản đồ số: **{{mapSheetNumber}}**, địa chỉ tại: {{parcelAddress}}.
Vì điều kiện công việc, bằng giấy này tôi ủy quyền cho:

II. BÊN ĐƯỢC ỦY QUYỀN:
Họ và tên: {{cGender}} **{{cFullName}}**
Ngày, tháng, năm sinh: {{cBirthDate}}
Số {{cIdType}}: {{cIdNumber}} cấp ngày {{cIssueDate}} tại {{cIssuePlace}}
Đăng ký thường trú tại: {{cAddress}}

**Nội dung ủy quyền:** Bên được ủy quyền được toàn quyền thay mặt tôi liên hệ với {{receivingAgency}}, Cơ quan Thuế và các cơ quan có thẩm quyền để nộp hồ sơ, kê khai thuế, nộp lệ phí và nhận kết quả Giấy chứng nhận quyền sử dụng đất đối với thửa đất nêu trên.

**Thời hạn và thù lao ủy quyền:** Giấy ủy quyền có hiệu lực kể từ ngày ký cho đến khi hoàn thành xong công việc ủy quyền. Thù lao ủy quyền: {{commissionFee}}.`;

export function buildUyQuyenSecondPage(
  procedureId: ProcedureId
): NonNullable<DocTemplateDef['secondPage']> {
  const peopleBlock =
    procedureId === 'thua-ke' ? '{{uyQuyenCertPeopleBlockB}}' : '{{uyQuyenCertPeopleBlockA}}';
  return {
    headerMode: 'none',
    title: 'LỜI CHỨNG THỰC CHỮ KÝ',
    subtitle: '',
    body: `Hôm nay {{docDatePhrase}} ({{docDateWords}})
Tại trụ sở {{notaryOffice}}, địa chỉ: {{notaryAddress}}
[center] **CHỨNG THỰC**
[center] *(Chữ Ký)*
${peopleBlock}
Các ông/ bà nêu trên cam đoan đã hiểu rõ và tự chịu trách nhiệm về nội dung của tờ văn bản này và đã ký vào giấy tờ, văn bản này trước mặt tôi
[center] __**Số chứng thực {{certAuthNumber}}-SCT/CK**__`,
    leftSignerTitle: '',
    leftSignerHint: '',
    leftSignerName: '',
    rightSignerTitle: 'CÔNG CHỨNG VIÊN',
    rightSignerHint: '',
    rightSignerName: '{{notaryOfficerName}}',
  };
}

export function buildBienDongSecondPage(): NonNullable<DocTemplateDef['secondPage']> {
  return {
    headerMode: 'none',
    topItalicNote:
      'Mẫu số 14a. Danh sách những người sử dụng chung thửa đất, sở hữu chung tài sản gắn liền với đất',
    title:
      'DANH SÁCH\nNHỮNG NGƯỜI SỬ DỤNG CHUNG THỬA ĐẤT, SỞ HỮU CHUNG\nTÀI SẢN GẮN LIỀN VỚI ĐẤT',
    subtitle: '(Kèm theo Mẫu số 14)',
    body: `[center] Sử dụng chung thửa đất: ☐; Sở hữu chung tài sản gắn liền với đất: ☐ *(Đánh dấu vào ô lựa chọn)*
[[CO_OWNERS_TABLE_14A]]`,
    signerDateLine: '{{signPlace}}, {{docDatePhrase}}',
    centerSignerHeading: true,
    plainSignerNames: true,
    leftSignerTitle: '',
    leftSignerHint: '',
    leftSignerName: '{{bSignerNames}}',
    rightSignerTitle: 'Người sử dụng đất/Người kê khai',
    rightSignerHint: '(Ký và ghi rõ họ tên)',
    rightSignerName: '',
  };
}

function buildBienDongTemplate(procedureId: ProcedureId): DocTemplateDef {
  const id =
    procedureId === 'thua-ke'
      ? 'tk-02-bien-dong'
      : procedureId === 'tang-cho'
        ? 'tc-02-bien-dong'
        : 'cn-02-bien-dong';
  const reasonLine =
    procedureId === 'thua-ke'
      ? 'Nhận thừa kế thửa đất số {{parcelNumber}}; Tờ bản đồ số: {{mapSheetNumber}}'
      : procedureId === 'tang-cho'
        ? 'Nhận tặng cho thửa đất số {{parcelNumber}}; Tờ bản đồ số: {{mapSheetNumber}}'
        : 'Nhận chuyển nhượng thửa đất số {{parcelNumber}}; Tờ bản đồ số: {{mapSheetNumber}}';
  const docLine =
    procedureId === 'thua-ke'
      ? 'Văn bản phân chia di sản thừa kế và tặng cho QSDĐ'
      : procedureId === 'tang-cho'
        ? 'Hợp đồng tặng cho QSDĐ'
        : 'Hợp đồng chuyển nhượng QSDĐ';

  return {
    id,
    procedureId,
    shortLabel: 'Mẫu 02: Đơn biến động (14/ĐK)',
    topFormLabel: 'Mẫu số: 14 Đơn đăng ký biến động đất đai, tài sản gắn liền với đất',
    title: 'ĐƠN ĐĂNG KÝ BIẾN ĐỘNG ĐẤT ĐAI, TÀI SẢN GẮN LIỀN VỚI ĐẤT',
    subtitle: '',
    headerMode: 'national',
    hideDateLine: true,
    recipientLine: '{{receivingAgency}}',
    signerDateLine: '{{signPlace}}, {{docDatePhrase}}',
    plainSignerNames: true,
    leftSignerTitle: '',
    leftSignerHint: '',
    leftSignerName: '',
    rightSignerTitle: 'Người viết đơn',
    rightSignerHint: '(Ký, ghi rõ họ tên và đóng dấu nếu có)',
    rightSignerName: '{{bFullName}}',
    body: `[left] I. Người sử dụng đất, chủ sở hữu tài sản gắn liền với đất:
[left] - Tên: {{bGender}} {{bFullName}}, sinh ngày {{bBirthDate}}
[left] - Giấy tờ nhân thân/pháp nhân: {{bIdType}} số: {{bIdNumber}}, ngày cấp {{bIssueDate}}, Nơi cấp: {{bIssuePlace}}
[left] - Địa chỉ: {{bAddress}}
[left] - Mã số thuế (nếu có): {{bIdNumber}}
[left] - Điện thoại liên hệ (nếu có): {{bPhone}}          Hộp thư điện tử (nếu có): ..........
*(Trường hợp có nhiều đồng sử dụng, sở hữu thì kê khai thông tin một người đại diện; đồng thời lập danh sách theo Bảng 14a đính kèm)*
[left] II. Nội dung biến động:
[left] - ${reasonLine}
[left] - Tôi có nhu cầu cấp mới GCN QSDĐ
[left] III. Thông tin về đối tượng được miễn, giảm nghĩa vụ tài chính về đất đai (nếu có):
[left] ........................................................................................................................................
[left] IV. Giấy tờ liên quan đến nội dung biến động nộp kèm theo đơn này gồm có:
[left] (1) Giấy chứng nhận QSDĐ
[left] (2) ${docLine}
[left] (3) ....................................................................................................................................
[left] V. Cam kết của chủ sử dụng đất
[left] (1) Thành viên hộ gia đình: ............................................................................................
[left] (2) Tình trạng tranh chấp đất đai: Không tranh chấp
[left] (3) Sự thay đổi ranh giới so với ranh giới được cấp Giấy chứng nhận: Không thay đổi
[left] Cam đoan nội dung kê khai trên đơn là đúng sự thật và chịu trách nhiệm trước pháp luật.`,
    secondPage: buildBienDongSecondPage(),
  };
}

const TAX_CIRCULAR_89_NOTE =
  '(Kèm theo Thông tư số 89/2026/TT-BTC ngày 30 tháng 6 năm 2026 của Bộ trưởng Bộ Tài chính)';
const TAX_AGENT_LEFT_TITLE =
  'NGƯỜI TRỰC TIẾP THỰC HIỆN DỊCH VỤ LÀM THỦ TỤC VỀ THUẾ';
const TAX_AGENT_LEFT_NOTE =
  'Họ và tên:...........................\nChứng chỉ nghiệp vụ chuyên môn về thuế số:...................';

function buildLptbTemplate(procedureId: ProcedureId): DocTemplateDef {
  const id =
    procedureId === 'thua-ke'
      ? 'tk-03-lptb'
      : procedureId === 'tang-cho'
        ? 'tc-03-lptb'
        : 'cn-03-lptb';
  const originText =
    procedureId === 'thua-ke'
      ? 'Nhận thừa kế QSDĐ'
      : procedureId === 'tang-cho'
        ? 'Nhận tặng cho QSDĐ'
        : 'Đất chuyển nhượng';
  const checkCn = procedureId === 'chuyen-nhuong' ? '☑' : '☐';
  const checkTk = procedureId === 'thua-ke' ? '☑' : '☐';
  const checkTc = procedureId === 'tang-cho' ? '☑' : '☐';
  const docLabel =
    procedureId === 'thua-ke'
      ? 'Văn bản khai nhận/phân chia di sản thừa kế'
      : procedureId === 'tang-cho'
        ? 'Hợp đồng tặng cho QSDĐ'
        : 'Hợp đồng chuyển nhượng QSDĐ';
  const exemptReason =
    procedureId === 'thua-ke'
      ? 'Nhận thừa kế QSDĐ'
      : procedureId === 'tang-cho'
        ? 'Nhận tặng cho QSDĐ'
        : '..............................';
  const priceDisplay =
    procedureId === 'chuyen-nhuong' ? '{{transferPriceFormatted}}' : '..................';

  return {
    id,
    procedureId,
    shortLabel: 'Mẫu 03: Tờ khai Lệ phí trước bạ',
    title: 'TỜ KHAI LỆ PHÍ TRƯỚC BẠ',
    subtitle: '(Áp dụng đối với nhà, đất)',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 01/LPTB',
    formSubtitle: TAX_CIRCULAR_89_NOTE,
    hideDateLine: true,
    signerDateLine: '{{signPlace}}, {{docDatePhrase}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: TAX_AGENT_LEFT_NOTE,
    leftSignerName: '',
    rightSignerTitle:
      'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ hoặc TỔ CHỨC, CÁ NHÂN ĐƯỢC ỦY QUYỀN KHAI THAY',
    rightSignerHint: '(Ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Ký điện tử/ Xác nhận điện tử)',
    rightSignerName: '{{bFullName}}',
    body: `[center] **[01]** Kỳ tính thuế: Theo từng lần phát sinh {{docDatePhrase}}
[center] **[02]** Lần đầu: ☐        **[03]** Bổ sung lần thứ: 1
[center] ☐  Tổ chức, cá nhân được ủy quyền khai thay cho người nộp thuế

[left] **[04] Người nộp thuế:** {{bFullName}}
[left] **[05]** Ngày, tháng, năm sinh (Đối với người nộp thuế là cá nhân, đại diện hộ gia đình): {{bBirthDate}}
[left] **[06]** Mã số thuế: {{bIdNumber}}
[left] **[07]** Số định danh cá nhân/Số hộ chiếu: {{bIdType}} số {{bIdNumber}}
[left] **[08]** Địa chỉ: {{bAddress}}
[left] **[09]** Xã/phường/đặc khu: {{b_xa}}    **[10]** Tỉnh/Thành phố: {{b_tinh}}
[left] **[11]** Điện thoại: {{bPhone}}      **[12]** Fax: ............   **[13]** Email: ..................
[left] **[14] Tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế; hoặc Tổ chức, cá nhân được ủy quyền khai thay (nếu có):** ................................................
[left] **[15]** Mã số thuế: ........................................................................................
[left] **[16]** Hợp đồng dịch vụ làm thủ tục về thuế: Số: .................... ngày ..................
[left] **ĐẶC ĐIỂM NHÀ ĐẤT:**
[left] 1. Đất: ............................................................................................................
[left] 1.1. Thửa đất số (Số hiệu thửa đất): {{parcelNumber}} ; Tờ bản đồ số: {{mapSheetDisplay}}
[left] 1.2. Địa chỉ thửa đất:
[left] 1.2.1. Số nhà: ........ Tòa nhà: ................ Ngõ/Hẻm: ..................................
[left] Đường/Phố: .............................. Thôn/xóm/ấp: {{thon}}
[left] 1.2.2. Xã/phường/đặc khu: {{xa_ten}}
[left] 1.2.3. Tỉnh/thành phố: {{tinh_ten}}
[left] 1.3. Vị trí thửa đất (mặt tiền đường phố hay ngõ, hẻm): ....................................
[left] 1.4. Mục đích sử dụng đất: {{taxPurposeSummary}}
[left] 1.5. Diện tích (m²): {{totalArea}}m²
[left] 1.6. Nguồn gốc nhà đất: (đất được Nhà nước giao, cho thuê; đất nhận chuyển nhượng; nhận thừa kế, hoặc nhận tặng cho): ${originText}
[left] a) Tên tổ chức, cá nhân chuyển giao QSDĐ:
[left] - Tên tổ chức/cá nhân chuyển giao QSDĐ: {{a_ong}} {{aFullName}}
[left] - Mã số thuế: {{aIdNumber}}
[left] - Số định danh cá nhân/ Số hộ chiếu: {{aIdNumber}}
[left] - Địa chỉ người giao QSDĐ: {{aAddress}}
[left] b) Thời điểm làm giấy tờ chuyển giao QSDĐ {{docDatePhrase}}
[left] 1.7. Giá trị đất thực tế chuyển giao (nếu có): ${procedureId === 'chuyen-nhuong' ? '{{transferPriceFormatted}}' : '....................'}
[left] 2. Nhà:
[left] 2.1. Thông tin về nhà ở, nhà làm việc, nhà sử dụng cho mục đích khác:
[left] Cấp nhà: ...................... Loại nhà: ...................... Hạng nhà: ......................
[left] Trường hợp là nhà ở chung cư:
[left] Chủ dự án: .................... Địa chỉ dự án, công trình: ....................................
[left] Kết cấu: ........................ Số tầng nổi: ............ Số tầng hầm: ............
[left] Diện tích sở hữu chung (m²): ........   Diện tích sở hữu riêng (m²): ........
[left] 2.2. Diện tích nhà (m²):
[left] Diện tích xây dựng (m²): ............................................................................
[left] Diện tích sàn xây dựng (m²): ......................................................................
[left] 2.3. Nguồn gốc nhà: ....................................................................................
[left] a) Tự xây dựng:
[left] - Năm hoàn công (hoặc năm bắt đầu sử dụng nhà): ......................................
[left] b) Mua, thừa kế, tặng cho:
[left] - Thời điểm làm giấy tờ chuyển giao nhà: Ngày ........ tháng ........ năm ........
[left] 2.4. Giá trị nhà (đồng): ..................................................................................
[left] 3. Giá trị nhà, đất thực tế nhận chuyển nhượng ${checkCn}, nhận thừa kế ${checkTk}, nhận tặng cho ${checkTc} (đồng): ${priceDisplay}
[left] 4. Tài sản thuộc diện được miễn lệ phí trước bạ (lý do): ${exemptReason}
[left] 5. Thông tin đồng chủ sở hữu nhà, đất (nếu có):
[[LPTB_CO_OWNERS_TABLE]]
[left] 6. Giấy tờ có liên quan, gồm:
[left] - ${docLabel}
[left] - Bản gốc GCN
[left] Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về số liệu đã khai./.`,
  };
}

function buildTncnTemplate(procedureId: ProcedureId): DocTemplateDef {
  const id =
    procedureId === 'thua-ke'
      ? 'tk-04-tncn'
      : procedureId === 'tang-cho'
        ? 'tc-04-tncn'
        : 'cn-04-tncn';
  const originText =
    procedureId === 'thua-ke'
      ? 'Nhận thừa kế QSDĐ'
      : procedureId === 'tang-cho'
        ? 'Nhận tặng cho QSDĐ'
        : 'Đất nhận chuyển nhượng QSDĐ';
  const checkCn = procedureId === 'chuyen-nhuong' ? '☑' : '☐';
  const checkTkTc = procedureId !== 'chuyen-nhuong' ? '☑' : '☐';
  const docLabel =
    procedureId === 'thua-ke'
      ? 'Văn bản khai nhận/phân chia di sản thừa kế'
      : procedureId === 'tang-cho'
        ? 'Hợp đồng tặng cho QSDĐ'
        : 'Hợp đồng chuyển nhượng QSDĐ';
  const isTransfer = procedureId === 'chuyen-nhuong';
  const signerName = procedureId === 'thua-ke' ? '{{bFullName}}' : '{{aFullName}}';

  return {
    id,
    procedureId,
    shortLabel: 'Mẫu 04: Tờ khai Thuế TNCN',
    title: 'TỜ KHAI THUẾ THU NHẬP CÁ NHÂN',
    subtitle: '(Áp dụng đối với cá nhân có thu nhập từ chuyển nhượng bất động sản; thu nhập từ nhận thừa kế và nhận quà tặng là bất động sản)',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 03/BĐS-TNCN',
    formSubtitle: TAX_CIRCULAR_89_NOTE,
    hideDateLine: true,
    signerDateLine: '{{signPlace}}, {{docDatePhrase}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: TAX_AGENT_LEFT_NOTE,
    leftSignerName: '',
    rightSignerTitle: 'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ',
    rightSignerHint: '(Chữ ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Xác nhận điện tử/Ký điện tử)',
    rightSignerName: signerName,
    body: `[center] **[01]** Kỳ tính thuế: Lần phát sinh: {{docDatePhraseCap}}
[center] **[02]** Lần đầu: ☐        **[03.1]** Bổ sung lần thứ: 1
[center] **[03.2]** Số Thông báo lần trước liền kề: ....

[left] **I. THÔNG TIN NGƯỜI CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[[TNCN_PARTY_A_TABLE]]
[left] **[05]** Tổ chức, cá nhân khai, nộp thuế thay (nếu có): ....................................................
[left] **[06]** Mã số thuế (nếu có): ........................................................................................
[left] **[07]** Văn bản ủy quyền (nếu có): Số ................ ngày ..... tháng ..... năm ............
[left] **[08]** Tên tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế (nếu có): ....................
[left] **[09]** Mã số thuế: ..................................................................................................
[left] **[10]** Hợp đồng dịch vụ làm thủ tục về thuế: Số ........................ ngày ......................

[left] **II. THÔNG TIN NGƯỜI NHẬN CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[[TNCN_PARTY_B_TABLE]]

[left] **III. LOẠI BẤT ĐỘNG SẢN CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[left] **[12]** Quyền sử dụng đất và tài sản gắn liền trên đất      ☐
[left] **[13]** Quyền sở hữu hoặc sử dụng nhà ở      ☐
[left] **[14]** Quyền thuê đất, thuê mặt nước      ☐
[left] **[15]** Bất động sản khác      ☐

[left] **IV. ĐẶC ĐIỂM BẤT ĐỘNG SẢN CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[left] **[16]** Giấy tờ về quyền sử dụng đất:
[left] **[16.1]** Loại giấy tờ: GCN QSDĐ
[left] **[16.2]** Số: {{certSerial}}   **[16.3]** Nơi cấp: {{certIssuer}}   **[16.4]** Ngày cấp: {{certIssueDate}}
[left] **[17]** Hợp đồng mua bán nhà ở, công trình xây dựng hình thành trong tương lai ký với chủ dự án cấp 1, cấp 2 hoặc Sàn giao dịch của chủ dự án:
[left] **[17.1]** Số: ..................   **[17.2]** Ngày: ..................
[left] **[17.3]** Tỷ lệ góp vốn: ..................
[left] **[18]** Hợp đồng chuyển nhượng trao đổi bất động sản:
[left] **[18.1]** Số: ........   **[18.2]** Nơi lập: ${isTransfer ? '{{noi_ky_ngan}}' : '................'}   **[18.3]** Ngày lập: ${isTransfer ? '{{docDate}}' : '................'}
[left] **[18.4]** Cơ quan chứng thực: ${isTransfer ? '{{noi_ky_ngan}}' : '................'}   **[18.5]** Ngày chứng thực: ${isTransfer ? '{{docDate}}' : '................'}
[left] **[19]** Văn bản phân chia di sản thừa kế, quà tặng là bất động sản:
[left] **[19.1]** Nơi lập hồ sơ nhận thừa kế, quà tặng: ${!isTransfer ? '{{noi_ky_ngan}}' : '............................'}
[left] **[19.2]** Ngày lập: ${!isTransfer ? '{{docDate}}' : '........................'}
[left] **[19.3]** Cơ quan chứng thực: ${!isTransfer ? '{{noi_ky_ngan}}' : '............................'}
[left] **[19.4]** Ngày chứng thực: ${!isTransfer ? '{{docDate}}' : '........................'}
[left] **[20]** Thông tin về đất:
[left] **[20.1]** Thửa đất số: {{parcelNumber}} ;   **[20.2]** Tờ bản đồ số: {{mapSheetDisplay}}
[left] **[20.3]** Địa chỉ: {{thon}}
[left] **[20.4]** Xã/Phường/Đặc khu: {{xa_ten}}
[left] **[20.5]** Tỉnh/thành phố: {{tinh_ten}}
[left] **[20.6]** Loại đất, vị trí thửa đất (1, 2, 3, 4...)
| STT | Đường | Đoạn đường | Vị trí | Loại đất | Hệ số (nếu có) | Diện tích (m²) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| ... | | | | | | |
[left] **[20.7]** Nguồn gốc đất: (Đất được nhà nước giao, cho thuê; Đất nhận chuyển nhượng; nhận thừa kế, hoặc nhận tặng cho...): ${originText}
[left] **[20.8]** Thời hạn sử dụng đất:
[left] - Ổn định lâu dài ☐
[left] - Có thời hạn: ...năm. Từ ngày .../..../... đến ngày: .../..../....
[left] **[20.9]** Giá trị đất thực tế chuyển giao (nếu có): ${isTransfer ? '{{transferPriceFormatted}}' : '........................'} đồng
[left] **[21]** Thông tin về nhà ở, công trình xây dựng: (tự điền nếu có tài sản gắn liền)
[left] **[21.1]** Nhà ở riêng lẻ: Loại: ......... Cấp nhà: ...... DT xây dựng: ......... m²
[left] **[21.5]** Nhà ở chung cư: Chủ dự án: .................. Địa chỉ: ..................
[left] **[21.16]** Nguồn gốc nhà: Tự xây dựng ☐    Chuyển nhượng ☐
[left] **[21.19]** Giá trị nhà thực tế chuyển giao (nếu có): ........................ đồng
[left] **[22]** Tài sản gắn liền với đất: Loại: .................. Giá trị thực tế: .................. đồng

[left] **V. THU NHẬP TỪ CHUYỂN NHƯỢNG BẤT ĐỘNG SẢN; TỪ NHẬN THỪA KẾ, QUÀ TẶNG LÀ BẤT ĐỘNG SẢN**
[left] **[23]** Loại thu nhập:
[left] **[23.1]** Thu nhập từ chuyển nhượng bất động sản      ${checkCn}
[left] **[23.2]** Thu nhập từ nhận thừa kế, quà tặng      ${checkTkTc}
[left] **[24]** Giá trị chuyển nhượng bất động sản và tài sản khác gắn liền với đất: ${isTransfer ? '{{transferPriceFormatted}}' : '....'} đồng
[left] **[25]** Giá trị bất động sản nhận thừa kế, quà tặng: ${!isTransfer ? '{{transferPriceFormatted}}' : '........................'} đồng
[left] **[26]** Miễn thuế thu nhập từ chuyển nhượng bất động sản, thu nhập từ nhận thừa kế, quà tặng là bất động sản:
| STT | Họ và tên | Mã số thuế/Số định danh cá nhân | Lý do miễn thuế (nhà, đất ở duy nhất) | Lý do miễn khác |
| --- | --- | --- | --- | --- |
| 1 | | | ☐ | |
| 2 | | | ☐ | |
| ... | | | ☐ | |

[left] **VI. HỒ SƠ KÈM THEO GỒM:**
[left] - ${docLabel}
[left] - Bản gốc GCN
[left] Tôi cam đoan những nội dung kê khai là đúng và chịu trách nhiệm trước pháp luật về những nội dung đã khai./.`,
  };
}

function buildPnnTemplate(procedureId: ProcedureId): DocTemplateDef {
  const id =
    procedureId === 'thua-ke'
      ? 'tk-06-pnn'
      : procedureId === 'tang-cho'
        ? 'tc-06-pnn'
        : 'cn-06-pnn';
  const originText =
    procedureId === 'thua-ke'
      ? 'Đất nhận thừa kế QSDĐ'
      : procedureId === 'tang-cho'
        ? 'Đất nhận tặng cho QSDĐ'
        : 'Đất nhận chuyển nhượng QSDĐ';

  return {
    id,
    procedureId,
    shortLabel: 'Mẫu 06: Tờ khai Thuế PNN',
    title: 'TỜ KHAI THUẾ SỬ DỤNG ĐẤT PHI NÔNG NGHIỆP',
    subtitle: '(Áp dụng đối với hộ gia đình, cá nhân)',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 01/MGTH',
    formSubtitle: TAX_CIRCULAR_89_NOTE,
    hideDateLine: true,
    signerDateLine: '{{signPlace}}, {{docDatePhrase}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: TAX_AGENT_LEFT_NOTE,
    leftSignerName: '',
    rightSignerTitle: 'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ',
    rightSignerHint: '(Ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Ký điện tử/Xác nhận điện tử)',
    rightSignerName: '{{bFullName}}',
    body: `[center] **[01]** Kỳ tính thuế: Năm {{nam_ky}}
[center] **[02]** Lần đầu: ☐        **[03]** Bổ sung lần thứ: 1
[left] **1. Người nộp thuế:**
[left] **[04]** Họ và tên: {{bFullName}}
[left] **[05]** Ngày, tháng, năm sinh: {{bBirthDate}}
[left] **[06]** Mã số thuế: {{bIdNumber}}
[left] **[07]** Số định danh cá nhân/Số hộ chiếu: {{bIdType}} số: {{bIdNumber}} Ngày cấp: {{bIssueDate}}, Nơi cấp: {{bIssuePlace}}
[left] **[08]** Địa chỉ cư trú:
[left] **[08.1]** Số nhà: ........................   **[08.2]** Đường/phố: ........................
[left] **[08.3]** Tổ/thôn: {{b_thon}}   **[08.4]** Xã/Phường/Đặc khu: {{b_xa}}
[left] **[08.5]** Tỉnh/Thành phố: {{b_tinh}}
[left] **[09]** Địa chỉ nhận thông báo thuế: {{bAddress}}
[left] **[10]** Điện thoại: {{bPhone}}
[left] **2. Tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế (nếu có):**
[left] **[11]** Tên tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế: ........................
[left] **[12]** Mã số thuế: ........................................................................................
[left] **[13]** Hợp đồng dịch vụ làm thủ tục về thuế: Số: .................. Ngày: ..................
[left] **3. Thửa đất chịu thuế:**
[left] **[14]** Thông tin người sử dụng đất:
[[PNN_TAXPAYERS_TABLE]]
[left] **[15]** Nguồn gốc thửa đất (đất được nhà nước giao, cho thuê; đất nhận chuyển nhượng, nhận thừa kế, nhận tặng cho, nhận góp vốn): ${originText}
[left] Trường hợp thửa đất có nguồn gốc nhận chuyển nhượng, nhận thừa kế, nhận tặng cho, nhận góp vốn:
[left] **[15.1]** Tên tổ chức, cá nhân chuyển giao quyền sử dụng đất: {{aFullName}}
[left] **[15.2]** Mã số thuế: {{aIdNumber}}
[left] **[15.3]** Số định danh cá nhân/Số hộ chiếu: {{aIdNumber}}
[left] **[15.4]** Mã phi nông nghiệp (nếu có): ..................................................................
[left] **[16]** Địa chỉ thửa đất:
[left] **[16.1]** Số nhà: ........................   **[16.2]** Đường/phố: ........................
[left] **[16.3]** Tổ/thôn: {{thon}}   **[16.4]** Xã/Phường/Đặc khu: {{xa_ten}}
[left] **[16.5]** Tỉnh/Thành phố: {{tinh_ten}}
[left] **[17]** Là thửa đất duy nhất: ☐
[left] **[18]** Đăng ký kê khai tổng hợp tại (Xã/phường/đặc khu): ................................
[left] **[19]** Đã có giấy chứng nhận: ☐
[left] **[19.1]** Số giấy chứng nhận: {{certSerial}}   **[19.2]** Ngày cấp: {{certIssueDate}}
[left] **[19.3]** Thửa đất số: {{parcelNumber}}   **[19.4]** Tờ bản đồ số: {{mapSheet2Cap}}
[left] **[19.5]** Diện tích: {{residentialArea}}m²   **[19.6]** Loại đất/ Mục đích sử dụng: ONT
[left] **[20]** Tổng diện tích thực tế sử dụng cho mục đích phi nông nghiệp:
[left] **[20.1]** Diện tích đất sử dụng đúng mục đích: ........................
[left] **[20.2]** Diện tích đất sử dụng không đúng mục đích: ........................
[left] **[20.3]** Diện tích đất chưa sử dụng theo đúng quy định: ........................
[left] **[20.4]** Hạn mức (nếu có): ........................
[left] **[20.5]** Diện tích đất lấn, chiếm: ........................
[left] **[21]** Chưa có giấy chứng nhận: ☐
[left] **[21.1]** Diện tích: {{residentialArea}}m²   **[21.2]** Loại đất/ Mục đích đang sử dụng: ONT
[left] **[22]** Thời điểm bắt đầu sử dụng đất: ........................
[left] **[23]** Thời điểm thay đổi thông tin của thửa đất: ........................
[left] **4. Đối với đất ở nhà nhiều tầng nhiều hộ ở, nhà chung cư [24]** *(tính trên diện tích sàn thực tế sử dụng)*:
[left] **[24.1]** Loại nhà: ............ **[24.2]** Diện tích: ........ **[24.3]** Hệ số phân bổ: ....
[left] **5. Miễn, giảm thuế [25]**
[left] **[25.1]** *Trường hợp miễn, giảm (ghi rõ trường hợp thuộc diện được miễn, giảm thuế như: thương binh, gia đình thương binh liệt sỹ, đối tượng chính sách, ...):* ........................................................................................
[left] **[25.2]** Kỳ tính thuế/Khoảng thời gian đề nghị miễn, giảm: ................................
[left] <Trường hợp người nộp thuế đề nghị miễn thuế, giảm thuế, người nộp thuế nộp bản sao các giấy tờ chứng minh thuộc đối tượng được miễn thuế, giảm thuế. Cơ quan thuế căn cứ nội dung kê khai tại mục này để quyết định miễn thuế, giảm thuế theo quy định pháp luật, người nộp thuế không phải làm hồ sơ đề nghị miễn thuế, giảm thuế.>
[left] Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về số liệu đã khai./.`,
  };
}

export const DEFAULT_TEMPLATES: DocTemplateDef[] = [
  // ===================== 1. CHUYỂN NHƯỢNG =====================
  {
    id: 'cn-01-hop-dong',
    procedureId: 'chuyen-nhuong',
    shortLabel: 'Mẫu 01: Hợp đồng chuyển nhượng',
    title: 'HỢP ĐỒNG CHUYỂN NHƯỢNG QUYỀN SỬ DỤNG ĐẤT',
    subtitle: '',
    headerMode: 'national',
    hideDateLine: true,
    leftSignerTitle: 'BÊN CHUYỂN NHƯỢNG (BÊN A)',
    leftSignerHint: '(Ký, điểm chỉ và ghi rõ họ tên)',
    rightSignerTitle: 'BÊN NHẬN CHUYỂN NHƯỢNG (BÊN B)',
    rightSignerHint: '(Ký, điểm chỉ và ghi rõ họ tên)',
    body: `Hôm nay, {{docDatePhrase}}, tại {{docPlace}}, chúng tôi gồm có:
**__Bên chuyển nhượng:__** *(Sau đây gọi tắt là **bên A**):*
{{contractPartyABlock}}
**__Bên nhận chuyển nhượng__** *(sau đây gọi là **bên B**):*
{{contractPartyBBlock}}
***Hai bên đồng ý thực hiện việc chuyển nhượng quyền sử dụng đất theo các thoả thuận sau đây:***

[center] **ĐIỀU 1**
[center] **QUYỀN SỬ DỤNG ĐẤT CHUYỂN NHƯỢNG**
**1. Quyền sử dụng đất.**
Bên A là chủ sở hữu tài sản đối với thửa đất theo Giấy chứng nhận quyền sử dụng đất số phát hành {{certSerial}}, số vào sổ {{certBookNumber}} do {{certIssuer}} cấp ngày {{certIssueDate}} đứng tên {{certOwnerName}}.
**Thông tin thửa đất cụ thể như sau:**
a, Thửa đất số: {{parcelNumber}}; Tờ bản đồ số: {{mapSheetNumber}}
b, Diện tích: {{totalArea}}m²
c, Loại đất: {{landPurpose}}
d, Thời hạn sử dụng: {{landDuration}}
đ, Hình thức sử dụng: {{landUsageFormA}}
e, Địa chỉ thửa đất: {{parcelAddress}}{{contractChangesBlock}}
**2. Phần đất chuyển nhượng:**
Bên A chuyển nhượng cho bên B toàn bộ diện tích đất thuộc quyền sử dụng của bên A và bên B đồng ý nhận chuyển nhượng toàn bộ diện tích thuộc quyền sử dụng đất từ bên A được nêu tại khoản 1 Điều 1 của Hợp đồng này là:
a, Thửa đất số: {{parcelNumber}}; Tờ bản đồ số: {{mapSheetNumber}}
b, Diện tích: {{totalArea}}m²
c, Loại đất: {{transferLandDetail}}
d, Thời hạn sử dụng: {{transferDurationDetail}}
đ, Hình thức sử dụng: {{landUsageFormB}}
e, Địa chỉ thửa đất: {{parcelAddress}}

[center] **ĐIỀU 2**
[center] **GIÁ CHUYỂN NHƯỢNG VÀ PHƯƠNG THỨC THANH TOÁN**
1. Giá chuyển nhượng quyền sử dụng đất nêu tại Điều 1 của Hợp đồng này là: {{transferPriceFormatted}} ({{transferPriceWords}}).
2. Phương thức thanh toán: Tiền mặt.
3. Việc thanh toán số tiền nêu tại khoản 1 Điều này do hai bên tự thực hiện và chịu trách nhiệm trước pháp luật. Hai bên thanh toán tiền không có sự chứng kiến của công chứng viên. Bên A công nhận đã nhận đủ số tiền chuyển nhượng quyền sử dụng đất nêu trên do bên B thanh toán.

[center] **ĐIỀU 3**
[center] **VIỆC GIAO VÀ ĐĂNG KÝ QUYỀN SỬ DỤNG ĐẤT**
1. Bên A có nghĩa vụ giao thửa đất nêu tại Điều 1 của Hợp đồng này cùng với giấy tờ về quyền sử dụng đất cho bên B ngay sau khi hai bên ký kết xong Hợp đồng này.
2. Bên B có nghĩa vụ thực hiện đăng ký quyền sử dụng đất tại cơ quan có thẩm quyền theo quy định của pháp luật.

[center] **ĐIỀU 4**
[center] **TRÁCH NHIỆM CỦA CÁC BÊN**
- Thuế, phí, lệ phí liên quan đến việc chuyển nhượng quyền sử dụng đất theo Hợp đồng này do {{taxPaymentParty}} chịu trách nhiệm nộp.
- Bên A có trách nhiệm phối hợp với bên B để thực hiện các thủ tục cho đến khi hoàn tất việc chuyển nhượng, bên B được cấp Giấy chứng nhận quyền sử dụng đất.

[center] **ĐIỀU 5**
[center] **PHƯƠNG THỨC GIẢI QUYẾT TRANH CHẤP HỢP ĐỒNG**
Trong quá trình thực hiện Hợp đồng này, nếu phát sinh tranh chấp, các bên cùng nhau thương lượng giải quyết trên nguyên tắc tôn trọng quyền lợi của nhau; trong trường hợp không giải quyết được thì một trong hai bên có quyền khởi kiện để yêu cầu Toà án có thẩm quyền giải quyết theo quy định của pháp luật.

[center] **ĐIỀU 6**
[center] **CAM ĐOAN CỦA CÁC BÊN**
Bên A và bên B chịu trách nhiệm trước pháp luật về những lời cam đoan sau đây:
**1. Bên A cam đoan:**
1.1. Những thông tin về nhân thân, về thửa đất đã ghi trong Hợp đồng này là đúng sự thật.
1.2. Thửa đất thuộc trường hợp được chuyển nhượng quyền sử dụng đất theo quy định của pháp luật.
1.3. Tại thời điểm giao kết Hợp đồng này:
a) Thửa đất không có tranh chấp.
b) Quyền sử dụng đất không bị kê biên để bảo đảm thi hành án.
1.4. Việc giao kết Hợp đồng này hoàn toàn tự nguyện, không bị lừa dối, không bị ép buộc.
1.5. Thực hiện đúng và đầy đủ các thoả thuận đã ghi trong Hợp đồng này.
**2. Bên B cam đoan:**
2.1. Những thông tin về nhân thân đã ghi trong Hợp đồng này là đúng sự thật;
2.2. Đã xem xét kỹ, biết rõ về thửa đất nêu tại Điều 1 của Hợp đồng này và các giấy tờ về quyền sử dụng đất.
2.3. Việc giao kết Hợp đồng này hoàn toàn tự nguyện, không bị lừa dối, không bị ép buộc.
2.4. Thực hiện đúng và đầy đủ các thoả thuận đã ghi trong Hợp đồng này.

[center] **ĐIỀU 7**
[center] **ĐIỀU KHOẢN CUỐI CÙNG**
7.1. Bản Hợp đồng này có hiệu lực ngay sau khi hai bên ký kết và được chứng thực. Mọi sửa đổi, bổ sung các điều khoản của Hợp đồng này chỉ có giá trị khi hai bên đã thương thảo đi đến thống nhất và được lập thành văn bản, được cán bộ {{docPlace}} chứng thực.
7.2. Hai bên đã tự đọc lại bản Hợp đồng này, đã hiểu rõ quyền, nghĩa vụ, lợi ích hợp pháp của mình và hậu quả pháp lý của việc giao kết Hợp đồng này; đồng ý tất cả các điều khoản ghi trong Hợp đồng này. Hai bên hoàn toàn nhất trí và cùng nhau ký tên và điểm chỉ vào Hợp đồng này trước sự có mặt của cán bộ {{docPlace}}.`,
  },
  buildBienDongTemplate('chuyen-nhuong'),
  buildLptbTemplate('chuyen-nhuong'),
  buildTncnTemplate('chuyen-nhuong'),
  buildPnnTemplate('chuyen-nhuong'),
  {
    id: 'cn-05-uy-quyen',
    procedureId: 'chuyen-nhuong',
    shortLabel: 'Mẫu 05: Giấy ủy quyền nộp hồ sơ',
    title: 'GIẤY ỦY QUYỀN',
    subtitle: '(Về việc nộp hồ sơ, kê khai thuế và nhận kết quả thủ tục chuyển nhượng đất đai)',
    headerMode: 'national',
    hideDateLine: true,
    leftSignerTitle: 'BÊN ỦY QUYỀN',
    leftSignerHint: '(Ký, ghi rõ họ tên)',
    leftSignerName: '{{aSignerNames}}',
    rightSignerTitle: 'BÊN ĐƯỢC ỦY QUYỀN',
    rightSignerHint: '(Ký, ghi rõ họ tên)',
    rightSignerName: '{{cSignerName}}',
    body: SHARED_UY_QUYEN_BODY,
    secondPage: buildUyQuyenSecondPage('chuyen-nhuong'),
  },

  // ===================== 2. THỪA KẾ =====================
  {
    id: 'tk-01-khai-nhan',
    procedureId: 'thua-ke',
    shortLabel: 'Mẫu 01: VB phân chia di sản thừa kế',
    title: 'VĂN BẢN THỎA THUẬN PHÂN CHIA DI SẢN THỪA KẾ\nVÀ TẶNG CHO QUYỀN SỬ DỤNG ĐẤT',
    subtitle: '',
    headerMode: 'national',
    hideDateLine: true,
    centerSignerHeading: true,
    leftSignerTitle: '',
    leftSignerHint: '',
    rightSignerTitle: 'NHỮNG NGƯỜI THAM GIA THỎA THUẬN',
    rightSignerHint: '(Ký, điểm chỉ và ghi rõ họ tên)',
    rightSignerName: '',
    body: `Hôm nay, {{docDatePhrase}}, tại {{docPlace}}, chúng tôi gồm có:
{{heirsListBlock}}
***Chúng tôi cùng lập văn bản này để thoả thuận về việc phân chia di sản thừa kế và tặng cho với những nội dung cụ thể như sau:***

**II. VỀ DI SẢN THỪA KẾ VÀ QUAN HỆ THỪA KẾ:**
**1. Người để lại di sản:**
* {{aGender}} **{{aFullName}}**, sinh ngày: {{aBirthDate}}, đã chết ngày {{deathDate}} theo Trích lục khai tử số {{deathCertNumber}} ngày {{deathCertDate}} của {{deathCertIssuer}}. Nơi chết: {{deathPlace}}.
**2. Di sản:**
Di sản của {{aGenderLower}} **{{aFullName}}** để lại là {{inheritanceShare}} quyền sử dụng đất tại Thửa đất số: **{{parcelNumber}}**, tờ bản đồ số: **{{mapSheetDisplayInherit}}**, địa chỉ thửa đất tại: {{parcelAddress}} theo Giấy chứng nhận quyền sử dụng đất, quyền sở hữu nhà ở và tài sản khác gắn liền với đất số **{{certSerial}}** Vào sổ cấp giấy chứng nhận quyền sử dụng đất số: {{certBookNumber}} do {{certIssuer}} cấp ngày {{certIssueDate}} cho {{certOwnerName}}.
*Thông tin thửa đất cụ thể như sau:*
a. Thửa đất số: **{{parcelNumber}}**     Tờ bản đồ số: **{{mapSheetNumber}}**
b. Địa chỉ: {{parcelAddress}}
c. Diện tích: {{totalArea}}m² (Bằng chữ: {{areaWords}})
đ. Mục đích sử dụng: {{transferLandDetail}}
e. Thời hạn sử dụng: {{landDuration}}
g. Nguồn gốc sử dụng: {{landOrigin}}
***\* Những thành viên Hộ {{certOwnerName}} tại thời điểm cấp giấy chứng nhận quyền sử dụng đất ngày {{certIssueDate}} có {{householdMembersText}}.***

**III. __Quan hệ thừa kế và nội dung thừa kế__:**
Trước khi chết, {{aGenderLower}} **{{aFullName}}** {{inheritanceBasis}}.
***Những người thừa kế thuộc hàng thừa kế thứ nhất của {{aGenderLower}} {{aFullName}} gồm:***
**1. Cha và mẹ của người để lại di sản:**
Bố đẻ của {{aGenderLower}} **{{aFullName}}** là {{deceasedFatherInfo}}
Mẹ đẻ của {{aGenderLower}} **{{aFullName}}** là {{deceasedMotherInfo}}
**2. Con người để lại di sản**
Sinh thời, {{aGenderLower}} **{{aFullName}}** và {{deceasedSpouseInfo}} là vợ chồng và có với nhau {{childrenSummary}}.
Ngoài những người có tên nêu trên, {{aGenderLower}} **{{aFullName}}** không có bất kì bố nuôi, mẹ nuôi, vợ, con đẻ, con riêng, con nuôi hay người phải nuôi dưỡng nào khác.
Như vậy, theo quy định của pháp luật, những người được hưởng di sản thừa kế của {{aGenderLower}} **{{aFullName}}** bao gồm:
{{heirsTableBlock}}
{{coHeirsRelationBlock}}
Không người nào trong số những người hưởng thừa kế nêu trên không được quyền hưởng di sản của {{aGenderLower}} **{{aFullName}}** để lại theo quy định của pháp luật về thừa kế. Đến thời điểm chúng tôi lập và ký kết văn bản này không có ai từ chối nhận di sản thừa kế.
**Chúng tôi xin cam đoan rằng:**
Theo quy định của pháp luật, chỉ có chúng tôi – những người có tên nêu trên là những người thuộc hàng thừa kế được quyền hưởng di sản thừa kế của {{aGenderLower}} **{{aFullName}}** để lại.
Chúng tôi xin cam đoan những điều chúng tôi khai trên đây là hoàn toàn đúng sự thật. Ngoài chúng tôi, những người có tên nêu trên, {{aGenderLower}} **{{aFullName}}** không còn người thừa kế nào khác, nếu có người nào chứng minh được họ là người thừa kế hợp pháp của {{aGenderLower}} **{{aFullName}}** thì chúng tôi hoàn toàn liên đới và chịu trách nhiệm trước pháp luật.

**IV. Thoả thuận về việc phân chia di sản thừa kế**
{{inheritanceDivisionBlock}}
- Kể từ ngày ký văn bản thỏa thuận này, {{mainHeirLabel}} được toàn quyền làm các thủ tục để đăng ký quyền sử dụng đất của mình đối với toàn bộ diện tích đất tại thửa đất đã nêu trên.
- Khi kiểm tra hiện trạng để cấp giấy chứng nhận quyền sử dụng đất cho {{mainHeirLabel}}, nếu diện tích của thửa đất nêu trên có biến động tăng hoặc giảm thì tính theo diện tích thực tế.
- {{mainHeirLabelCap}} có trách nhiệm làm thủ tục đăng ký biến động về số thửa, tờ bản đồ, diện tích và các biến động khác của thửa đất nhận thừa kế nêu trên khi thực hiện đăng ký quyền sử dụng đất tại cơ quan có thẩm quyền theo quy định của pháp luật; thực hiện nghĩa vụ tài chính với Nhà nước (nếu có).
- Đảm bảo thực hiện các nghĩa vụ đã nêu trong văn bản.

**V. Cam kết của những người tham gia phân chia di sản và tặng cho:**
Chúng tôi, những người tham gia thỏa thuận phân chia di sản thừa kế của {{aGenderLower}} **{{aFullName}}** tại văn bản này xin cam đoan:
- Những thông tin về nhân thân, về di sản và các giấy tờ liên quan đến di sản thừa kế do chúng tôi cung cấp trong Văn bản thỏa thuận phân chia di sản này là đúng sự thật.
- Không bỏ sót, không giấu giếm người thừa kế theo quy định của pháp luật; Ngoài chúng tôi ra, {{aGenderLower}} **{{aFullName}}** không còn người thừa kế nào khác. Nếu còn có ai chứng minh được họ là người thừa kế hợp pháp của {{aGenderLower}} **{{aFullName}}** hoặc chúng tôi còn khai bỏ sót, giấu giếm người thừa kế hợp pháp theo quy định của pháp luật của {{aGenderLower}} **{{aFullName}}**, thì chúng tôi hoàn toàn liên đới và chịu hoàn toàn trách nhiệm trước pháp luật, kể cả việc bồi thường bằng tài sản riêng của chúng tôi nếu có thiệt hại xảy ra.
- Không ai trong chúng tôi có bất cứ hành vi nào dẫn đến việc bị truất quyền thừa kế theo quy định của Pháp luật.
- Di sản nêu trên không bị tranh chấp, không bị kê biên hoặc thu hồi theo quyết định của cơ quan nhà nước có thẩm quyền mà chủ sở hữu sử dụng chưa chấp hành và không được dùng để đảm bảo một nghĩa vụ nào khác.
- Văn bản thỏa thuận phân chia di sản thừa kế này do chúng tôi tự nguyện lập và việc phân chia, cho tặng di sản thừa kế nêu trên là hoàn toàn tự nguyện, không có sự lừa dối, ép buộc, không nhằm trốn tránh việc thực hiện nghĩa vụ tài sản nào của bất cứ ai trong số chúng tôi.
- Chúng tôi đã tự đọc lại toàn bộ văn bản, đã hiểu rõ nội dung và trách nhiệm, hậu quả pháp lý của mình khi lập văn bản này và đã cùng tự nguyện ký tên và điểm chỉ dưới đây để làm bằng chứng.`,
  },
  buildBienDongTemplate('thua-ke'),
  {
    id: 'tk-03-lptb',
    procedureId: 'thua-ke',
    shortLabel: 'Mẫu 03: Tờ khai Lệ phí trước bạ',
    title: 'TỜ KHAI LỆ PHÍ TRƯỚC BẠ',
    subtitle: '(Áp dụng đối với nhà, đất)',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 01/LPTB',
    formSubtitle: TAX_CIRCULAR_89_NOTE,
    hideDateLine: true,
    signerDateLine: '{{signPlace}}, {{taxDocDatePhrase}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: TAX_AGENT_LEFT_NOTE,
    leftSignerName: '',
    rightSignerTitle:
      'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ hoặc TỔ CHỨC, CÁ NHÂN ĐƯỢC ỦY QUYỀN KHAI THAY',
    rightSignerHint: '(Ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Ký điện tử/ Xác nhận điện tử)',
    rightSignerName: '{{mainHeirFullName}}',
    body: `[center] **[01]** Kỳ tính thuế: Theo từng lần phát sinh {{taxDocDatePhrase}}
[center] **[02]** Lần đầu: ☐        **[03]** Bổ sung lần thứ: ............
[center] ☐  Tổ chức, cá nhân được ủy quyền khai thay cho người nộp thuế

[left] **[04] Người nộp thuế:** **{{mainHeirUpperName}}**
[left] **[05]** Ngày, tháng, năm sinh (Đối với người nộp thuế là cá nhân, đại diện hộ gia đình): {{mainHeirBirthYear}}
[left] **[06]** Mã số thuế: {{mainHeirIdNumber}}
[left] **[07]** Số định danh cá nhân/Số hộ chiếu: ................................................................
[left] **[08]** Địa chỉ: {{mainHeirAddress}}
[left] **[09]** Xã/phường/đặc khu: {{mainHeirXa}}    **[10]** Tỉnh/Thành phố: {{mainHeirTinh}}
[left] **[11]** Điện thoại: {{mainHeirPhone}}      **[12]** Fax: ............   **[13]** Email: ..................
[left] **[14] Tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế; hoặc Tổ chức, cá nhân được ủy quyền khai thay (nếu có):** ................................................
[left] **[15]** Mã số thuế: ........................................................................................
[left] **[16]** Hợp đồng dịch vụ làm thủ tục về thuế: Số: .................... ngày ..................
[left] **ĐẶC ĐIỂM NHÀ ĐẤT:**
[left] 1. Đất: ............................................................................................................
[left] 1.1. Thửa đất số (Số hiệu thửa đất): {{parcelNumber}} ; Tờ bản đồ số: {{mapSheetNumber}}
[left] 1.2. Địa chỉ thửa đất: {{parcelAddress}}
[left] 1.2.1. Số nhà: ........ Tòa nhà: ................ Ngõ/Hẻm: ..................................
[left] Đường/Phố: .............................. Thôn/xóm/ấp: {{thon}}
[left] 1.2.2. Xã/phường/đặc khu: {{xa_ten}}
[left] 1.2.3. Tỉnh/thành phố: {{tinh_ten}}
[left] 1.3. Vị trí thửa đất (mặt tiền đường phố hay ngõ, hẻm): ....................................
[left] 1.4. Mục đích sử dụng đất: {{pnnLandCode}}
[left] 1.5. Diện tích (m²): {{totalArea}}m².
[left] 1.6. Nguồn gốc nhà đất: (đất được Nhà nước giao, cho thuê; đất nhận chuyển nhượng; nhận thừa kế, hoặc nhận tặng cho): Đất nhận thừa kế
[left] a) Tên tổ chức, cá nhân chuyển giao QSDĐ:
[left] - Tên tổ chức/cá nhân chuyển giao QSDĐ: ................
[left] - Mã số thuế: ................
[left] - Số định danh cá nhân/ Số hộ chiếu: ................
[left] - Địa chỉ người giao QSDĐ: ................
[left] b) Thời điểm làm giấy tờ chuyển giao QSDĐ {{docDatePhrase}}
[left] 1.7. Giá trị đất thực tế chuyển giao (nếu có): ................................................
[left] 2. Nhà:
[left] 2.1. Thông tin về nhà ở, nhà làm việc, nhà sử dụng cho mục đích khác:
[left] Cấp nhà: ...................... Loại nhà: ...................... Hạng nhà: ......................
[left] Trường hợp là nhà ở chung cư:
[left] Chủ dự án: .................... Địa chỉ dự án, công trình: ....................................
[left] Kết cấu: ........................ Số tầng nổi: ............ Số tầng hầm: ............
[left] Diện tích sở hữu chung (m²): ........   Diện tích sở hữu riêng (m²): ........
[left] 2.2. Diện tích nhà (m²):
[left] Diện tích xây dựng (m²): ............................................................................
[left] Diện tích sàn xây dựng (m²): ......................................................................
[left] 2.3. Nguồn gốc nhà: ....................................................................................
[left] a) Tự xây dựng:
[left] - Năm hoàn công (hoặc năm bắt đầu sử dụng nhà): ......................................
[left] b) Mua, thừa kế, tặng cho:
[left] - Thời điểm làm giấy tờ chuyển giao nhà: Ngày ........ tháng ........ năm ........
[left] 2.4. Giá trị nhà (đồng): ..................................................................................
[left] 3. Giá trị nhà, đất thực tế nhận chuyển nhượng ☐, nhận thừa kế ☑, nhận tặng cho ☐ (đồng): ............................................................................................
[left] 4. Tài sản thuộc diện được miễn lệ phí trước bạ (lý do): ....................................
[left] 5. Thông tin đồng chủ sở hữu nhà, đất (nếu có):
[[LPTB_CO_OWNERS_TABLE]]
[left] 6. Giấy tờ có liên quan, gồm:
[left] - Văn bản phân chia di sản thừa kế và tặng cho QSDĐ
[left] - ............................................................................................................
[left] Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về số liệu đã khai./.`,
  },
  {
    id: 'tk-04-tncn',
    procedureId: 'thua-ke',
    shortLabel: 'Mẫu 04: Tờ khai Thuế TNCN',
    title: 'TỜ KHAI THUẾ THU NHẬP CÁ NHÂN',
    subtitle: '(Áp dụng đối với cá nhân có thu nhập từ chuyển nhượng bất động sản; thu nhập từ nhận thừa kế và nhận quà tặng là bất động sản)',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 03/BĐS-TNCN',
    formSubtitle: TAX_CIRCULAR_89_NOTE,
    hideDateLine: true,
    signerDateLine: '{{signPlace}}, {{taxDocDatePhrase}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: TAX_AGENT_LEFT_NOTE,
    leftSignerName: '',
    rightSignerTitle: 'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ',
    rightSignerHint: '(Chữ ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Xác nhận điện tử/Ký điện tử)',
    rightSignerName: '{{mainHeirFullName}}',
    body: `[center] **[01]** Kỳ tính thuế: Lần phát sinh: {{taxDocDatePhraseCap}}
[center] **[02]** Lần đầu: ☐        **[03.1]** Bổ sung lần thứ: ....
[center] **[03.2]** Số Thông báo lần trước liền kề: ....

[left] **I. THÔNG TIN NGƯỜI CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[[TNCN_PARTY_A_TABLE]]
[left] **[05]** Tổ chức, cá nhân khai, nộp thuế thay (nếu có): ....................................................
[left] **[06]** Mã số thuế (nếu có): ........................................................................................
[left] **[07]** Văn bản ủy quyền (nếu có): Số ................ ngày ..... tháng ..... năm ............
[left] **[08]** Tên tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế (nếu có): ....................
[left] **[09]** Mã số thuế: ..................................................................................................
[left] **[10]** Hợp đồng dịch vụ làm thủ tục về thuế: Số ........................ ngày ......................

[left] **II. THÔNG TIN NGƯỜI NHẬN CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[[TNCN_PARTY_B_TABLE]]

[left] **III. LOẠI BẤT ĐỘNG SẢN CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[left] **[12]** Quyền sử dụng đất và tài sản gắn liền trên đất      ☑
[left] **[13]** Quyền sở hữu hoặc sử dụng nhà ở      ☐
[left] **[14]** Quyền thuê đất, thuê mặt nước      ☐
[left] **[15]** Bất động sản khác      ☐

[left] **IV. ĐẶC ĐIỂM BẤT ĐỘNG SẢN CHUYỂN NHƯỢNG, NHẬN THỪA KẾ, QUÀ TẶNG**
[left] **[16]** Giấy tờ về quyền sử dụng đất:
[left] **[16.1]** Loại giấy tờ: Giấy chứng nhận quyền sử dụng đất
[left] **[16.2]** Số: {{certSerial}}
[left] **[16.3]** Nơi cấp: {{certIssuer}}
[left] **[16.4]** Ngày cấp: {{certIssueDate}}
[left] **[17]** Hợp đồng mua bán nhà ở, công trình xây dựng hình thành trong tương lai ký với chủ dự án cấp 1, cấp 2 hoặc Sàn giao dịch của chủ dự án:
[left] **[17.1]** Số: ..................   **[17.2]** Ngày: ..................
[left] **[17.3]** Tỷ lệ góp vốn: ..................
[left] **[18]** Hợp đồng chuyển nhượng trao đổi bất động sản:
[left] **[18.1]** Số: ........   **[18.2]** Nơi lập: ................   **[18.3]** Ngày lập: ................
[left] **[18.4]** Cơ quan chứng thực: ................   **[18.5]** Ngày chứng thực: ................
[left] **[19]** Văn bản phân chia di sản thừa kế, quà tặng là bất động sản:
[left] **[19.1]** Nơi lập hồ sơ nhận thừa kế, quà tặng: {{docPlace}}
[left] **[19.2]** Ngày lập: {{docDate}}
[left] **[19.3]** Cơ quan chứng thực: {{docPlace}}
[left] **[19.4]** Ngày chứng thực: {{docDate}}
[left] **[20]** Thông tin về đất: {{parcelAddress}}
[left] **[20.1]** Thửa đất số: {{parcelNumber}} ;   **[20.2]** Tờ bản đồ số: {{mapSheetNumber}}
[left] **[20.3]** Địa chỉ: {{parcelAddress}}
[left] **[20.4]** Xã/Phường/Đặc khu: {{xa_ten}}
[left] **[20.5]** Tỉnh/thành phố: {{tinh_ten}}
[left] **[20.6]** Loại đất, vị trí thửa đất (1, 2, 3, 4...)
| STT | Đường | Đoạn đường | Vị trí | Loại đất | Hệ số (nếu có) | Diện tích (m²) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| ... | | | | | | |
[left] **[20.7]** Nguồn gốc đất: (Đất được nhà nước giao, cho thuê; Đất nhận chuyển nhượng; nhận thừa kế, hoặc nhận tặng cho...): nhận thừa kế
[left] **[20.8]** Thời hạn sử dụng đất:
[left] - Ổn định lâu dài ☐
[left] - Có thời hạn: ...năm. Từ ngày .../..../... đến ngày: .../..../....
[left] **[20.9]** Giá trị đất thực tế chuyển giao (nếu có): ........................ đồng
[left] **[21]** Thông tin về nhà ở, công trình xây dựng
[left] **[21.1]** Nhà ở riêng lẻ:
[left] **[21.2]** Loại 1: ....... Cấp nhà ở: ..... Diện tích sàn xây dựng: ................. m2
[left] **[21.3]** Loại 2: ....... Cấp nhà ở: ..... Diện tích sàn xây dựng: ................. m2
[left] **[21.4]** Năm hoàn thành xây dựng: ..........................................................
[left] **[21.5]** Nhà ở chung cư:
[left] **[21.6]** Chủ dự án: ............... **[21.7]** Địa chỉ dự án, công trình: ...............
[left] **[21.8]** Diện tích xây dựng: ......... **[21.9]** Diện tích sàn xây dựng: ......... m2
[left] **[21.10]** Diện tích sở hữu chung: .... m2 **[21.11]** Diện tích sở hữu riêng: .... m2
[left] **[21.12]** Kết cấu: ....... **[21.13]** Số tầng nổi: ....... **[21.14]** Số tầng hầm: .......
[left] **[21.15]** Năm hoàn thành xây dựng: ..........................................................
[left] **[21.16]** Nguồn gốc nhà: Tự xây dựng ☐    Chuyển nhượng ☐
[left] **[21.17]** Năm hoàn thành (hoặc năm bắt đầu sử dụng nhà): ........................
[left] **[21.18]** Thời điểm làm giấy tờ chuyển giao nhà: ....................
[left] **[21.19]** Giá trị nhà thực tế chuyển giao (nếu có): ........................ đồng
[left] **[21.20]** Công trình xây dựng (trừ nhà ở)
[left] **[21.21]** Chủ dự án: ............... **[21.22]** Địa chỉ dự án, công trình: ...............
[left] **[21.23]** Loại công trình: ......... Hạng mục công trình: ..... Cấp công trình: .........
[left] **[21.24]** Diện tích xây dựng: ....... **[21.25]** Diện tích sàn xây dựng: ............ m2;
[left] **[21.26]** Hệ số (nếu có): ..................................................................
[left] **[21.27]** Đơn giá: ...........................................................................
[left] **[21.28]** Giá trị công trình thực tế chuyển giao (nếu có): ........................ đồng
[left] **[22]** Tài sản gắn liền với đất
[left] **[22.1]** Loại tài sản gắn liền với đất: ......................................................
[left] **[22.2]** Giá trị tài sản gắn liền với đất thực tế chuyển giao (nếu có): ............... đồng

[left] **V. THU NHẬP TỪ CHUYỂN NHƯỢNG BẤT ĐỘNG SẢN; TỪ NHẬN THỪA KẾ, QUÀ TẶNG LÀ BẤT ĐỘNG SẢN**
[left] **[23]** Loại thu nhập
[left] **[23.1]** Thu nhập từ chuyển nhượng bất động sản      ☐
[left] **[23.2]** Thu nhập từ nhận thừa kế, quà tặng      ☑
[left] **[24]** Giá trị chuyển nhượng bất động sản và tài sản khác gắn liền với đất: ....... đồng
[left] **[25]** Giá trị bất động sản nhận thừa kế, quà tặng: ........................ đồng
[left] **[26]** Miễn thuế thu nhập từ chuyển nhượng bất động sản, thu nhập từ nhận thừa kế, quà tặng là bất động sản *(chỉ khai trong trường hợp chủ sở hữu, đồng sở hữu được miễn thuế theo quy định)*:
| STT | Họ và tên | Mã số thuế/Số định danh cá nhân | Lý do cá nhân được miễn thuế đối với nhà ở, quyền sử dụng đất ở và tài sản gắn liền với đất ở duy nhất | Lý do miễn khác |
| --- | --- | --- | --- | --- |
| **[26.1]** | **[26.2]** | **[26.3]** | **[26.4]** | **[26.5]** |
| 1 | | | ☐ | **NHẬN THỪA KẾ** |
| 2 | | | ☐ | |
| .... | | | ☐ | |

[left] **VI. HỒ SƠ KÈM THEO GỒM:**
[left] - Văn bản phân chia di sản thừa kế và tặng cho QSDĐ.;
[left] - ........................................................................................;
[left] Tôi cam đoan những nội dung kê khai là đúng và chịu trách nhiệm trước pháp luật về những nội dung đã khai./.`,
  },
  {
    id: 'tk-06-pnn',
    procedureId: 'thua-ke',
    shortLabel: 'Mẫu 06: Tờ khai Thuế PNN',
    title: 'TỜ KHAI THUẾ SỬ DỤNG ĐẤT PHI NÔNG NGHIỆP',
    subtitle: '(Áp dụng đối với hộ gia đình, cá nhân)',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 01/TK-SDDPNN',
    formSubtitle: TAX_CIRCULAR_89_NOTE,
    hideDateLine: true,
    signerDateLine: '{{signPlace}}, {{taxDocDatePhrase}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: TAX_AGENT_LEFT_NOTE,
    leftSignerName: '',
    rightSignerTitle: 'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ',
    rightSignerHint: '(Ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Ký điện tử/Xác nhận điện tử)',
    rightSignerName: '{{mainHeirFullName}}',
    body: `[center] **[01]** Kỳ tính thuế: Năm {{taxYear}}
[center] **[02]** Lần đầu: ☐        **[03]** Bổ sung lần thứ: .....
[left] **1. Người nộp thuế:**
[left] **[04]** Họ và tên: {{mainHeirUpperName}}
[left] **[05]** Ngày, tháng, năm sinh: {{mainHeirBirthYear}}
[left] **[06]** Mã số thuế: {{mainHeirIdNumber}}
[left] **[07]** Số định danh cá nhân/Số hộ chiếu: {{mainHeirIdNumber}}
[left] **[08]** Địa chỉ cư trú: {{mainHeirAddress}}
[left] **[08.1]** Số nhà: ........................   **[08.2]** Đường/phố: ........................
[left] **[08.3]** Tổ/thôn: {{mainHeirThon}}   **[08.4]** Xã/Phường/Đặc khu: {{mainHeirXa}}
[left] **[08.5]** Tỉnh/Thành phố: {{mainHeirTinh}}
[left] **[09]** Địa chỉ nhận thông báo thuế: {{mainHeirAddress}}
[left] **[10]** Điện thoại: {{mainHeirPhone}}
[left] **2. Tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế (nếu có):**
[left] **[11]** Tên tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế: ........................
[left] **[12]** Mã số thuế: ........................................................................................
[left] **[13]** Hợp đồng dịch vụ làm thủ tục về thuế: Số: .................. Ngày: ..................
[left] **3. Thửa đất chịu thuế:**
[left] **[14]** Thông tin người sử dụng đất:
[[PNN_TAXPAYERS_TABLE]]
[left] **[15]** Nguồn gốc thửa đất (đất được nhà nước giao, cho thuê; đất nhận chuyển nhượng, nhận thừa kế, nhận tặng cho, nhận góp vốn): nhận thừa kế
[left] Trường hợp thửa đất có nguồn gốc nhận chuyển nhượng, nhận thừa kế, nhận tặng cho, nhận góp vốn:
[left] **[15.1]** Tên tổ chức, cá nhân chuyển giao quyền sử dụng đất: ................................
[left] **[15.2]** Mã số thuế: ........................................................................................
[left] **[15.3]** Số định danh cá nhân/Số hộ chiếu: ........................................................
[left] **[15.4]** Mã phi nông nghiệp (nếu có): ..................................................................
[left] **[16]** Địa chỉ thửa đất:
[left] **[16.1]** Số nhà: ........................   **[16.2]** Đường/phố: ........................
[left] **[16.3]** Tổ/thôn: {{thon}}   **[16.4]** Xã/Phường/Đặc khu: {{xa_ten}}
[left] **[16.5]** Tỉnh/Thành phố: {{tinh_ten}}
[left] **[17]** Là thửa đất duy nhất: ☐
[left] **[18]** Đăng ký kê khai tổng hợp tại (Xã/phường/đặc khu): ................................
[left] **[19]** Đã có giấy chứng nhận: ☑
[left] **[19.1]** Số giấy chứng nhận: **{{certSerial}}**   **[19.2]** Ngày cấp: {{certIssueDate}}
[left] **[19.3]** Thửa đất số: {{parcelNumber}}   **[19.4]** Tờ bản đồ số: {{mapSheetNumber}}
[left] **[19.5]** Diện tích: {{totalArea}}m2   **[19.6]** Loại đất/ Mục đích sử dụng: {{pnnLandCode}}
[left] **[20]** Tổng diện tích thực tế sử dụng cho mục đích phi nông nghiệp:
[left] **[20.1]** Diện tích đất sử dụng đúng mục đích: ........................
[left] **[20.2]** Diện tích đất sử dụng không đúng mục đích: ........................
[left] **[20.3]** Diện tích đất chưa sử dụng theo đúng quy định: ........................
[left] **[20.4]** Hạn mức (nếu có): ........................
[left] **[20.5]** Diện tích đất lấn, chiếm: ........................
[left] **[21]** Chưa có giấy chứng nhận: ☐
[left] **[21.1]** Diện tích: ............   **[21.2]** Loại đất/ Mục đích đang sử dụng: ............
[left] **[22]** Thời điểm bắt đầu sử dụng đất: ........................
[left] **[23]** Thời điểm thay đổi thông tin của thửa đất: ........................
[left] **4. Đối với đất ở nhà nhiều tầng nhiều hộ ở, nhà chung cư [24]** *(tính trên diện tích sàn thực tế sử dụng)*:
[left] **[24.1]** Loại nhà: ............ **[24.2]** Diện tích: ........ **[24.3]** Hệ số phân bổ: ....
[left] **5. Miễn, giảm thuế [25]**
[left] **[25.1]** *Trường hợp miễn, giảm (ghi rõ trường hợp thuộc diện được miễn, giảm thuế như: thương binh, gia đình thương binh liệt sỹ, đối tượng chính sách, ...):* ........................................................................................
[left] **[25.2]** Kỳ tính thuế/Khoảng thời gian đề nghị miễn, giảm: ................................
[left] <Trường hợp người nộp thuế đề nghị miễn thuế, giảm thuế, người nộp thuế nộp bản sao các giấy tờ chứng minh thuộc đối tượng được miễn thuế, giảm thuế. Cơ quan thuế căn cứ nội dung kê khai tại mục này để quyết định miễn thuế, giảm thuế theo quy định pháp luật, người nộp thuế không phải làm hồ sơ đề nghị miễn thuế, giảm thuế.>
[left] Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về số liệu đã khai./.`,
  },
  {
    id: 'tk-07-mien-giam',
    procedureId: 'thua-ke',
    shortLabel: 'Mẫu 07: Đề nghị miễn (giảm) thuế',
    title: 'VĂN BẢN ĐỀ NGHỊ MIỄN (GIẢM) THUẾ\nTHU NHẬP CÁ NHÂN VÀ LỆ PHÍ TRƯỚC BẠ',
    subtitle: '',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 01/MGTH',
    formSubtitle: '(Ban hành kèm theo Thông tư số 89/2026/TT-BTC ngày 30 tháng 6 năm 2026 của Bộ trưởng Bộ Tài chính)',
    hideDateLine: true,
    topDateLine: '{{signPlace}}, {{taxDocDatePhrase}}.',
    recipientLine: '{{taxAgency}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: 'Họ và tên:...........................\nChứng chỉ nghiệp vụ chuyên môn về thuế số:......',
    leftSignerName: '',
    rightSignerTitle:
      'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ hoặc CHỦ DỰ ÁN/ NHÀ THẦU CHÍNH/ CƠ QUAN CHỦ QUẢN/ CHỦ KHOẢN VIỆN TRỢ/ CƠ QUAN ĐẠI DIỆN',
    rightSignerHint: '(Ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Ký điện tử/ Xác nhận điện tử)',
    rightSignerName: '{{mainHeirFullName}}',
    body: `[left] **[01]** Tên người nộp thuế/Đại diện hợp pháp của người nộp thuế: **{{mainHeirUpperName}}**
[left] **[02]** Mã số thuế: **{{mainHeirIdNumber}}**
[left] **[03]** Số định danh cá nhân (nếu có): ................................................................
[left] **[03]** Địa chỉ: {{mainHeirAddress}}
[left] **[03a]** Xã/phường/đặc khu: **{{mainHeirXa}}**     **[03b]** Tỉnh/thành phố: **{{mainHeirTinh}}**
[left] **[04]** Điện thoại: {{mainHeirPhone}}   **[05]** Fax: ..................   **[06]** E-mail: ........................
[left] **[07]** Tên tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế (nếu có): ........................
[left] **[08]** Mã số thuế: ........................................................................................
[left] **[09]** Hợp đồng dịch vụ làm thủ tục về thuế: Số: .............. ngày ................
[left] Đề nghị được miễn (giảm) Thuế thu nhập cá nhân và Lệ phí trước bạ với lý do **Nhận thừa kế** cụ thể như sau:
{{coHeirsRelationBlockTax}}
[left] **1. Lý do đề nghị miễn (giảm):**
[left] - Miễn giảm theo Khoản 4, Điều 4 Nghị định 65/2013/NĐ-CP về Thuế thu nhập cá nhân;
[left] - Miễn giảm theo Khoản 10, Điều 10 Nghị định 10/2022/NĐ-CP quy định về Lệ phí trước bạ.
[left] **2. Xác định mức độ, giá trị thiệt hại về tài sản:**
[right] *Đơn vị tiền: Đồng Việt Nam*
| STT | Tên tài sản | Số Lượng | Giá trị thiệt hại | Ghi chú |
| --- | --- | --- | --- | --- |
| (1) | (2) | (3) | (4) | (5) |
| .... | ......... | | | |
| | Cộng | | | |
[left] **3. Xác định số tiền đề nghị miễn (giảm):**
[right] *Đơn vị tiền: Đồng Việt Nam*
| STT | Tên khoản thu thuộc NSNN được miễn (giảm) | Kỳ tính thuế/Khoảng thời gian đề nghị miễn (giảm) | Số tiền đề nghị miễn (giảm) | Số tiền phải nộp của khoản đề nghị miễn (giảm) |
| --- | --- | --- | --- | --- |
| (1) | (2) | (3) | (4) | (5) |
| 1 | Thuế thu nhập cá nhân | **{{taxYear}}** | | |
| 2 | Lệ phí trước bạ | **{{taxYear}}** | | |
| | Cộng | | | |
[left] **4. Tài liệu gửi kèm (nếu có):** *(ghi rõ tên tài liệu)*
[left] - Văn bản phân chia di sản thừa kế và tặng cho QSDĐ (bản chính);
[left] - Giấy chứng nhận QSDĐ (bản chính);
[left] - Tờ khai LPTB, TNCN, PNN (bản chính);
[left] - Giấy/ Đơn xác nhận mối quan hệ miễn giảm thuế (bản sao);
[left] Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu đã khai./.`,
  },
  {
    id: 'tk-05-uy-quyen',
    procedureId: 'thua-ke',
    shortLabel: 'Mẫu 05: Giấy ủy quyền nộp hồ sơ',
    title: 'GIẤY ỦY QUYỀN',
    subtitle: '(Về việc nộp hồ sơ thừa kế, kê khai thuế và nhận kết quả Giấy chứng nhận)',
    headerMode: 'national',
    hideDateLine: true,
    leftSignerTitle: 'BÊN ỦY QUYỀN',
    leftSignerHint: '(Ký, ghi rõ họ tên)',
    leftSignerName: '{{bSignerNames}}',
    rightSignerTitle: 'BÊN ĐƯỢC ỦY QUYỀN',
    rightSignerHint: '(Ký, ghi rõ họ tên)',
    rightSignerName: '{{cSignerName}}',
    body: `Hôm nay, {{docDatePhrase}}, tại {{docPlace}}, chúng tôi gồm có:

I. BÊN ỦY QUYỀN (NGƯỜI THỪA KẾ):
Họ và tên: {{bGender}} **{{bFullName}}**
Ngày, tháng, năm sinh: {{bBirthDate}}
Số {{bIdType}}: {{bIdNumber}} cấp ngày {{bIssueDate}} tại {{bIssuePlace}}
Đăng ký thường trú tại: {{bAddress}}{{bSpouseBlock}}
Là người nhận di sản thừa kế đối với thửa đất diện tích **{{totalArea}}** m² ({{areaWords}}), tại thửa số **{{parcelNumber}}**, tờ bản đồ số **{{mapSheetNumber}}**, địa chỉ: {{parcelAddress}} (GCN số {{certSerial}}).

II. BÊN ĐƯỢC ỦY QUYỀN:
Họ và tên: {{cGender}} **{{cFullName}}**
Ngày, tháng, năm sinh: {{cBirthDate}}
Số {{cIdType}}: {{cIdNumber}} cấp ngày {{cIssueDate}} tại {{cIssuePlace}}
Đăng ký thường trú tại: {{cAddress}}

**Nội dung ủy quyền:** Bên được ủy quyền thay mặt tôi liên hệ với {{receivingAgency}}, Cơ quan Thuế và các cơ quan có thẩm quyền để nộp hồ sơ đăng ký thừa kế, kê khai nghĩa vụ tài chính và nhận kết quả Giấy chứng nhận quyền sử dụng đất. Thù lao ủy quyền: {{commissionFee}}.`,
    secondPage: buildUyQuyenSecondPage('thua-ke'),
  },

  // ===================== 3. TẶNG CHO =====================
  {
    id: 'tc-01-hop-dong',
    procedureId: 'tang-cho',
    shortLabel: 'Mẫu 01: Hợp đồng tặng cho',
    title: 'HỢP ĐỒNG TẶNG CHO QUYỀN SỬ DỤNG ĐẤT',
    subtitle: '',
    headerMode: 'national',
    hideDateLine: true,
    leftSignerTitle: 'BÊN TẶNG CHO (BÊN A)',
    leftSignerHint: '(Ký và ghi rõ họ tên)',
    rightSignerTitle: 'BÊN NHẬN TẶNG CHO (BÊN B)',
    rightSignerHint: '(Ký và ghi rõ họ tên)',
    body: `Hôm nay, {{docDatePhrase}}, tại {{docPlace}}, chúng tôi gồm có:
**Bên tặng cho:** *(Sau đây gọi tắt là **bên A**):*
{{contractPartyABlock}}
[center] *(Quan hệ với bên nhận tặng cho là {{relAtoB}})*
**Bên nhận tặng cho** *(Sau đây gọi là **bên B**):*
{{contractPartyBBlock}}
[center] *(Quan hệ với bên tặng cho là {{relBtoA}})*
Hai bên đồng ý thực hiện việc tặng cho quyền sử dụng đất theo các thoả thuận sau đây:

[center] **ĐIỀU 1**
[center] **QUYỀN SỬ DỤNG ĐẤT TẶNG CHO**
**1. Quyền sử dụng đất.**
Bên A là chủ sở hữu tài sản đối với thửa đất theo Giấy chứng nhận quyền sử dụng đất số phát hành {{certSerial}}, số vào sổ cấp GCN: {{certBookNumber}} do {{certIssuer}} cấp ngày {{certIssueDate}} đứng tên {{certOwnerName}}.
**Thông tin thửa đất cụ thể như sau:**
a, Thửa đất số: {{parcelNumber}}, tờ bản đồ số: {{mapSheetNumber}}
b, Diện tích: {{totalArea}}m²
c, Loại đất: {{transferLandDetail}}
d, Thời hạn sử dụng: {{transferDurationDetail}}
đ, Hình thức sử dụng: {{landUsageFormA}}.
e, Địa chỉ: {{parcelAddress}}{{contractChangesBlock}}
**2. Phần đất tặng cho:**
Bên A tặng cho bên B toàn bộ diện tích đất thuộc quyền sử dụng của Bên A. Bên B đồng ý nhận tặng cho toàn bộ diện tích đất của bên A nêu tại Điều 1 Khoản 1 của hợp đồng này là:
a, Thửa đất số: {{parcelNumber}}, tờ bản đồ số: {{mapSheetNumber}}
b, Diện tích: {{totalArea}}m²
c, Loại đất: {{transferLandDetail}}
d, Thời hạn sử dụng: {{transferDurationDetail}}
đ, Hình thức sử dụng: {{landUsageFormB}}.
e, Địa chỉ: {{parcelAddress}}

[center] **ĐIỀU 2**
[center] **VIỆC GIAO VÀ ĐĂNG KÝ QUYỀN SỬ DỤNG ĐẤT**
1. Bên A có nghĩa vụ giao thửa đất nêu tại Điều 1 của Hợp đồng này cùng với giấy tờ về quyền sử dụng đất cho bên B ngay sau khi hai bên ký kết xong Hợp đồng này.
2. Bên B có nghĩa vụ thực hiện đăng ký quyền sử dụng đất tại cơ quan có thẩm quyền theo quy định của pháp luật.

[center] **ĐIỀU 3**
[center] **TRÁCH NHIỆM CỦA CÁC BÊN**
- Thuế, phí, lệ phí liên quan đến việc tặng cho quyền sử dụng đất theo Hợp đồng này do {{taxPaymentParty}} chịu trách nhiệm nộp.
- Bên A có trách nhiệm phối hợp với bên B để thực hiện các thủ tục cho đến khi hoàn tất việc tặng cho, bên B được cấp giấy chứng nhận quyền sử dụng đất.

[center] **ĐIỀU 4**
[center] **PHƯƠNG THỨC GIẢI QUYẾT TRANH CHẤP HỢP ĐỒNG**
Trong quá trình thực hiện Hợp đồng này, nếu phát sinh tranh chấp, các bên cùng nhau thương lượng giải quyết trên nguyên tắc tôn trọng quyền lợi của nhau; Trong trường hợp không giải quyết được thì một trong hai bên có quyền khởi kiện để yêu cầu Toà án có thẩm quyền giải quyết theo quy định của pháp luật.

[center] **ĐIỀU 5**
[center] **CAM ĐOAN CỦA CÁC BÊN**
Bên A và bên B chịu trách nhiệm trước pháp luật về những lời cam đoan sau đây:
**1. Bên A cam đoan:**
1.1. Những thông tin về nhân thân, về thửa đất đã ghi trong Hợp đồng này là đúng sự thật;
1.2. Thửa đất thuộc trường hợp được tặng cho quyền sử dụng đất theo quy định của pháp luật.
1.3. Tại thời điểm giao kết Hợp đồng này:
a) Thửa đất không có tranh chấp.
b) Quyền sử dụng đất không bị kê biên để bảo đảm thi hành án.
1.4. Việc giao kết Hợp đồng này hoàn toàn tự nguyện, không bị lừa dối, không bị ép buộc.
1.5. Thực hiện đúng và đầy đủ các thoả thuận đã ghi trong Hợp đồng này.
**2. Bên B cam đoan:**
2.1. Những thông tin về nhân thân đã ghi trong Hợp đồng này là đúng sự thật;
2.2. Đã xem xét kỹ, biết rõ về thửa đất nêu tại Điều 1 của Hợp đồng này và các giấy tờ về quyền sử dụng đất.
2.3. Việc giao kết Hợp đồng này hoàn toàn tự nguyện, không bị lừa dối, không bị ép buộc.
2.4. Thực hiện đúng và đầy đủ các thoả thuận đã ghi trong Hợp đồng này.

[center] **ĐIỀU 6**
[center] **ĐIỀU KHOẢN CUỐI CÙNG**
Bản Hợp đồng này có hiệu lực ngay sau khi hai bên ký kết và được chứng thực. Mọi sửa đổi, bổ sung các điều khoản của Hợp đồng này chỉ có giá trị khi hai bên đã thương thảo đi đến thống nhất và được lập thành văn bản, được {{docPlace}} chứng thực.
Hai bên đã tự đọc lại bản Hợp đồng này, đã hiểu rõ quyền, nghĩa vụ, lợi ích hợp pháp của mình và hậu quả pháp lý của việc giao kết Hợp đồng này; đồng ý tất cả các điều khoản ghi trong hợp đồng, ký tên và điểm chỉ vào Hợp đồng này trước sự có mặt của cán bộ {{docPlace}}./.`,
  },
  buildBienDongTemplate('tang-cho'),
  buildLptbTemplate('tang-cho'),
  buildTncnTemplate('tang-cho'),
  buildPnnTemplate('tang-cho'),
  {
    id: 'tc-05-uy-quyen',
    procedureId: 'tang-cho',
    shortLabel: 'Mẫu 05: Giấy ủy quyền nộp hồ sơ',
    title: 'GIẤY ỦY QUYỀN',
    subtitle: '(Về việc nộp hồ sơ tặng cho, kê khai thuế và nhận kết quả Giấy chứng nhận)',
    headerMode: 'national',
    hideDateLine: true,
    leftSignerTitle: 'BÊN ỦY QUYỀN',
    leftSignerHint: '(Ký, ghi rõ họ tên)',
    leftSignerName: '{{aSignerNames}}',
    rightSignerTitle: 'BÊN ĐƯỢC ỦY QUYỀN',
    rightSignerHint: '(Ký, ghi rõ họ tên)',
    rightSignerName: '{{cSignerName}}',
    body: SHARED_UY_QUYEN_BODY,
    secondPage: buildUyQuyenSecondPage('tang-cho'),
  },
  {
    id: 'tc-07-mien-giam',
    procedureId: 'tang-cho',
    shortLabel: 'Mẫu 07: Đề nghị miễn (giảm) thuế',
    title: 'VĂN BẢN ĐỀ NGHỊ MIỄN (GIẢM)',
    subtitle: '',
    headerMode: 'tax-form',
    formCode: 'Mẫu số: 01/MGTH',
    formSubtitle: TAX_CIRCULAR_89_NOTE,
    hideDateLine: true,
    topDateLine: '{{signPlace}}, {{docDatePhrase}}',
    recipientLine: 'Đội thuế cơ sở số 11 - {{tinh}}',
    plainSignerNames: true,
    leftSignerTitle: TAX_AGENT_LEFT_TITLE,
    leftSignerHint: '',
    leftSignerNote: TAX_AGENT_LEFT_NOTE,
    leftSignerName: '',
    rightSignerTitle:
      'NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ hoặc CHỦ DỰ ÁN/NHÀ THẦU CHÍNH/CƠ QUAN CHỦ QUẢN/CHỦ KHOẢN VIỆN TRỢ/CƠ QUAN ĐẠI DIỆN',
    rightSignerHint: '(Ký, ghi rõ họ tên; chức vụ và đóng dấu (nếu có)/Ký điện tử/Xác nhận điện tử)',
    rightSignerName: '{{bFullName}}',
    body: `[left] **[01]** Tên người nộp thuế/Đại diện hợp pháp của người nộp thuế: {{bFullName}}
[left] **[02]** Mã số thuế: {{bIdNumber}}
[left] **[02a]** Số định danh cá nhân (nếu có): {{bIdType}} số: {{bIdNumber}} do {{bIssuePlace}} cấp ngày {{bIssueDate}}
[left] **[03]** Địa chỉ: {{b_thon}}
[left] **[03a]** Xã/phường/đặc khu: {{b_xa}},   **[03c]** Tỉnh/thành phố: {{b_tinh}}
[left] **[04]** Điện thoại: {{bPhone}}   **[05]** Fax: ..................   **[06]** E-mail: ........................
[left] **[07]** Tên tổ chức, cá nhân cung cấp dịch vụ làm thủ tục về thuế (nếu có): ........................
[left] **[08]** Mã số thuế: ........................................................................................
[left] **[09]** Hợp đồng dịch vụ làm thủ tục về thuế: Số: .............. ngày ................
[left] Đề nghị được miễn thuế TNCN và Lệ phí trước bạ với lý do và số miễn cụ thể như sau:
[left] **1. Lý do:**
[left] - Miễn tiền thuế thu nhập cá nhân từ chuyển nhượng (hoặc thừa kế, quà tặng) là bất động sản. Theo khoản 1; khoản 4 Luật thuế thu nhập cá nhân số 04/2007/QH12 của Quốc hội.
[left] - Miễn lệ phí trước bạ nhà, đất từ thừa kế hoặc quà tặng theo khoản 10 Điều 10 Nghị định 10/2022/NĐ-CP của Chính phủ.
[left] **2. Xác định mức độ, giá trị thiệt hại về tài sản:**
[right] *Đơn vị tiền: Đồng Việt Nam*
| STT | Tên tài sản | Số lượng | Giá trị thiệt hại | Ghi chú |
| --- | --- | --- | --- | --- |
| (1) | (2) | (3) | (4) | (5) |
| 1 | | | | |
| .... | | | | |
| | **Tổng cộng** | | | |
[left] **3. Xác định số tiền đề nghị miễn (giảm):**
[right] *Đơn vị tiền: Đồng Việt Nam*
| STT | Tên khoản thu thuộc NSNN đề nghị miễn (giảm) | Kỳ tính thuế/Khoảng thời gian đề nghị miễn (giảm) | Số tiền đề nghị miễn (giảm) | Số tiền phải nộp của khoản đề nghị miễn (giảm) |
| --- | --- | --- | --- | --- |
| (1) | (2) | (3) | (4) | (5) |
| 1 | Thuế thu nhập cá nhân | **{{nam_ky}}** | | |
| 2 | Lệ phí trước bạ | **{{nam_ky}}** | | |
| .... | ......... | | | |
| | **Cộng** | | | |
[left] **4. Tài liệu gửi kèm (nếu có):** *(ghi rõ tên tài liệu)*
[left] (1) Giấy chứng nhận QSDĐ
[left] (2) Hợp đồng tặng cho QSDĐ
[left] Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu đã khai./.`,
  },
  {
    id: 'cn-07-cam-ket',
    procedureId: 'chuyen-nhuong',
    shortLabel: 'Mẫu 07: Cam kết tài sản riêng',
    title: 'VĂN BẢN CAM KẾT VỀ TÀI SẢN RIÊNG',
    subtitle: '',
    headerMode: 'national',
    hideDateLine: true,
    centerSignerHeading: true,
    plainSignerNames: true,
    leftSignerTitle: '',
    leftSignerHint: '',
    rightSignerTitle: 'NGƯỜI LẬP VĂN BẢN CAM KẾT',
    rightSignerHint: '(Ký, ghi rõ họ tên và điểm chỉ ngón trỏ phải)',
    body: `Hôm nay, {{docDatePhrase}}, tại {{docPlace}}.
***Tôi tự nhận thấy bản thân có đủ năng lực pháp luật dân sự và năng lực hành vi dân sự xin cam kết chịu trách nhiệm trước pháp luật về những nội dung sau đây:***
**Họ và tên: {{vc_ten}}**, sinh ngày: {{vc_ns}}
{{vc_loai}} số: {{vc_cccd}}, do {{vc_noi}} cấp ngày: {{vc_nc}}
Nơi thường trú: {{vc_dc}}
{{vcPartnerLabel}} tôi là: {{b_ong}} {{b_ten}}, Sinh ngày: {{b_ns}}
{{bIdType}} số {{b_cccd}}, do {{b_noi}} cấp ngày: {{b_nc}}
Nơi thường trú: {{b_dc}}
Đã ký kết hợp đồng chuyển nhượng quyền sử dụng đất căn cứ theo Giấy chứng nhận QSDĐ số phát hành: {{certSerial}}, số vào sổ cấp GCN: {{certBookNumber}} do {{certIssuer}} cấp ngày {{certIssueDate}} đứng tên {{certOwnerName}}
***Thông tin cụ thể về thửa đất nhận chuyển nhượng như sau:***
a, Thửa đất số: {{parcelNumber}}; Tờ bản đồ số: {{mapSheetDisplay}}
b, Diện tích: {{totalArea}} m² (bằng chữ: {{areaWords}})
c, Loại đất: {{transferLandDetail}}
d; Thời hạn sử dụng: {{transferDurationDetail}}
đ, Hình thức sử dụng: Sử dụng riêng
e, Địa chỉ thửa đất: {{parcelAddress}}
***Tôi xin cam kết những nội dung sau:***
1. Quyền sử dụng đất trên đây là tài sản riêng của {{vcPartnerLower}} tôi là {{b_ong}} {{b_ten}} do {{vcPartnerLower}} tôi mua bằng tiền riêng, tôi không có bất cứ sự đóng góp nào đối với quyền sử dụng của thửa đất nêu trên vì vậy tôi không có bất cứ quyền và nghĩa vụ nào đối với quyền sử dụng đất này.
2. {{vcPartnerLabel}} tôi {{b_ong}} {{b_ten}}, là chủ sử dụng và có toàn quyền một mình đứng tên chủ sử dụng đất và được thực hiện các quyền của chủ sử dụng đối với quyền sử dụng đất nêu trên theo quy định của pháp luật. Tôi cam kết không có bất kỳ tranh chấp, khiếu nại nào.
3. Việc cam kết nêu trên không nhằm trốn tránh bất kỳ nghĩa vụ tài sản nào. Cam kết này sẽ bị vô hiệu hóa nếu có cơ sở xác định việc lập cam kết nhằm trốn tránh nghĩa vụ tài sản.
4. Những thông tin về nhân thân trong cam kết này là hoàn toàn đúng sự thật.
5. Văn bản cam kết này được lập hoàn toàn tự nguyện, không bị lừa dối, ép buộc.
6. Thực hiện đúng và đầy đủ nội dung cam kết trên.
Tôi đã tự đọc nội dung Văn bản cam kết về quyền sử dụng đất này, đã hiểu rõ và đồng ý toàn bộ nội dung ghi trong văn bản xin ký, ghi rõ họ tên và điểm chỉ vào văn bản này để làm bằng chứng trước sự có mặt của cán bộ {{docPlace}}./.`,
  },
];

export function getProcedureMeta(id: ProcedureId): ProcedureMeta {
  return PROCEDURES.find((p) => p.id === id) ?? PROCEDURES[0];
}
