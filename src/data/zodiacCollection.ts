import {
  DiffuserDesign,
  FormulaDrop,
  MainFamily,
  VibeKey,
} from '../types/fragrance';

export type ZodiacId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type ZodiacElement = 'fire' | 'earth' | 'air' | 'water';

export type VisitorGender = 'female' | 'male' | 'nonbinary';
export type VisitorAgeGroup = 'under_20' | '20_28' | '29_38' | '39_plus';
export type VisitorStyle =
  | 'fresh_minimal'
  | 'romantic_floral'
  | 'cozy_warm'
  | 'bold_luxury'
  | 'zen_natural';
export type VisitorSpace = 'bedroom' | 'desk' | 'living_room' | 'boutique';

export interface VisitorProfile {
  name: string;
  gender: VisitorGender;
  ageGroup: VisitorAgeGroup;
  style?: VisitorStyle;
  space?: VisitorSpace;
  zodiacId: ZodiacId | 'auto';
}

export interface ZodiacProduct {
  id: ZodiacId;
  nameVi: string;
  nameEn: string;
  symbol: string;
  dateRangeVi: string;
  element: ZodiacElement;
  elementVi: string;
  accentHex: string;
  pastelHex: string;
  primaryFamily: MainFamily;
  taglineVi: string;
  styleKeywordsVi: string[];
  storyVi: string;
  authenticNotes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  priceRangeVi: string;
  volumesMl: number[];
  sourceUrl: string;
  idealSpaceVi: string;
  studioDrops: FormulaDrop[];
  recommendedDesign: Partial<DiffuserDesign>;
  vibeWeights: Partial<Record<VibeKey, number>>;
  styleAffinities: VisitorStyle[];
  spaceAffinities: VisitorSpace[];
}

export const ZODIAC_COLLECTION_URL =
  'https://vietbeauties.vn/danh-muc/bo-suu-tap-tinh-dau/bo-suu-tap-zodiac-sign-collection/';

export const ZODIAC_ELEMENT_META: Record<
  ZodiacElement,
  { labelVi: string; badgeClass: string }
> = {
  fire: { labelVi: 'Nguyên tố Lửa', badgeClass: 'bg-orange-100 text-orange-800' },
  earth: { labelVi: 'Nguyên tố Đất', badgeClass: 'bg-emerald-100 text-emerald-800' },
  air: { labelVi: 'Nguyên tố Khí', badgeClass: 'bg-sky-100 text-sky-800' },
  water: { labelVi: 'Nguyên tố Nước', badgeClass: 'bg-violet-100 text-violet-800' },
};

const STANDARD_VOLUMES_ML = [20, 50, 100, 200, 300, 500, 1000];

