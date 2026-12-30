import type { DossierFields, LandTemplate } from '../types/land';

export const DEFAULT_DOSSIER_FIELDS: DossierFields = {
  parentAgency: '',
  issuingAgency: '',
  documentNumber: '.../...',
  place: '......',
  documentDate: '',
  recipient: 'Văn phòng Đăng ký đất đai / Chi nhánh Văn phòng Đăng ký đất đai',
  documentTitle: 'ĐƠN ĐĂNG KÝ BIẾN ĐỘNG ĐẤT ĐAI, TÀI SẢN GẮN LIỀN VỚI ĐẤT',
  documentSubtitle: '(Mẫu số 11/ĐK ban hành kèm theo Nghị định số 101/2024/NĐ-CP)',

  ownerName: '',
  ownerBirthYear: '',
  ownerIdNumber: '',
  ownerIdDate: '',
  ownerIdPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
  ownerAddress: '',
  ownerPhone: '',
  coOwnerInfo: '',

  parcelNumber: '',
  mapSheetNumber: '',
  parcelAddress: '',
  areaSqm: '',
  areaInWords: '',
  sharedAreaSqm: '',
  privateAreaSqm: '',
  landUsePurpose: 'Đất ở tại nông thôn (ONT)',
  landUseDuration: 'Lâu dài',
  landUseOrigin: '',
  certSerial: '',
  certBookNumber: '',
  certIssueDate: '',
  certIssuer: '',

  procedureSummary: '',
  changeContent: '',
  legalBases:
    '- Luật Đất đai số 31/2024/QH15 ngày 18/01/2024;\n- Nghị định số 101/2024/NĐ-CP ngày 29/7/2024 của Chính phủ quy định về điều tra cơ bản đất đai; đăng ký, cấp Giấy chứng nhận quyền sử dụng đất, quyền sở hữu tài sản gắn liền với đất và Hệ thống thông tin đất đai;\n- Nghị định số 102/2024/NĐ-CP ngày 30/7/2024 của Chính phủ quy định chi tiết thi hành một số điều của Luật Đất đai;\n- Nghị định số 30/2020/NĐ-CP ngày 05/3/2020 của Chính phủ về công tác văn thư.',
  attachedDocuments:
    '1. Bản gốc Giấy chứng nhận quyền sử dụng đất đã cấp;\n2. Bản sao Căn cước công dân/CCCD gắn chip của người sử dụng đất;\n3. Hợp đồng/văn bản chứng minh nội dung biến động (đã công chứng/chứng thực theo quy định);',

  receivers: '- Như trên;\n- Bộ phận Một cửa;\n- Lưu: VT, HSĐĐ.',
  signerTitle: 'NGƯỜI VIẾT ĐƠN',
  signerName: '',
  showNationalHeader: true,
};

export function getTodayVietnameseDate(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  return `ngày ${day} tháng ${month} năm ${year}`;
}

