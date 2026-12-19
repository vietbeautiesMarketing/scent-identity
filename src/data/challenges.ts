import { WorkshopChallenge } from '../types/fragrance';
import { generateDailyChallenge, parseDailyChallengeId } from '../engine/dailyOrder';

export const WORKSHOP_CHALLENGES: WorkshopChallenge[] = [
  {
    id: 'rainy_reading',
    titleVi: 'Sảnh Lounge Đọc Sách Tĩnh Tại',
    subtitleVi: 'Scent Marketing • Thư viện & Lounge gỗ sang trọng',
    promptVi:
      'Thiết kế giải pháp mùi hương Miyako Home cho lounge đọc sách ngày mưa: tĩnh tại, thoáng hơi ẩm tự nhiên nhưng vẫn ấm áp, sang trọng với nốt gỗ hoặc xạ hương.',
    emoji: '🌧️',
    accentHex: '#818CF8',
    targetVibes: { zen: 0.8, focus: 0.75, cozy: 0.7 },
    bonusSubfamilies: ['aquatic', 'dry_wood', 'aromatic_wood', 'mossy_wood'],
    idealReedCount: 5,
  },
  {
    id: 'sunday_matcha',
    titleVi: 'Boutique Năng Lượng Sáng',
    subtitleVi: 'Scent Marketing • Showroom bán lẻ & Quán Café phong cách',
    promptVi:
      'Tạo dấu ấn hương thơm chào đón khách hàng tại boutique cuối tuần: tươi mới từ cam chanh/trà xanh kết hợp nốt ngọt tinh tế gây thiện cảm ngay khi bước vào.',
    emoji: '🧋',
    accentHex: '#34D399',
    targetVibes: { playful: 0.85, fresh: 0.85, cozy: 0.45 },
    bonusSubfamilies: ['citrus', 'green', 'gourmand', 'fresh_floral'],
    idealReedCount: 5,
  },
  {
    id: 'deep_focus_desk',
    titleVi: 'Không Gian Điều Hành Deep Focus',
    subtitleVi: 'Scent Marketing • Văn phòng cao cấp & Phòng họp tối giản',
    promptVi:
      'Điều chế bình tán hương thanh lịch đặt cạnh bàn làm việc giúp duy trì sự tỉnh táo — ưu tiên trà thanh sạch, thảo mộc hoặc gỗ tuyết tùng chuẩn công thái học.',
    emoji: '🎧',
    accentHex: '#38BDF8',
    targetVibes: { focus: 0.95, zen: 0.7, fresh: 0.65 },
    bonusSubfamilies: ['green', 'citrus', 'aromatic_wood', 'dry_wood'],
    idealReedCount: 3,
  },
  {
    id: 'cozy_movie_night',
    titleVi: 'Penthouse Tiếp Khách Ấm Cúng',
    subtitleVi: 'Scent Marketing • Sảnh căn hộ & Phòng khách VIP',
    promptVi:
      'Phối công thức hổ phách - gia vị êm ái đủ lực khuếch tán cho không gian lớn đón khách buổi tối (chọn 7 que để đạt độ phủ hương đẳng cấp).',
    emoji: '🍿',
    accentHex: '#FB923C',
    targetVibes: { cozy: 0.95, romantic: 0.7 },
    bonusSubfamilies: ['gourmand', 'spicy_amber', 'resinous', 'floral_amber'],
    idealReedCount: 7,
  },
  {
    id: 'after_work_reset',
    titleVi: 'Spa & Retreat Cân Bằng Giác Quan',
    subtitleVi: 'Scent Marketing • Resort nghỉ dưỡng & Phòng trị liệu',
    promptVi:
      'Kiến tạo không gian thư giãn chuẩn spa với oải hương, hoa phấn dịu, trà trắng và nhựa trầm nhẹ — mang lại trải nghiệm nghỉ dưỡng chuyên sâu cho khách hàng.',
    emoji: '🫧',
    accentHex: '#F472B6',
    targetVibes: { zen: 0.9, cozy: 0.7, romantic: 0.5 },
    bonusSubfamilies: ['soft_floral', 'green', 'resinous', 'mossy_wood'],
    idealReedCount: 5,
  },
];

export const WORKSHOP_CHALLENGE_MAP: Record<string, WorkshopChallenge> =
  WORKSHOP_CHALLENGES.reduce((acc, ch) => {
    acc[ch.id] = ch;
    return acc;
  }, {} as Record<string, WorkshopChallenge>);

/** Static challenges first, then a generated daily order for `daily_YYYYMMDD` ids. */
export function getChallengeById(id: string | null | undefined): WorkshopChallenge | undefined {
  if (!id) return undefined;
  const found = WORKSHOP_CHALLENGE_MAP[id];
  if (found) return found;
  const key = parseDailyChallengeId(id);
  return key ? generateDailyChallenge(key) : undefined;
}
