import { ReedCount, VibeKey, WheelSubfamily } from '../types/fragrance';

/** A customer space template for the daily order. */
export interface DailySpaceTemplate {
  id: string;
  titleVi: string;
  subtitleVi: string;
  /** Prompt body; `{vibe}` is replaced with the vibe profile phrase. */
  promptVi: string;
  emoji: string;
  accentHex: string;
  /** Vibe profiles this space reads naturally with. */
  profileIds: string[];
  reedCounts: ReedCount[];
  customerVi: string;
}

/** A target vibe mix plus the subfamilies that naturally deliver it. */
export interface DailyVibeProfile {
  id: string;
  phraseVi: string;
  targetVibes: Partial<Record<VibeKey, number>>;
  bonusPool: WheelSubfamily[];
}

export const DAILY_VIBE_PROFILES: DailyVibeProfile[] = [
  {
    id: 'bright_welcome',
    phraseVi: 'tươi sáng, tràn đầy năng lượng tích cực',
    targetVibes: { fresh: 0.85, playful: 0.75, cozy: 0.4 },
    bonusPool: ['citrus', 'green', 'fresh_floral', 'gourmand'],
  },
  {
    id: 'calm_retreat',
    phraseVi: 'tĩnh tại, giúp ai bước vào cũng thấy thả lỏng',
    targetVibes: { zen: 0.9, cozy: 0.6, fresh: 0.45 },
    bonusPool: ['soft_floral', 'green', 'mossy_wood', 'resinous'],
  },
  {
    id: 'sharp_focus',
    phraseVi: 'thanh sạch, tỉnh táo cho những giờ làm việc dài',
    targetVibes: { focus: 0.9, fresh: 0.7, zen: 0.5 },
    bonusPool: ['citrus', 'green', 'aromatic_wood', 'dry_wood'],
  },
  {
    id: 'warm_evening',
    phraseVi: 'ấm áp, sâu lắng như một buổi tối mùa đông',
    targetVibes: { cozy: 0.95, romantic: 0.6 },
    bonusPool: ['spicy_amber', 'gourmand', 'resinous', 'floral_amber'],
  },
  {
    id: 'romantic_glow',
    phraseVi: 'lãng mạn, mềm mại và thật đáng nhớ',
    targetVibes: { romantic: 0.9, cozy: 0.6, playful: 0.4 },
    bonusPool: ['floral_amber', 'soft_floral', 'fresh_floral', 'gourmand'],
  },
  {
    id: 'forest_air',
    phraseVi: 'trong lành như vừa đi dạo trong rừng thông sau mưa',
    targetVibes: { fresh: 0.8, zen: 0.75, focus: 0.5 },
    bonusPool: ['green', 'aquatic', 'mossy_wood', 'aromatic_wood'],
  },
  {
    id: 'playful_pop',
    phraseVi: 'vui tươi, ngọt ngào khiến ai cũng muốn chụp ảnh',
    targetVibes: { playful: 0.9, fresh: 0.6, romantic: 0.45 },
    bonusPool: ['citrus', 'gourmand', 'fresh_floral', 'soft_floral'],
  },
  {
    id: 'grounded_luxury',
    phraseVi: 'sang trọng, trầm ổn với chiều sâu của gỗ quý',
    targetVibes: { cozy: 0.75, focus: 0.6, zen: 0.6 },
    bonusPool: ['dry_wood', 'resinous', 'aromatic_wood', 'spicy_amber'],
  },
];