export const LAND_TEMPLATES: LandTemplate[] = [
  {
    id: 'tpl-11dk',
    kind: 'don-dang-ky-bien-dong',
    code: 'Mẫu 11/ĐK',
    category: 'Biến động & Tách thửa',
    name: 'Đơn đăng ký biến động đất đai, tài sản gắn liền với đất',
    legalReference: 'Nghị định 101/2024/NĐ-CP',
    description:
      'Dùng cho chuyển nhượng, tặng cho, thừa kế, đổi tên, thay đổi thông tin pháp nhân, cấp đổi hoặc đính chính Giấy chứng nhận.',
    defaultFields: {
      parentAgency: '',
      issuingAgency: '',
      documentNumber: '',
      recipient: 'Chi nhánh Văn phòng Đăng ký đất đai ................................',
      documentTitle: 'ĐƠN ĐĂNG KÝ BIẾN ĐỘNG ĐẤT ĐAI, TÀI SẢN GẮN LIỀN VỚI ĐẤT',
      documentSubtitle: '(Mẫu số 11/ĐK ban hành kèm theo Nghị định số 101/2024/NĐ-CP)',
      signerTitle: 'NGƯỜI VIẾT ĐƠN',
      receivers: '',
      showNationalHeader: true,
    },
    sampleBody: `I. THÔNG TIN VỀ NGƯỜI SỬ DỤNG ĐẤT, CHỦ SỞ HỮU TÀI SẢN GẮN LIỀN VỚI ĐẤT
1. Họ và tên (đối với cá nhân)/Tên tổ chức: {{ownerName}}.
2. Năm sinh: {{ownerBirthYear}}. Số CCCD/Định danh cá nhân: {{ownerIdNumber}}, ngày cấp: {{ownerIdDate}}, nơi cấp: {{ownerIdPlace}}.
3. Địa chỉ thường trú: {{ownerAddress}}. Số điện thoại liên hệ: {{ownerPhone}}.
4. Thông tin đồng sử dụng/vợ hoặc chồng (nếu có): {{coOwnerInfo}}.

II. NỘI DUNG BIẾN ĐỘNG
1. Thông tin thửa đất trước khi biến động:
| Số thửa | Tờ bản đồ | Diện tích (m²) | Mục đích sử dụng | Thời hạn sử dụng | Số phát hành GCN |
| --- | --- | --- | --- | --- | --- |
| {{parcelNumber}} | {{mapSheetNumber}} | {{areaSqm}} | {{landUsePurpose}} | {{landUseDuration}} | {{certSerial}} |

2. Địa chỉ thửa đất: {{parcelAddress}}.
3. Giấy chứng nhận đã cấp số vào sổ: {{certBookNumber}}, ngày cấp: {{certIssueDate}}, cơ quan cấp: {{certIssuer}}.
4. Nội dung đăng ký biến động: {{changeContent}}.

III. NHỮNG GIẤY TỜ NỘP KÈM THEO
{{attachedDocuments}}

Tôi/Chúng tôi xin cam đoan nội dung kê khai trên đơn là hoàn toàn đúng sự thật và chịu trách nhiệm trước pháp luật về nội dung đã kê khai.`,
  },
  {
    id: 'tpl-04dk',
    kind: 'don-dang-ky-lan-dau',
    code: 'Mẫu 04/ĐK',
    category: 'Đăng ký đất đai',
    name: 'Đơn đăng ký đất đai, tài sản gắn liền với đất (lần đầu)',
    legalReference: 'Nghị định 101/2024/NĐ-CP',
    description:
      'Áp dụng cho hộ gia đình, cá nhân kê khai đăng ký cấp Giấy chứng nhận quyền sử dụng đất lần đầu.',
    defaultFields: {
      parentAgency: '',
      issuingAgency: '',
      documentNumber: '',
      recipient: 'Ủy ban nhân dân ................................',
      documentTitle: 'ĐƠN ĐĂNG KÝ ĐẤT ĐAI, TÀI SẢN GẮN LIỀN VỚI ĐẤT',
      documentSubtitle: '(Mẫu số 04/ĐK ban hành kèm theo Nghị định số 101/2024/NĐ-CP)',
      signerTitle: 'NGƯỜI VIẾT ĐƠN',
      receivers: '',
      showNationalHeader: true,
    },
    sampleBody: `I. NGƯỜI SỬ DỤNG ĐẤT, CHỦ SỞ HỮU TÀI SẢN GẮN LIỀN VỚI ĐẤT
1. Họ và tên: {{ownerName}} — Năm sinh: {{ownerBirthYear}}.
2. Số CCCD/Định danh cá nhân: {{ownerIdNumber}}, ngày cấp: {{ownerIdDate}}, nơi cấp: {{ownerIdPlace}}.
3. Địa chỉ thường trú: {{ownerAddress}}. Điện thoại: {{ownerPhone}}.
4. Người đồng sử dụng đất (nếu có): {{coOwnerInfo}}.

II. ĐỀ NGHỊ ĐĂNG KÝ ĐẤT ĐAI, CẤP GIẤY CHỨNG NHẬN
Đề nghị đăng ký quyền sử dụng đất đối với thửa đất như sau:
| Thửa đất số | Tờ bản đồ số | Tổng diện tích (m²) | Sử dụng riêng (m²) | Sử dụng chung (m²) | Mục đích sử dụng |
| --- | --- | --- | --- | --- | --- |
| {{parcelNumber}} | {{mapSheetNumber}} | {{areaSqm}} | {{privateAreaSqm}} | {{sharedAreaSqm}} | {{landUsePurpose}} |

- Địa chỉ thửa đất: {{parcelAddress}}.
- Nguồn gốc sử dụng đất: {{landUseOrigin}}.
- Thời điểm bắt đầu sử dụng đất vào mục đích đăng ký: ....................
- Tình trạng tranh chấp đất đai: Không có tranh chấp, ranh giới sử dụng ổn định.
- Đề nghị về nghĩa vụ tài chính: Thực hiện đầy đủ theo quy định của pháp luật.

III. GIẤY TỜ NỘP KÈM THEO
{{attachedDocuments}}

Tôi/Chúng tôi xin cam đoan những thông tin kê khai trên đây là đúng sự thật và hoàn toàn chịu trách nhiệm trước pháp luật.`,
  },
  {
    id: 'tpl-tach-thua',
    kind: 'don-tach-hop-thua',
    code: 'Mẫu 01/ĐK',
    category: 'Biến động & Tách thửa',
    name: 'Đơn đề nghị tách thửa đất, hợp thửa đất',
    legalReference: 'Điều 220 Luật Đất đai 2024',
    description:
      'Lập phương án tách thửa hoặc hợp thửa đảm bảo lối đi, diện tích tối thiểu và điều kiện hạ tầng theo quy định địa phương.',
    defaultFields: {
      parentAgency: '',
      issuingAgency: '',
      documentNumber: '',
      recipient: 'Chi nhánh Văn phòng Đăng ký đất đai ................................',
      documentTitle: 'ĐƠN ĐỀ NGHỊ TÁCH THỬA ĐẤT, HỢP THỬA ĐẤT',
      documentSubtitle: '(Mẫu số 01/ĐK ban hành kèm theo Nghị định số 101/2024/NĐ-CP)',
      signerTitle: 'NGƯỜI VIẾT ĐƠN',
      receivers: '',
      showNationalHeader: true,
    },
    sampleBody: `I. NGƯỜI SỬ DỤNG ĐẤT
Họ và tên: {{ownerName}}, năm sinh: {{ownerBirthYear}}.
Số CCCD: {{ownerIdNumber}}, cấp ngày: {{ownerIdDate}}, tại: {{ownerIdPlace}}.
Địa chỉ thường trú: {{ownerAddress}}. Số điện thoại: {{ownerPhone}}.

II. THỬA ĐẤT ĐỀ NGHỊ TÁCH THỬA / HỢP THỬA
- Giấy chứng nhận số phát hành: {{certSerial}}, số vào sổ: {{certBookNumber}}, ngày cấp: {{certIssueDate}}, cơ quan cấp: {{certIssuer}}.
- Địa chỉ thửa đất: {{parcelAddress}}.
- Thửa đất số: {{parcelNumber}}, tờ bản đồ số: {{mapSheetNumber}}, diện tích: {{areaSqm}} m².
- Mục đích sử dụng đất: {{landUsePurpose}}. Thời hạn sử dụng: {{landUseDuration}}.

III. PHƯƠNG ÁN ĐỀ NGHỊ TÁCH THỬA / HỢP THỬA
{{changeContent}}

IV. CAM KẾT CỦA NGƯỜI SỬ DỤNG ĐẤT
- Thửa đất không có tranh chấp, không bị kê biên để bảo đảm thi hành án, còn thời hạn sử dụng đất.
- Các thửa đất sau khi tách bảo đảm có lối đi, kết nối giao thông công cộng và cấp thoát nước hợp lý theo quy định tại Điều 220 Luật Đất đai 2024.

V. GIẤY TỜ NỘP KÈM THEO
{{attachedDocuments}}`,
  },
  {
    id: 'tpl-to-trinh',
    kind: 'to-trinh',
    code: 'Tờ trình',
    category: 'Thẩm định & Tờ trình',
    name: 'Tờ trình thẩm định & đề nghị cấp Giấy chứng nhận',
    legalReference: 'Nghị định 30/2020/NĐ-CP',
    description:
      'Văn bản nội bộ của cơ quan chuyên môn trình lãnh đạo phê duyệt hồ sơ đăng ký đất đai, cấp đổi, cấp mới hoặc chuyển mục đích.',
    defaultFields: {
      parentAgency: 'UBND HUYỆN/THÀNH PHỐ ................',
      issuingAgency: 'PHÒNG TÀI NGUYÊN VÀ MÔI TRƯỜNG',
      documentNumber: '.../TTr-TNMT',
      recipient: 'Ủy ban nhân dân ................................',
      documentTitle: 'TỜ TRÌNH',
      documentSubtitle: 'Về việc đề nghị giải quyết hồ sơ thủ tục hành chính về đất đai',
      signerTitle: 'TRƯỞNG PHÒNG',
      receivers: '- Như trên;\n- Chủ tịch, PCT UBND phụ trách;\n- Lưu: VT, TNMT.',
      showNationalHeader: true,
    },
    sampleBody: `Căn cứ pháp lý:
{{legalBases}}

Xét đề nghị của ông/bà {{ownerName}} và kết quả thẩm định hồ sơ đăng ký đất đai, tài sản gắn liền với đất, cơ quan chuyên môn kính trình lãnh đạo xem xét, phê duyệt các nội dung sau:

I. THÔNG TIN HỒ SƠ VÀ THỬA ĐẤT
- Chủ sử dụng đất: {{ownerName}} (CCCD: {{ownerIdNumber}}, địa chỉ: {{ownerAddress}}).
- Thông tin thửa đất đề nghị giải quyết:
| Số thửa | Tờ bản đồ | Diện tích (m²) | Địa chỉ thửa đất | Mục đích sử dụng |
| --- | --- | --- | --- | --- |
| {{parcelNumber}} | {{mapSheetNumber}} | {{areaSqm}} | {{parcelAddress}} | {{landUsePurpose}} |

- Giấy chứng nhận đã cấp (nếu có): Số phát hành {{certSerial}}, số vào sổ {{certBookNumber}}, ngày cấp {{certIssueDate}}.
- Nguồn gốc sử dụng đất: {{landUseOrigin}}.

II. KẾT QUẢ THẨM ĐỊNH
{{changeContent}}

III. ĐỀ XUẤT, KIẾN NGHỊ
Cơ quan chuyên môn nhận thấy hồ sơ đã đầy đủ thành phần, bảo đảm điều kiện theo quy định của Luật Đất đai 2024 và các văn bản hướng dẫn thi hành. Kính trình lãnh đạo xem xét, ký duyệt theo thẩm quyền.

Trân trọng kính trình./.`,
  },
  {
    id: 'tpl-phieu-chuyen',
    kind: 'phieu-chuyen-tt',
    code: 'Mẫu 12/ĐK',
    category: 'Thẩm định & Tờ trình',
    name: 'Phiếu chuyển thông tin xác định nghĩa vụ tài chính',
    legalReference: 'Nghị định 101/2024/NĐ-CP',
    description:
      'Gửi cơ quan Thuế để xác định tiền sử dụng đất, lệ phí trước bạ, thuế thu nhập cá nhân khi làm thủ tục đất đai.',
    defaultFields: {
      parentAgency: 'VĂN PHÒNG ĐĂNG KÝ ĐẤT ĐAI',
      issuingAgency: 'CHI NHÁNH ................................',
      documentNumber: '.../PCTT-VPĐK',
      recipient: 'Chi cục Thuế khu vực ................................',
      documentTitle: 'PHIẾU CHUYỂN THÔNG TIN',
      documentSubtitle: 'ĐỂ XÁC ĐỊNH NGHĨA VỤ TÀI CHÍNH VỀ ĐẤT ĐAI',
      signerTitle: 'KT. GIÁM ĐỐC\nPHÓ GIÁM ĐỐC',
      receivers: '- Như trên;\n- Bộ phận Một cửa;\n- Lưu: VT, ĐKCG.',
      showNationalHeader: true,
    },
    sampleBody: `I. THÔNG TIN VỀ NGƯỜI SỬ DỤNG ĐẤT, CHỦ SỞ HỮU TÀI SẢN
1. Họ và tên: {{ownerName}}, năm sinh: {{ownerBirthYear}}.
2. Số CCCD/Mã số thuế cá nhân: {{ownerIdNumber}}, ngày cấp: {{ownerIdDate}}, nơi cấp: {{ownerIdPlace}}.
3. Địa chỉ liên hệ: {{ownerAddress}}. Số điện thoại: {{ownerPhone}}.
4. Đồng sở hữu/bên liên quan: {{coOwnerInfo}}.

II. THÔNG TIN VỀ THỬA ĐẤT VÀ TÀI SẢN GẮN LIỀN VỚI ĐẤT
| Thửa đất số | Tờ bản đồ số | Diện tích (m²) | Vị trí / Địa chỉ | Mục đích sử dụng | Thời hạn |
| --- | --- | --- | --- | --- | --- |
| {{parcelNumber}} | {{mapSheetNumber}} | {{areaSqm}} | {{parcelAddress}} | {{landUsePurpose}} | {{landUseDuration}} |

- Nguồn gốc sử dụng đất: {{landUseOrigin}}.
- Giấy chứng nhận số phát hành: {{certSerial}}, số vào sổ: {{certBookNumber}}, ngày cấp: {{certIssueDate}}.
- Nội dung biến động làm phát sinh nghĩa vụ tài chính: {{changeContent}}.

III. NHỮNG GIẤY TỜ KÈM THEO
{{attachedDocuments}}

Kính đề nghị Quý cơ quan xác định nghĩa vụ tài chính về đất đai của người sử dụng đất và gửi thông báo theo quy định./.`,
  },
  {
    id: 'tpl-bien-ban',
    kind: 'bien-ban-thuc-dia',
    code: 'Biên bản',
    category: 'Thực địa & Công văn',
    name: 'Biên bản kiểm tra, xác minh thực địa thửa đất',
    legalReference: 'Nghị định 101/2024/NĐ-CP',
    description:
      'Ghi nhận hiện trạng ranh giới, mốc giới, tài sản trên đất, ý kiến hộ giáp ranh và tình trạng tranh chấp tại thực địa.',
    defaultFields: {
      parentAgency: 'UBND XÃ/PHƯỜNG/THỊ TRẤN ................',
      issuingAgency: 'TỔ CÔNG TÁC ĐỊA CHÍNH',
      documentNumber: '.../BB-XM',
      recipient: '',
      documentTitle: 'BIÊN BẢN',
      documentSubtitle: 'Kiểm tra, xác minh hiện trạng sử dụng đất và ranh giới thửa đất',
      signerTitle: 'ĐẠI DIỆN TỔ CÔNG TÁC',
      receivers: '- UBND xã/phường;\n- Hồ sơ địa chính;\n- Người sử dụng đất.',
      showNationalHeader: true,
    },
    sampleBody: `Hôm nay, vào hồi ... giờ ... phút, {{documentDate}}, tại thửa đất thuộc địa chỉ: {{parcelAddress}}, chúng tôi gồm có:

I. THÀNH PHẦN THAM GIA
1. Đại diện chính quyền/tổ công tác địa chính:
- Ông/Bà: ................................ — Chức vụ: ................................
- Ông/Bà: ................................ — Chức vụ: Công chức địa chính
2. Chủ sử dụng đất: Ông/Bà {{ownerName}} (CCCD: {{ownerIdNumber}}, địa chỉ: {{ownerAddress}}).
3. Đại diện các hộ giáp ranh (nếu có):
- Phía Đông giáp: ................................
- Phía Tây giáp: ................................
- Phía Nam giáp: ................................
- Phía Bắc giáp: ................................

II. NỘI DUNG XÁC MINH THỰC ĐỊA
1. Thông tin đối chiếu theo hồ sơ: Thửa đất số {{parcelNumber}}, tờ bản đồ số {{mapSheetNumber}}, diện tích theo hồ sơ {{areaSqm}} m², mục đích sử dụng: {{landUsePurpose}}.
2. Kết quả kiểm tra hiện trạng:
{{changeContent}}

3. Tình trạng tranh chấp, khiếu nại: Các hộ giáp ranh và tổ công tác thống nhất ghi nhận hiện trạng sử dụng đất thực tế.

III. KẾT LUẬN VÀ ĐỀ XUẤT
Biên bản được lập thành 03 bản có giá trị như nhau, đọc lại cho mọi người cùng nghe và thống nhất ký tên xác nhận dưới đây./.`,
  },
  {
    id: 'tpl-cong-van',
    kind: 'cong-van-huong-dan',
    code: 'Công văn',
    category: 'Thực địa & Công văn',
    name: 'Công văn thông báo bổ sung hồ sơ / trả lời công dân',
    legalReference: 'Nghị định 30/2020/NĐ-CP',
    description:
      'Thông báo kết quả rà soát hồ sơ, nêu rõ thành phần còn thiếu hoặc vướng mắc pháp lý và hướng dẫn công dân hoàn thiện.',
    defaultFields: {
      parentAgency: 'VĂN PHÒNG ĐĂNG KÝ ĐẤT ĐAI',
      issuingAgency: 'CHI NHÁNH ................................',
      documentNumber: '.../VPĐK-ĐKCG',
      recipient: 'Ông/Bà {{ownerName}}',
      documentTitle: 'CÔNG VĂN',
      documentSubtitle: 'V/v hướng dẫn bổ sung, hoàn thiện hồ sơ thủ tục hành chính về đất đai',
      signerTitle: 'GIÁM ĐỐC',
      receivers: '- Như trên;\n- Bộ phận Một cửa;\n- Lưu: VT, HS.',
      showNationalHeader: true,
    },
    sampleBody: `Căn cứ pháp lý:
{{legalBases}}

Sau khi tiếp nhận và rà soát hồ sơ thủ tục hành chính về đất đai của ông/bà {{ownerName}} (địa chỉ: {{ownerAddress}}) liên quan đến thửa đất số {{parcelNumber}}, tờ bản đồ số {{mapSheetNumber}}, diện tích {{areaSqm}} m², tại {{parcelAddress}} (GCN số {{certSerial}}, số vào sổ {{certBookNumber}}), cơ quan tiếp nhận xin thông báo kết quả như sau:

1. Nội dung vướng mắc / cần làm rõ:
{{changeContent}}

2. Thành phần giấy tờ đề nghị bổ sung, hoàn thiện:
{{attachedDocuments}}

3. Thời gian và địa điểm nộp bổ sung:
Đề nghị ông/bà hoàn thiện các nội dung nêu trên và nộp tại Bộ phận Tiếp nhận và Trả kết quả trong thời gian quy định để cơ quan có cơ sở tiếp tục giải quyết hồ sơ. Trong quá trình thực hiện nếu có vướng mắc, đề nghị liên hệ trực tiếp cán bộ thụ lý để được hướng dẫn cụ thể.

Trân trọng thông báo./.`,
  },
];

