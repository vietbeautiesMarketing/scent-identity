export type MissionId =
  | 'discover_zodiac'
  | 'pick_three_oils'
  | 'pour_drops'
  | 'style_reeds'
  | 'craft_first_diffuser'
  | 'explore_showcase';

export type MissionActionType =
  | 'open_zodiac'
  | 'go_shelf'
  | 'go_bench'
  | 'go_showcase';

export interface StudioMission {
  id: MissionId;
  stepNumber: number;
  titleVi: string;
  descVi: string;
  emoji: string;
  actionLabelVi: string;
  actionType: MissionActionType;
  rewardVi: string;
}

export const STUDIO_MISSIONS: StudioMission[] = [
  {
    id: 'discover_zodiac',
    stepNumber: 1,
    titleVi: 'Khám phá Dấu Hương 12 Cung',
    descVi: 'Hoàn thành gợi ý gu mùi & không gian để tìm cung hoàng đạo bản mệnh của bạn.',
    emoji: '✨',
    actionLabelVi: 'Khám phá ngay',
    actionType: 'open_zodiac',
    rewardVi: 'Mở khóa công thức 12 Cung',
  },
  {
    id: 'pick_three_oils',
    stepNumber: 2,
    titleVi: 'Chọn 3 Nốt Hương Lên Khay',
    descVi: 'Tới Kệ 48 Tinh Dầu và chọn đủ 3 lọ hương (Đầu – Giữa – Cuối) lên khay gỗ.',
    emoji: '🧪',
    actionLabelVi: 'Đến Kệ Tinh Dầu',
    actionType: 'go_shelf',
    rewardVi: 'Sẵn sàng phối tầng hương',
  },
  {
    id: 'pour_drops',
    stepNumber: 3,
    titleVi: 'Tự Tay Nhỏ Giọt Tinh Dầu',
    descVi: 'Tới Bàn Pha Chế và nhỏ tối thiểu 5 giọt tinh dầu vào bình khuếch tán.',
    emoji: '💧',
    actionLabelVi: 'Đến Bàn Pha Chế',
    actionType: 'go_bench',
    rewardVi: 'Khai mở hương sắc',
  },
  {
    id: 'style_reeds',
    stepNumber: 4,
    titleVi: 'Cắm Que & Trang Trí Bình',
    descVi: 'Tùy chỉnh kiểu que, số lượng que hoặc phụ kiện trang trí trên Bàn Pha Chế.',
    emoji: '🎋',
    actionLabelVi: 'Tùy chỉnh bình',
    actionType: 'go_bench',
    rewardVi: 'Hoàn thiện thẩm mỹ',
  },
  {
    id: 'craft_first_diffuser',
    stepNumber: 5,
    titleVi: 'Hoàn Tất Bình Khuếch Tán',
    descVi: 'Hoàn thành bình khuếch tán đầu tiên và trưng bày lên Bàn Trưng Bày chung.',
    emoji: '🏆',
    actionLabelVi: 'Hoàn tất bình',
    actionType: 'go_bench',
    rewardVi: 'Danh hiệu Nghệ Nhân Miyako',
  },
  {
    id: 'explore_showcase',
    stepNumber: 6,
    titleVi: 'Giao Lưu Tại Bàn Trưng Bày',
    descVi: 'Xem chi tiết hoặc thả tim một bình tinh dầu của bạn khác tại Bàn Trưng Bày.',
    emoji: '💖',
    actionLabelVi: 'Đến Bàn Trưng Bày',
    actionType: 'go_showcase',
    rewardVi: 'Kết nối cộng đồng',
  },
];

export const STUDIO_MISSION_MAP: Record<MissionId, StudioMission> = Object.fromEntries(
  STUDIO_MISSIONS.map((mission) => [mission.id, mission])
) as Record<MissionId, StudioMission>;