export const DAILY_SPACE_TEMPLATES: DailySpaceTemplate[] = [
  {
    id: 'flower_shop',
    titleVi: 'Tiệm Hoa Góc Phố',
    subtitleVi: 'Đơn hôm nay • Cửa hàng hoa tươi',
    promptVi: 'Chủ tiệm hoa muốn một bình tán hương {vibe}, không lấn át mùi hoa tươi trong tiệm.',
    emoji: '💐',
    accentHex: '#F472B6',
    profileIds: ['bright_welcome', 'romantic_glow', 'playful_pop'],
    reedCounts: [3, 5],
    customerVi: 'Chị Lan — chủ tiệm hoa',
  },
  {
    id: 'dalat_homestay',
    titleVi: 'Homestay Đồi Thông Đà Lạt',
    subtitleVi: 'Đơn hôm nay • Phòng nghỉ homestay',
    promptVi: 'Homestay cần mùi hương {vibe} cho phòng khách có lò sưởi nhìn ra đồi thông.',
    emoji: '🌲',
    accentHex: '#34D399',
    profileIds: ['forest_air', 'warm_evening', 'calm_retreat'],
    reedCounts: [5, 7],
    customerVi: 'Anh Tùng — chủ homestay',
  },
  {
    id: 'boutique_gym',
    titleVi: 'Phòng Gym Boutique',
    subtitleVi: 'Đơn hôm nay • Khu tập & phòng thay đồ',
    promptVi: 'Phòng gym muốn khu sảnh {vibe}, át được mùi mồ hôi mà vẫn dễ chịu.',
    emoji: '🏋️',
    accentHex: '#38BDF8',
    profileIds: ['sharp_focus', 'bright_welcome', 'forest_air'],
    reedCounts: [5, 7],
    customerVi: 'Coach Minh — quản lý phòng tập',
  },
  {
    id: 'book_cafe',
    titleVi: 'Café Sách Tầng Hai',
    subtitleVi: 'Đơn hôm nay • Quán cà phê đọc sách',
    promptVi: 'Quán café sách cần mùi hương {vibe} để khách ngồi đọc thật lâu.',
    emoji: '📚',
    accentHex: '#A78BFA',
    profileIds: ['calm_retreat', 'sharp_focus', 'grounded_luxury', 'warm_evening'],
    reedCounts: [3, 5],
    customerVi: 'Bạn Vy — chủ quán',
  },
  {
    id: 'boutique_hotel',
    titleVi: 'Sảnh Khách Sạn Boutique',
    subtitleVi: 'Đơn hôm nay • Lobby & quầy lễ tân',
    promptVi: 'Khách sạn cần một mùi signature {vibe} cho sảnh đón khách.',
    emoji: '🛎️',
    accentHex: '#FBBF24',
    profileIds: ['grounded_luxury', 'bright_welcome', 'romantic_glow'],
    reedCounts: [7],
    customerVi: 'Chị Hà — quản lý sảnh',
  },
  {
    id: 'yoga_studio',
    titleVi: 'Studio Yoga Buổi Sáng',
    subtitleVi: 'Đơn hôm nay • Phòng tập yoga & thiền',
    promptVi: 'Studio yoga muốn không gian {vibe} cho lớp thiền lúc 6 giờ sáng.',
    emoji: '🧘',
    accentHex: '#5EEAD4',
    profileIds: ['calm_retreat', 'forest_air'],
    reedCounts: [3, 5],
    customerVi: 'Cô Thảo — giáo viên yoga',
  },
  {
    id: 'bakery',
    titleVi: 'Tiệm Bánh Mùa Đông',
    subtitleVi: 'Đơn hôm nay • Tiệm bánh & quầy trưng bày',
    promptVi: 'Tiệm bánh muốn góc chờ của khách {vibe}, hợp với mùi bánh mới ra lò.',
    emoji: '🥐',
    accentHex: '#FB923C',
    profileIds: ['warm_evening', 'playful_pop', 'bright_welcome'],
    reedCounts: [3, 5],
    customerVi: 'Anh Quân — thợ làm bánh',
  },
  {
    id: 'nail_salon',
    titleVi: 'Tiệm Nail & Beauty',
    subtitleVi: 'Đơn hôm nay • Salon làm đẹp',
    promptVi: 'Salon cần mùi hương {vibe}, giúp khách quên đi mùi sơn móng.',
    emoji: '💅',
    accentHex: '#F9A8D4',
    profileIds: ['playful_pop', 'romantic_glow', 'bright_welcome'],
    reedCounts: [5],
    customerVi: 'Chị Ngọc — chủ salon',
  },
  {
    id: 'startup_office',
    titleVi: 'Văn Phòng Startup',
    subtitleVi: 'Đơn hôm nay • Phòng họp & khu làm việc mở',
    promptVi: 'Một startup muốn phòng họp {vibe} trước buổi gọi vốn quan trọng.',
    emoji: '💼',
    accentHex: '#60A5FA',
    profileIds: ['sharp_focus', 'grounded_luxury'],
    reedCounts: [3, 5],
    customerVi: 'Anh Khoa — CEO',
  },
  {
    id: 'wedding_suite',
    titleVi: 'Phòng Cưới Trang Trí',
    subtitleVi: 'Đơn hôm nay • Phòng tân hôn',
    promptVi: 'Đôi bạn trẻ đặt một bình {vibe} làm quà cho phòng tân hôn.',
    emoji: '💍',
    accentHex: '#FDA4AF',
    profileIds: ['romantic_glow', 'warm_evening'],
    reedCounts: [5, 7],
    customerVi: 'Cặp đôi Nam & Mai',
  },
  {
    id: 'kids_room',
    titleVi: 'Phòng Học Của Bé',
    subtitleVi: 'Đơn hôm nay • Góc học tập trẻ em',
    promptVi: 'Bố mẹ cần mùi hương nhẹ nhàng, {vibe}, cho góc học bài của bé.',
    emoji: '🧸',
    accentHex: '#FDE68A',
    profileIds: ['sharp_focus', 'playful_pop', 'calm_retreat'],
    reedCounts: [3],
    customerVi: 'Gia đình chị Hương',
  },
  {
    id: 'tea_house',
    titleVi: 'Trà Thất Phố Cổ',
    subtitleVi: 'Đơn hôm nay • Phòng trà truyền thống',
    promptVi: 'Trà thất muốn hương thơm {vibe}, hợp với buổi thưởng trà chiều.',
    emoji: '🍵',
    accentHex: '#86EFAC',
    profileIds: ['calm_retreat', 'grounded_luxury', 'forest_air'],
    reedCounts: [3, 5],
    customerVi: 'Ông Bảo — chủ trà thất',
  },
];