export function fillTemplatePlaceholders(template: string, fields: DossierFields): string {
  const map: Record<string, string> = {
    ownerName: fields.ownerName || '................................',
    ownerBirthYear: fields.ownerBirthYear || '........',
    ownerIdNumber: fields.ownerIdNumber || '........................',
    ownerIdDate: fields.ownerIdDate || '.../.../......',
    ownerIdPlace: fields.ownerIdPlace || 'Cục CSQLHC về TTXH',
    ownerAddress: fields.ownerAddress || '................................',
    ownerPhone: fields.ownerPhone || '................',
    coOwnerInfo: fields.coOwnerInfo || 'Không có',
    parcelNumber: fields.parcelNumber || '......',
    mapSheetNumber: fields.mapSheetNumber || '......',
    parcelAddress: fields.parcelAddress || '................................',
    areaSqm: fields.areaSqm || '......',
    areaInWords: fields.areaInWords || '................................',
    sharedAreaSqm: fields.sharedAreaSqm || '0',
    privateAreaSqm: fields.privateAreaSqm || fields.areaSqm || '......',
    landUsePurpose: fields.landUsePurpose || '................................',
    landUseDuration: fields.landUseDuration || 'Lâu dài',
    landUseOrigin: fields.landUseOrigin || '................................',
    certSerial: fields.certSerial || '................',
    certBookNumber: fields.certBookNumber || '................',
    certIssueDate: fields.certIssueDate || '.../.../......',
    certIssuer: fields.certIssuer || '................................',
    changeContent: fields.changeContent || fields.procedureSummary || '................................',
    legalBases: fields.legalBases || '',
    attachedDocuments: fields.attachedDocuments || '',
    documentDate: fields.documentDate || getTodayVietnameseDate(),
  };

  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => map[key] ?? '........');
}
