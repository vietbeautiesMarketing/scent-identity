import { WorkshopChallenge } from '../types/fragrance';

export const WORKSHOP_CHALLENGES: WorkshopChallenge[] = [
  {
    id: 'rainy_reading',
    titleVi: 'Đêm Mưa Đọc Sách',
    subtitleVi: 'Vibe: Mưa rơi ngoài cửa sổ & kệ sách gỗ ấm',
    promptVi:
      'Pha một bình tinh dầu tán hương giúp góc đọc sách ngày mưa trở nên tĩnh tại, thoáng hơi ẩm nhưng vẫn có độ ấm của gỗ hoặc xạ hương.',
    emoji: '🌧️',
    accentHex: '#818CF8',
    targetVibes: { zen: 0.8, focus: 0.75, cozy: 0.7 },
    bonusSubfamilies: ['aquatic', 'dry_wood', 'aromatic_wood', 'mossy_wood'],
    idealReedCount: 5,
  },
  {
    id: 'sunday_matcha',
    titleVi: 'Sáng Chủ Nhật & Ly Matcha',
    subtitleVi: 'Vibe: Nắng sớm lấp lánh, tươi mới & dopamine',
    promptVi:
      'Tạo hương thơm phòng sáng bừng năng lượng cuối tuần: có chút cam chanh/trà xanh tươi mát kết hợp nét ngọt dịu dễ thương.',
    emoji: '🧋',
    accentHex: '#34D399',
    targetVibes: { playful: 0.85, fresh: 0.85, cozy: 0.45 },
    bonusSubfamilies: ['citrus', 'green', 'gourmand', 'fresh_floral'],
    idealReedCount: 5,
  },
  {
    id: 'deep_focus_desk',
    titleVi: 'Góc Bàn Deep Focus',
    subtitleVi: 'Vibe: Tỉnh táo, tối giản, không gây buồn ngủ',
    promptVi:
      'Điều chế bình tán hương đặt cạnh laptop giúp tập trung cao độ — ưu tiên nhóm hương thanh sạch, trà hoặc gỗ tuyết tùng khô thoáng.',
    emoji: '🎧',
    accentHex: '#38BDF8',
    targetVibes: { focus: 0.95, zen: 0.7, fresh: 0.65 },
    bonusSubfamilies: ['green', 'citrus', 'aromatic_wood', 'dry_wood'],
    idealReedCount: 3,
  },
  {
    id: 'cozy_movie_night',
    titleVi: 'Movie Night Ấm Áp',
    subtitleVi: 'Vibe: Đèn vàng dịu, chăn mềm & ngọt nhẹ',
    promptVi:
      'Phối một công thức ngọt ấm, ôm ấp để tỏa hương khắp phòng khách khi tụ tập xem phim buổi tối (nên chọn đủ 5–7 que khuếch tán).',
    emoji: '🍿',
    accentHex: '#FB923C',
    targetVibes: { cozy: 0.95, romantic: 0.7 },
    bonusSubfamilies: ['gourmand', 'spicy_amber', 'resinous', 'floral_amber'],
    idealReedCount: 7,
  },
  {
    id: 'after_work_reset',
    titleVi: 'Reset Tâm Trí Sau Giờ Làm',
    subtitleVi: 'Vibe: Spa tại gia, hoa phấn dịu & xả stress',
    promptVi:
      'Tìm sự cân bằng êm dịu cho phòng ngủ: oải hương, hoa bông sạch, trà trắng hoặc trầm nhẹ giúp thả lỏng toàn bộ giác quan.',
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