export const ZODIAC_COLLECTION: ZodiacProduct[] = [
  {
    id: 'aries',
    nameVi: 'Bạch Dương',
    nameEn: 'Aries',
    symbol: '♈',
    dateRangeVi: '21/03 – 19/04',
    element: 'fire',
    elementVi: 'Lửa',
    accentHex: '#FB923C',
    pastelHex: '#FFEDD5',
    primaryFamily: 'amber',
    taglineVi: 'Năng Lượng • Nhiệt Huyết • Tiên Phong',
    styleKeywordsVi: ['rực rỡ', 'tiên phong', 'quyến rũ'],
    storyVi:
      'Dấu hương mở đầu bằng Cam Bergamot và Quýt hồng căng tràn sức sống, quyện chút rượu rum - mật ong phóng khoáng trước khi lắng lại trên nền Gỗ đàn hương và Vanilla ấm áp đầy khí chất dẫn đầu.',
    authenticNotes: {
      top: ['Cam Bergamot', 'Quýt hồng', 'Rượu rum', 'Mật ong'],
      heart: ['Hoa nhài', 'Hoa hồng', 'Hoa phong lan'],
      base: ['Gỗ đàn hương', 'Vanilla'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-aries/',
    idealSpaceVi: 'Phòng khách năng động & không gian đón tiếp',
    studioDrops: [
      { noteId: 'mandarin_tangerine', drops: 2 },
      { noteId: 'velvet_rose', drops: 3 },
      { noteId: 'sandalwood', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'ribbed',
      collarStyle: 'champagne_gold',
      reedCount: 7,
      reedStyle: 'natural_rattan',
      botanicalAccent: 'none',
    },
    vibeWeights: { playful: 0.85, romantic: 0.75, cozy: 0.65, fresh: 0.5 },
    styleAffinities: ['bold_luxury', 'cozy_warm'],
    spaceAffinities: ['living_room', 'boutique'],
  },
  {
    id: 'taurus',
    nameVi: 'Kim Ngưu',
    nameEn: 'Taurus',
    symbol: '♉',
    dateRangeVi: '20/04 – 20/05',
    element: 'earth',
    elementVi: 'Đất',
    accentHex: '#10B981',
    pastelHex: '#D1FAE5',
    primaryFamily: 'woody',
    taglineVi: 'Ổn Định • Thanh Nhã • Tinh Tế',
    styleKeywordsVi: ['vững chãi', 'thiên nhiên', 'êm dịu'],
    storyVi:
      'Nốt Oải hương và Cam Bergamot mở ra khu vườn tĩnh tại, chạm tới tầng giữa Rêu cây sồi, Táo đỏ và Coumarin mộc mạc rồi neo bền vững bằng Đậu Tonka và Gỗ đàn hương.',
    authenticNotes: {
      top: ['Cam Bergamot', 'Oải hương (Lavender)'],
      heart: ['Coumarin', 'Rêu cây sồi', 'Táo đỏ'],
      base: ['Gỗ đàn hương', 'Đậu Tonka'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-taurus/',
    idealSpaceVi: 'Phòng ngủ nghỉ dưỡng & góc đọc thư thái',
    studioDrops: [
      { noteId: 'bergamot', drops: 2 },
      { noteId: 'french_lavender', drops: 3 },
      { noteId: 'tonka_cocoa', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'ceramic',
      collarStyle: 'oak',
      reedCount: 5,
      reedStyle: 'natural_rattan',
      botanicalAccent: 'none',
    },
    vibeWeights: { zen: 0.9, cozy: 0.8, focus: 0.6 },
    styleAffinities: ['zen_natural', 'cozy_warm'],
    spaceAffinities: ['bedroom', 'living_room'],
  },
  {
    id: 'gemini',
    nameVi: 'Song Tử',
    nameEn: 'Gemini',
    symbol: '♊',
    dateRangeVi: '21/05 – 20/06',
    element: 'air',
    elementVi: 'Khí',
    accentHex: '#F59E0B',
    pastelHex: '#FEF3C7',
    primaryFamily: 'amber',
    taglineVi: 'Linh Hoạt • Tươi Mới • Sáng Tạo',
    styleKeywordsVi: ['sáng tạo', 'thông minh', 'độc bản'],
    storyVi:
      'Cú chạm phá cách từ Cà phê rang và Hạnh nhân bùi béo ở tầng đầu, bật mở bó Hoa nhài Sambac & Hoa huệ trắng trước khi khép lại bằng Đậu Tonka và Cocoa đầy ngẫu hứng.',
    authenticNotes: {
      top: ['Hạnh nhân', 'Cà phê'],
      heart: ['Hoa nhài Sambac', 'Hoa huệ trắng'],
      base: ['Đậu Tonka', 'Cocoa'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-gemini/',
    idealSpaceVi: 'Studio sáng tạo & góc làm việc truyền cảm hứng',
    studioDrops: [
      { noteId: 'roasted_coffee', drops: 2 },
      { noteId: 'tuberose_orchid', drops: 3 },
      { noteId: 'tonka_cocoa', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'cube',
      collarStyle: 'matte_silver',
      reedCount: 5,
      reedStyle: 'wavy_art',
      botanicalAccent: 'none',
    },
    vibeWeights: { playful: 0.85, cozy: 0.7, romantic: 0.65, focus: 0.6 },
    styleAffinities: ['cozy_warm', 'bold_luxury'],
    spaceAffinities: ['desk', 'living_room'],
  },
  {
    id: 'cancer',
    nameVi: 'Cự Giải',
    nameEn: 'Cancer',
    symbol: '♋',
    dateRangeVi: '21/06 – 22/07',
    element: 'water',
    elementVi: 'Nước',
    accentHex: '#F472B6',
    pastelHex: '#FCE7F3',
    primaryFamily: 'amber',
    taglineVi: 'Ấm Áp • Bình Yên • Thấu Cảm',
    styleKeywordsVi: ['dịu dàng', 'chở che', 'tổ ấm'],
    storyVi:
      'Làn Cam Bergamot và Chanh thanh nhẹ dẫn lối vào trái tim ấm áp của Hoa Olive, Quả hồi và Gỗ Guaiac — như cái ôm êm dịu của ngôi nhà sau một ngày dài.',
    authenticNotes: {
      top: ['Cam Bergamot', 'Chanh'],
      heart: ['Quả hồi', 'Hoa Olive', 'Gỗ Guaiac'],
      base: ['Đậu Tonka'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-cancer/',
    idealSpaceVi: 'Phòng ngủ gia đình & góc chill cuối ngày',
    studioDrops: [
      { noteId: 'sicilian_lemon', drops: 2 },
      { noteId: 'olive_blossom', drops: 3 },
      { noteId: 'guaiac_wood', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'apothecary',
      collarStyle: 'pastel_clay',
      reedCount: 5,
      reedStyle: 'natural_rattan',
      botanicalAccent: 'none',
    },
    vibeWeights: { cozy: 0.9, zen: 0.75, fresh: 0.55 },
    styleAffinities: ['cozy_warm', 'zen_natural'],
    spaceAffinities: ['bedroom', 'living_room'],
  },
  {
    id: 'leo',
    nameVi: 'Sư Tử',
    nameEn: 'Leo',
    symbol: '♌',
    dateRangeVi: '23/07 – 22/08',
    element: 'fire',
    elementVi: 'Lửa',
    accentHex: '#EA580C',
    pastelHex: '#FED7AA',
    primaryFamily: 'floral',
    taglineVi: 'Tỏa Sáng • Quyến Rũ • Nhiệt Huyết',
    styleKeywordsVi: ['kiêu hãnh', 'tỏa sáng', 'quý phái'],
    storyVi:
      'Hương Cam quýt & Hoa cam rạng rỡ hòa cùng Hoa mộc lan và Hoa nhài sang trọng, khép lại bằng Hoắc hương, Xạ hương và Vani Tahitian khẳng định dấu ấn đầy tự tin.',
    authenticNotes: {
      top: ['Cam quýt', 'Hoa cam'],
      heart: ['Hoa mộc lan', 'Hoa nhài'],
      base: ['Hoắc hương', 'Xạ hương', 'Vani Tahitian'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-leo/',
    idealSpaceVi: 'Phòng khách lớn & showroom boutique',
    studioDrops: [
      { noteId: 'mandarin_tangerine', drops: 2 },
      { noteId: 'magnolia', drops: 3 },
      { noteId: 'vanilla_bean', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'ribbed',
      collarStyle: 'champagne_gold',
      reedCount: 7,
      reedStyle: 'natural_rattan',
      botanicalAccent: 'none',
    },
    vibeWeights: { romantic: 0.9, cozy: 0.75, playful: 0.65 },
    styleAffinities: ['bold_luxury', 'romantic_floral'],
    spaceAffinities: ['living_room', 'boutique'],
  },
  {
    id: 'virgo',
    nameVi: 'Xử Nữ',
    nameEn: 'Virgo',
    symbol: '♍',
    dateRangeVi: '23/08 – 22/09',
    element: 'earth',
    elementVi: 'Đất',
    accentHex: '#14B8A6',
    pastelHex: '#CCFBF1',
    primaryFamily: 'woody',
    taglineVi: 'Chỉn Chu • Thanh Lịch • Tinh Tế',
    styleKeywordsVi: ['tối giản', 'ngăn nắp', 'tinh xảo'],
    storyVi:
      'Bắt đầu từ Quả lê thanh khiết, Hồng tiêu và Hoa cam rồi chuyển mượt sang Cà phê - Hoa lài và lắng đọng với Gỗ tuyết tùng, Gỗ cashmere chỉn chu đến từng chi tiết.',
    authenticNotes: {
      top: ['Hồng tiêu', 'Hoa cam', 'Quả lê'],
      heart: ['Cà phê', 'Hạnh nhân', 'Hoa lài', 'Cam thảo'],
      base: ['Vanilla', 'Hoắc hương', 'Gỗ tuyết tùng', 'Gỗ cashmere'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-virgo/',
    idealSpaceVi: 'Bàn làm việc tối giản & phòng ngủ gọn gàng',
    studioDrops: [
      { noteId: 'pink_pepper', drops: 2 },
      { noteId: 'roasted_coffee', drops: 3 },
      { noteId: 'cashmere_wood', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'cube',
      collarStyle: 'oak',
      reedCount: 3,
      reedStyle: 'black_fiber',
      botanicalAccent: 'none',
    },
    vibeWeights: { focus: 0.85, cozy: 0.65, zen: 0.7, romantic: 0.55 },
    styleAffinities: ['fresh_minimal', 'zen_natural'],
    spaceAffinities: ['desk', 'bedroom'],
  },
  {
    id: 'libra',
    nameVi: 'Thiên Bình',
    nameEn: 'Libra',
    symbol: '♎',
    dateRangeVi: '23/09 – 22/10',
    element: 'air',
    elementVi: 'Khí',
    accentHex: '#A78BFA',
    pastelHex: '#EDE9FE',
    primaryFamily: 'woody',
    taglineVi: 'Cân Bằng • Thanh Lịch • Hài Hòa',
    styleKeywordsVi: ['duy mỹ', 'sang trọng', 'cân bằng'],
    storyVi:
      'Sự cân bằng hoàn hảo giữa Bạch đậu khấu & Hoa violet ở tầng đầu, trục Gỗ đàn hương - Gỗ tuyết tùng vững chãi ở giữa và hậu vị Xạ hương, Da thuộc, Hổ phách đầy nghệ thuật.',
    authenticNotes: {
      top: ['Bạch đậu khấu', 'Hoa violet'],
      heart: ['Gỗ đàn hương', 'Gỗ tuyết tùng'],
      base: ['Xạ hương', 'Da thuộc', 'Hổ phách'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-libra/',
    idealSpaceVi: 'Phòng khách nghệ thuật & boutique cao cấp',
    studioDrops: [
      { noteId: 'cardamom', drops: 2 },
      { noteId: 'sandalwood', drops: 3 },
      { noteId: 'suede_leather', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'apothecary',
      collarStyle: 'champagne_gold',
      reedCount: 5,
      reedStyle: 'natural_rattan',
      botanicalAccent: 'none',
    },
    vibeWeights: { cozy: 0.85, zen: 0.8, focus: 0.75, romantic: 0.65 },
    styleAffinities: ['bold_luxury', 'zen_natural'],
    spaceAffinities: ['living_room', 'boutique'],
  },
  {
    id: 'scorpio',
    nameVi: 'Bọ Cạp',
    nameEn: 'Scorpio',
    symbol: '♏',
    dateRangeVi: '23/10 – 21/11',
    element: 'water',
    elementVi: 'Nước',
    accentHex: '#E11D48',
    pastelHex: '#FFE4E6',
    primaryFamily: 'floral',
    taglineVi: 'Sâu Sắc • Quyến Rũ • Bí Ẩn',
    styleKeywordsVi: ['mê hoặc', 'nội tâm', 'đẳng cấp'],
    storyVi:
      'Cam Neroli & Quýt Mandarine hé mở màn sương quyến rũ, dẫn vào vườn Hoa dành dành - Hoa lan - Hoa nhài nồng nàn và khép lại bằng Gỗ đàn hương, Vani, Xạ hương đầy chiều sâu.',
    authenticNotes: {
      top: ['Cam Neroli', 'Hoa cam', 'Quýt Mandarine'],
      heart: ['Hoa dành dành', 'Hoa lan', 'Hoa nhài'],
      base: ['Gỗ đàn hương', 'Vani', 'Xạ hương'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-scorpius/',
    idealSpaceVi: 'Không gian buổi tối & lounge sang trọng',
    studioDrops: [
      { noteId: 'neroli', drops: 2 },
      { noteId: 'ylang_gardenia', drops: 3 },
      { noteId: 'sandalwood', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'ribbed',
      collarStyle: 'matte_silver',
      reedCount: 7,
      reedStyle: 'black_fiber',
      botanicalAccent: 'none',
    },
    vibeWeights: { romantic: 0.95, cozy: 0.75, zen: 0.55 },
    styleAffinities: ['bold_luxury', 'romantic_floral'],
    spaceAffinities: ['bedroom', 'boutique'],
  },
  {
    id: 'sagittarius',
    nameVi: 'Nhân Mã',
    nameEn: 'Sagittarius',
    symbol: '♐',
    dateRangeVi: '22/11 – 21/12',
    element: 'fire',
    elementVi: 'Lửa',
    accentHex: '#EC4899',
    pastelHex: '#FCE7F3',
    primaryFamily: 'amber',
    taglineVi: 'Tự Do • Hứng Khởi • Lạc Quan',
    styleKeywordsVi: ['phóng khoáng', 'phiêu lưu', 'rạng rỡ'],
    storyVi:
      'Nét thú vị của Cam Bergamot, Hồng tiêu và Hạt hồ trăn hòa quyện với Hoa nhài, Ngọc lan tây rực nắng, lưu lại chút Dừa, Hổ phách và Đậu Tonka tự do như một chuyến du hành.',
    authenticNotes: {
      top: ['Cam Bergamot', 'Hồng tiêu', 'Hạt hồ trăn'],
      heart: ['Hoa nhài', 'Hoa huệ trắng', 'Ngọc lan tây'],
      base: ['Dừa', 'Hổ phách', 'Đậu Tonka'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-sagittarius/',
    idealSpaceVi: 'Phòng khách rộng & không gian kết nối bạn bè',
    studioDrops: [
      { noteId: 'bergamot', drops: 2 },
      { noteId: 'ylang_gardenia', drops: 3 },
      { noteId: 'creamy_coconut', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'apothecary',
      collarStyle: 'oak',
      reedCount: 5,
      reedStyle: 'wavy_art',
      botanicalAccent: 'none',
    },
    vibeWeights: { playful: 0.8, romantic: 0.75, cozy: 0.8, fresh: 0.55 },
    styleAffinities: ['romantic_floral', 'cozy_warm'],
    spaceAffinities: ['living_room', 'boutique'],
  },
  {
    id: 'capricorn',
    nameVi: 'Ma Kết',
    nameEn: 'Capricorn',
    symbol: '♑',
    dateRangeVi: '22/12 – 19/01',
    element: 'earth',
    elementVi: 'Đất',
    accentHex: '#6366F1',
    pastelHex: '#E0E7FF',
    primaryFamily: 'woody',
    taglineVi: 'Chín Chắn • Ổn Định • Quyết Đoán',
    styleKeywordsVi: ['bản lĩnh', 'tập trung', 'trưởng thành'],
    storyVi:
      'Cam quýt và Quả lý đen sắc sảo mở đường cho Hoa nhài, Oải hương thanh lịch rồi đặt nền tảng vững vàng bằng Gỗ tuyết tùng và Vanilla cho phiên làm việc tập trung cao độ.',
    authenticNotes: {
      top: ['Cam quýt', 'Oải hương (Lavender)', 'Quả lý đen'],
      heart: ['Hoa nhài', 'Hoa cam', 'Hoa lavender'],
      base: ['Vanilla', 'Gỗ tuyết tùng'],
    },
    priceRangeVi: '280.000 ₫ – 1.980.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-capricorn/',
    idealSpaceVi: 'Phòng làm việc điều hành & thư phòng',
    studioDrops: [
      { noteId: 'blackcurrant', drops: 2 },
      { noteId: 'french_lavender', drops: 3 },
      { noteId: 'cedarwood', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'cube',
      collarStyle: 'oak',
      reedCount: 5,
      reedStyle: 'black_fiber',
      botanicalAccent: 'none',
    },
    vibeWeights: { focus: 0.9, zen: 0.8, cozy: 0.65 },
    styleAffinities: ['zen_natural', 'fresh_minimal'],
    spaceAffinities: ['desk', 'living_room'],
  },
  {
    id: 'aquarius',
    nameVi: 'Bảo Bình',
    nameEn: 'Aquarius',
    symbol: '♒',
    dateRangeVi: '20/01 – 18/02',
    element: 'air',
    elementVi: 'Khí',
    accentHex: '#0EA5E9',
    pastelHex: '#E0F2FE',
    primaryFamily: 'fresh',
    taglineVi: 'Khoáng Đạt • Sáng Tạo • Khác Biệt',
    styleKeywordsVi: ['tự do', 'hương biển', 'tươi mát'],
    storyVi:
      'Cơn gió đại dương trong veo từ Muối biển, Hương Ozonic và Cam Bergamot hòa cùng Hoa ngọc lan tây, kết thúc trên nền Long diên hương, Rêu sồi và Xạ hương trắng hiện đại.',
    authenticNotes: {
      top: ['Muối', 'Hương Ozonic', 'Hương Nước', 'Sim', 'Cam Bergamot'],
      heart: ['Hương Biển', 'Muối', 'Hoa Ngọc Lan Tây', 'Hoa Cam'],
      base: ['Long diên hương', 'Tảo', 'Xạ hương trắng', 'Rêu sồi', 'Hoắc hương'],
    },
    priceRangeVi: '310.000 ₫ – 2.180.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-aquarius/',
    idealSpaceVi: 'Góc làm việc hiện đại & căn hộ tối giản',
    studioDrops: [
      { noteId: 'ozonic_breeze', drops: 2 },
      { noteId: 'ocean_algae', drops: 3 },
      { noteId: 'ambergris_coumarin', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'apothecary',
      collarStyle: 'matte_silver',
      reedCount: 5,
      reedStyle: 'natural_rattan',
      botanicalAccent: 'none',
    },
    vibeWeights: { fresh: 0.95, zen: 0.75, focus: 0.65 },
    styleAffinities: ['fresh_minimal', 'zen_natural'],
    spaceAffinities: ['desk', 'living_room'],
  },
  {
    id: 'pisces',
    nameVi: 'Song Ngư',
    nameEn: 'Pisces',
    symbol: '♓',
    dateRangeVi: '19/02 – 20/03',
    element: 'water',
    elementVi: 'Nước',
    accentHex: '#8B5CF6',
    pastelHex: '#EDE9FE',
    primaryFamily: 'floral',
    taglineVi: 'Bay Bổng • Thư Giãn • Mơ Mộng',
    styleKeywordsVi: ['ngủ ngon', 'bay bổng', 'dịu êm'],
    storyVi:
      'Mở đầu trong trẻo với Bergamot, Chanh, Cam rồi nhẹ nhàng ru giấc bằng tầng giữa Hoa oải hương êm ả trên nền Gỗ tuyết tùng và Xạ hương bay bổng.',
    authenticNotes: {
      top: ['Bergamot', 'Chanh', 'Cam'],
      heart: ['Hoa oải hương'],
      base: ['Gỗ tuyết tùng', 'Xạ hương'],
    },
    priceRangeVi: '310.000 ₫ – 2.180.000 ₫',
    volumesMl: STANDARD_VOLUMES_ML,
    sourceUrl: 'https://vietbeauties.vn/san-pham/tinh-dau-khuech-tan-miyako-pisces/',
    idealSpaceVi: 'Phòng ngủ thư giãn & góc thiền trước giờ ngủ',
    studioDrops: [
      { noteId: 'sicilian_lemon', drops: 2 },
      { noteId: 'french_lavender', drops: 3 },
      { noteId: 'cedarwood', drops: 3 },
    ],
    recommendedDesign: {
      vesselShape: 'ceramic',
      collarStyle: 'pastel_clay',
      reedCount: 5,
      reedStyle: 'natural_rattan',
      botanicalAccent: 'none',
    },
    vibeWeights: { zen: 0.9, cozy: 0.75, focus: 0.65, fresh: 0.55 },
    styleAffinities: ['romantic_floral', 'zen_natural'],
    spaceAffinities: ['bedroom', 'desk'],
  },
];

export const ZODIAC_PRODUCT_MAP: Record<ZodiacId, ZodiacProduct> = ZODIAC_COLLECTION.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ZodiacId, ZodiacProduct>
);

export const VISITOR_STYLE_OPTIONS: {
  id: VisitorStyle;
  labelVi: string;
  descVi: string;
  emoji: string;
}[] = [
  {
    id: 'fresh_minimal',
    labelVi: 'Tối Giản & Tươi Mát',
    descVi: 'Cam chanh, gió biển, trà trắng sạch sẽ & tinh gọn.',
    emoji: '🌊',
  },
  {
    id: 'romantic_floral',
    labelVi: 'Lãng Mạn & Hoa Cỏ',
    descVi: 'Hoa nhài, mẫu đơn, oải hương mềm mại & bay bổng.',
    emoji: '🌸',
  },
  {
    id: 'cozy_warm',
    labelVi: 'Ấm Áp & Gần Gũi',
    descVi: 'Vanilla, đậu tonka, mật ong tạo cảm giác ôm ấp tổ ấm.',
    emoji: '🕯️',
  },
  {
    id: 'bold_luxury',
    labelVi: 'Sang Trọng & Cuốn Hút',
    descVi: 'Hổ phách, đàn hương, da thuộc sắc nét & nổi bật.',
    emoji: '✨',
  },
  {
    id: 'zen_natural',
    labelVi: 'Thiền Định & Mộc Mạc',
    descVi: 'Rêu sồi, gỗ tuyết tùng, thảo mộc giúp tĩnh tâm tập trung.',
    emoji: '🌿',
  },
];

export const VISITOR_SPACE_OPTIONS: {
  id: VisitorSpace;
  labelVi: string;
  descVi: string;
  reedHintVi: string;
}[] = [
  {
    id: 'bedroom',
    labelVi: 'Phòng Ngủ Thư Giãn',
    descVi: 'Êm dịu, giúp thả lỏng và ngủ sâu giấc.',
    reedHintVi: 'Khuyên dùng 5 que tán hương',
  },
  {
    id: 'desk',
    labelVi: 'Góc Học & Làm Việc',
    descVi: 'Thanh thoáng, giữ đầu óc minh mẫn tập trung.',
    reedHintVi: 'Khuyên dùng 3 que tán hương',
  },
  {
    id: 'living_room',
    labelVi: 'Phòng Khách Tổ Ấm',
    descVi: 'Hài hòa, ấm áp đón bạn bè và người thân.',
    reedHintVi: 'Khuyên dùng 5–7 que tán hương',
  },
  {
    id: 'boutique',
    labelVi: 'Boutique / Quà Tặng',
    descVi: 'Đậm cá tính, lưu hương ấn tượng từ cửa bước vào.',
    reedHintVi: 'Khuyên dùng 7 que tán hương',
  },
];

function scoreZodiacForProfile(zodiac: ZodiacProduct, profile: VisitorProfile): number {
  let score = 0;

  if (profile.style && zodiac.styleAffinities.includes(profile.style)) {
    score += zodiac.styleAffinities[0] === profile.style ? 45 : 28;
  }
  if (profile.space && zodiac.spaceAffinities.includes(profile.space)) {
    score += zodiac.spaceAffinities[0] === profile.space ? 30 : 18;
  }

  // Subtle personalization by age group and gender aesthetic preference
  if (profile.ageGroup === 'under_20') {
    score += (zodiac.vibeWeights.playful ?? 0) * 14 + (zodiac.vibeWeights.fresh ?? 0) * 10;
  } else if (profile.ageGroup === '20_28') {
    score += (zodiac.vibeWeights.playful ?? 0) * 10 + (zodiac.vibeWeights.romantic ?? 0) * 10;
  } else if (profile.ageGroup === '29_38') {
    score += (zodiac.vibeWeights.focus ?? 0) * 10 + (zodiac.vibeWeights.cozy ?? 0) * 10;
  } else {
    score += (zodiac.vibeWeights.zen ?? 0) * 14 + (zodiac.vibeWeights.cozy ?? 0) * 10;
  }

  if (profile.gender === 'female') {
    score += (zodiac.vibeWeights.romantic ?? 0) * 8 + (zodiac.vibeWeights.cozy ?? 0) * 6;
  } else if (profile.gender === 'male') {
    score += (zodiac.vibeWeights.focus ?? 0) * 8 + (zodiac.vibeWeights.fresh ?? 0) * 6;
  } else {
    score += (zodiac.vibeWeights.zen ?? 0) * 8 + (zodiac.vibeWeights.fresh ?? 0) * 6;
  }

  return score;
}

export interface ZodiacProfileRecommendation {
  primary: ZodiacProduct;
  alternatives: ZodiacProduct[];
  personalizedStoryVi: string;
  recommendedPlaystyleVi: string;
  suggestedFamily: MainFamily;
}

export function recommendZodiacForProfile(
  profile: VisitorProfile
): ZodiacProfileRecommendation {
  const ranked = [...ZODIAC_COLLECTION]
    .map((z) => ({ zodiac: z, score: scoreZodiacForProfile(z, profile) }))
    .sort((a, b) => b.score - a.score);

  const primary =
    profile.zodiacId !== 'auto'
      ? ZODIAC_PRODUCT_MAP[profile.zodiacId]
      : ranked[0].zodiac;

  const alternatives = ranked
    .map((r) => r.zodiac)
    .filter((z) => z.id !== primary.id)
    .slice(0, 2);

  const styleMeta = VISITOR_STYLE_OPTIONS.find((s) => s.id === (profile.style ?? 'cozy_warm'));
  const spaceMeta = VISITOR_SPACE_OPTIONS.find((s) => s.id === (profile.space ?? 'bedroom'));
  const visitorName = profile.name.trim() || 'bạn';

  const personalizedStoryVi = `Chào ${visitorName}, với gu "${styleMeta?.labelVi ?? 'Ấm Áp & Gần Gũi'}" dành cho "${spaceMeta?.labelVi ?? 'Không gian riêng'}", dấu hương ${primary.nameVi} (${primary.elementVi}) mang tầng mở đầu ${primary.authenticNotes.top.slice(0, 2).join(' & ')} và hậu vị ${primary.authenticNotes.base.slice(0, 2).join(' - ')} sẽ tôn trọn khí chất của bạn.`;

  const recommendedPlaystyleVi =
    profile.space === 'boutique' || profile.style === 'bold_luxury'
      ? `Thử nạp ngay công thức ${primary.nameVi} với 7 que tán hương, hoặc thử chế độ Scent Marketing để sáng tạo hương cho showroom.`
      : `Bắt đầu từ công thức ${primary.nameVi} trên Bàn Pha Chế rồi ghé Kệ Tinh Dầu điều chỉnh thêm nốt bạn yêu thích.`;

  return {
    primary,
    alternatives,
    personalizedStoryVi,
    recommendedPlaystyleVi,
    suggestedFamily: primary.primaryFamily,
  };
}

export function matchFormulaToZodiac(
  drops: FormulaDrop[],
  vibeVector: Record<VibeKey, number>
): { zodiac: ZodiacProduct; matchPct: number } {
  const playerNoteSet = new Set(drops.map((d) => d.noteId));
  let bestZodiac = ZODIAC_COLLECTION[0];
  let bestScore = -1;

  const vibeKeys: VibeKey[] = ['cozy', 'fresh', 'focus', 'romantic', 'zen', 'playful'];

  for (const z of ZODIAC_COLLECTION) {
    const overlapCount = z.studioDrops.filter((d) => playerNoteSet.has(d.noteId)).length;
    const noteOverlapRatio = overlapCount / Math.max(1, z.studioDrops.length);

    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (const k of vibeKeys) {
      const a = vibeVector[k] ?? 0;
      const b = z.vibeWeights[k] ?? 0;
      dot += a * b;
      magA += a * a;
      magB += b * b;
    }
    const cosine = magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0.6;
    const total = noteOverlapRatio * 0.55 + cosine * 0.45;
    if (total > bestScore) {
      bestScore = total;
      bestZodiac = z;
    }
  }

  const matchPct = Math.round(Math.max(64, Math.min(99, 64 + bestScore * 35)));
  return { zodiac: bestZodiac, matchPct };
}

const ZODIAC_BY_NOTE_CACHE: Record<string, ZodiacProduct[]> = {};

export function getZodiacBadgesForNote(noteId: string): ZodiacProduct[] {
  if (!ZODIAC_BY_NOTE_CACHE[noteId]) {
    ZODIAC_BY_NOTE_CACHE[noteId] = ZODIAC_COLLECTION.filter((z) =>
      z.studioDrops.some((d) => d.noteId === noteId)
    );
  }
  return ZODIAC_BY_NOTE_CACHE[noteId];
}
