import type { ChapterId, LevelId, StoryChapter, StoryLevel, StoryPage } from './types';

/**
 * "Hành Trình Nghệ Nhân Miyako" — 5 chapters / 15 levels.
 *
 * Each level reuses a mechanic that already exists in the game (walking, talking,
 * the studio tutorial missions, crafting, Scent Marketing orders, zodiac discovery,
 * the community showcase). Dialogue lives in ./dialogues, keyed by the ids below.
 */
export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'c1',
    number: 1,
    titleVi: 'Ngày Đầu Học Việc',
    subtitleVi: 'Một tối mùa đông, cánh cổng Miyako Home mở ra với bạn.',
    rankVi: 'Học Việc',
    unlockFamilies: ['fresh'],
    levels: [
      {
        id: 'c1_l1',
        number: 1,
        titleVi: 'Bữa Tối Của Đàn Koi',
        summaryVi: 'Chị Nhã nhờ bạn cho đàn cá Koi ăn tối bên hồ.',
        npc: 'chi_nha',
        introDialogueId: 'c1_l1_intro',
        turnInNpc: 'chi_nha',
        outroDialogueId: 'c1_l1_outro',
        autoStartArea: 'courtyard',
        objectives: [
          {
            id: 'feed_koi',
            type: 'interact',
            target: 'koi_feed',
            descVi: 'Ra sàn gỗ cạnh hồ và cho cá Koi ăn (phím E)',
          },
        ],
        rewards: { xp: 50 },
      },
      {
        id: 'c1_l2',
        number: 2,
        titleVi: 'Gói Hàng Thất Lạc',
        summaryVi: 'Anh Hoàng làm rơi một gói hàng, và hình như Mo Mo đã tha nó đi mất.',
        npc: 'hoang',
        introDialogueId: 'c1_l2_intro',
        turnInNpc: 'hoang',
        outroDialogueId: 'c1_l2_outro',
        objectives: [
          {
            id: 'find_package',
            type: 'interact',
            target: 'lost_package',
            descVi: 'Tìm gói hàng chỗ Mo Mo hay nằm và nhặt lên (phím E)',
          },
        ],
        rewards: { xp: 60, page: 1 },
      },
      {
        id: 'c1_l3',
        number: 3,
        titleVi: 'Bình Hương Đầu Tay',
        summaryVi: 'Vào Studio và tự tay pha bình tinh dầu khuếch tán đầu tiên.',
        npc: 'guide',
        introDialogueId: 'c1_l3_intro',
        outroDialogueId: 'c1_l3_outro',
        autoStartArea: 'interior',
        objectives: [
          {
            id: 'pick',
            type: 'mission',
            missionId: 'pick_three_oils',
            descVi: 'Chọn 3 lọ tinh dầu lên khay',
          },
          {
            id: 'pour',
            type: 'mission',
            missionId: 'pour_drops',
            descVi: 'Rót tối thiểu 5 giọt vào bình',
          },
          {
            id: 'craft',
            type: 'mission',
            missionId: 'craft_first_diffuser',
            descVi: 'Cắm que và hoàn tất bình đầu tiên',
          },
        ],
        rewards: { xp: 100 },
      },
    ],
  },
  {
    id: 'c2',
    number: 2,
    titleVi: 'Tháp Hương',
    subtitleVi: 'Đầu, Giữa, Cuối: mỗi mùi hương là một câu chuyện ba hồi.',
    rankVi: 'Thợ Phối',
    unlockFamilies: ['fresh', 'floral', 'woody'],
    levels: [
      {
        id: 'c2_l4',
        number: 4,
        titleVi: 'Ba Tầng Hương',
        summaryVi: 'Pha một bình có tháp hương cân bằng.',
        npc: 'guide',
        introDialogueId: 'c2_l4_intro',
        outroDialogueId: 'c2_l4_outro',
        autoStartArea: 'interior',
        objectives: [
          {
            id: 'balanced',
            type: 'craft',
            minPyramid: 80,
            descVi: 'Hoàn tất một bình có điểm Tháp Hương từ 80 trở lên',
          },
        ],
        rewards: { xp: 80 },
      },
      {
        id: 'c2_l5',
        number: 5,
        titleVi: 'Chiếc Ghế Xích Đu',
        summaryVi: 'Chị Nhi muốn một mùi hương dịu cho những tối ngồi xích đu bên hồ.',
        npc: 'chi_nhi',
        introDialogueId: 'c2_l5_intro',
        turnInNpc: 'chi_nhi',
        outroDialogueId: 'c2_l5_outro',
        objectives: [
          {
            id: 'soft_floral',
            type: 'craft',
            requireFamilies: ['floral'],
            minOverall: 70,
            descVi: 'Pha bình có nốt Hoa Cỏ, điểm tổng từ 70 trở lên',
          },
        ],
        rewards: { xp: 90 },
      },
      {
        id: 'c2_l6',
        number: 6,
        titleVi: 'Ngày Đầu Đi Làm Của Bột',
        summaryVi: 'Bột sắp "vào xí nghiệp" và cần một mùi giúp tập trung.',
        npc: 'bot',
        introDialogueId: 'c2_l6_intro',
        turnInNpc: 'bot',
        outroDialogueId: 'c2_l6_outro',
        objectives: [
          {
            id: 'focus',
            type: 'craft',
            requireFamilies: ['woody'],
            reedCount: 3,
            descVi: 'Pha bình có nốt Gỗ, cắm đúng 3 que',
          },
        ],
        rewards: { xp: 100, page: 2 },
      },
    ],
  },
  {
    id: 'c3',
    number: 3,
    titleVi: 'Những Vị Khách Đầu Tiên',
    subtitleVi: 'Đơn hàng thật, khách hàng thật, và điểm số thật.',
    rankVi: 'Chuyên Viên Hương',
    unlockFamilies: ['fresh', 'floral', 'woody', 'amber'],
    levels: [
      {
        id: 'c3_l7',
        number: 7,
        titleVi: 'Boutique Năng Lượng Sáng',
        summaryVi: 'Đơn đầu tiên: mùi hương chào khách cho một boutique cuối tuần.',
        npc: 'hoang',
        introDialogueId: 'c3_l7_intro',
        outroDialogueId: 'c3_l7_outro',
        challengeId: 'sunday_matcha',
        objectives: [
          {
            id: 'order',
            type: 'challenge',
            challengeId: 'sunday_matcha',
            minScore: 60,
            descVi: 'Hoàn tất đơn "Boutique Năng Lượng Sáng" với ít nhất 1★ (60 điểm)',
          },
        ],
        rewards: { xp: 120 },
      },
      {
        id: 'c3_l8',
        number: 8,
        titleVi: 'Văn Phòng Deep Focus',
        summaryVi: 'Một văn phòng cần hương giữ tỉnh táo mà không gắt.',
        npc: 'hoang',
        introDialogueId: 'c3_l8_intro',
        outroDialogueId: 'c3_l8_outro',
        challengeId: 'deep_focus_desk',
        objectives: [
          {
            id: 'order',
            type: 'challenge',
            challengeId: 'deep_focus_desk',
            minScore: 60,
            descVi: 'Hoàn tất đơn "Không Gian Điều Hành Deep Focus" với ít nhất 1★',
          },
        ],
        rewards: { xp: 120 },
      },
      {
        id: 'c3_l9',
        number: 9,
        titleVi: 'Lounge Ngày Mưa',
        summaryVi: 'Một thư viện nhỏ muốn giữ lại mùi của những chiều mưa.',
        npc: 'hoang',
        introDialogueId: 'c3_l9_intro',
        outroDialogueId: 'c3_l9_outro',
        challengeId: 'rainy_reading',
        objectives: [
          {
            id: 'order',
            type: 'challenge',
            challengeId: 'rainy_reading',
            minScore: 60,
            descVi: 'Hoàn tất đơn "Sảnh Lounge Đọc Sách Tĩnh Tại" với ít nhất 1★',
          },
        ],
        rewards: { xp: 140, page: 3 },
      },
    ],
  },
  {
    id: 'c4',
    number: 4,
    titleVi: 'Sổ Hương 12 Cung',
    subtitleVi: 'Những trang sổ cũ bắt đầu ghép lại thành một tấm bản đồ mùi hương.',
    rankVi: 'Nghệ Nhân',
    unlockFamilies: ['fresh', 'floral', 'woody', 'amber'],
    levels: [
      {
        id: 'c4_l10',
        number: 10,
        titleVi: 'Dấu Hương Bản Mệnh',
        summaryVi: 'Tìm cung hoàng đạo mà mùi hương của bạn thuộc về.',
        npc: 'guide',
        introDialogueId: 'c4_l10_intro',
        outroDialogueId: 'c4_l10_outro',
        autoStartArea: 'interior',
        objectives: [
          {
            id: 'zodiac',
            type: 'discover_zodiac',
            descVi: 'Trả lời gợi ý gu mùi và không gian để tìm Dấu Hương Bản Mệnh',
          },
        ],
        rewards: { xp: 100 },
      },
      {
        id: 'c4_l11',
        number: 11,
        titleVi: 'Pha Lại Công Thức Cung',
        summaryVi: 'Pha bình hương khớp với cung bản mệnh của bạn.',
        npc: 'guide',
        introDialogueId: 'c4_l11_intro',
        outroDialogueId: 'c4_l11_outro',
        autoStartArea: 'interior',
        objectives: [
          {
            id: 'own_zodiac',
            type: 'craft',
            matchOwnZodiac: true,
            descVi: 'Hoàn tất một bình mà Studio nhận ra đúng cung bản mệnh của bạn',
          },
        ],
        rewards: { xp: 120 },
      },
      {
        id: 'c4_l12',
        number: 12,
        titleVi: 'Những Người Bạn Của Hương',
        summaryVi: 'Hương thơm là để chia sẻ, và Mo Mo hình như biết trang sổ cuối ở đâu.',
        npc: 'chi_nha',
        introDialogueId: 'c4_l12_intro',
        turnInNpc: 'momo',
        outroDialogueId: 'c4_l12_outro',
        objectives: [
          {
            id: 'likes',
            type: 'like_showcase',
            count: 2,
            descVi: 'Thả tim 2 bình của người khác ở Bàn Trưng Bày',
          },
        ],
        rewards: { xp: 120, page: 4 },
      },
    ],
  },
  {
    id: 'c5',
    number: 5,
    titleVi: 'Đêm Hội Hương Miyako',
    subtitleVi: 'Đêm Giáng Sinh, cả khu vườn thắp đèn chờ mùi hương của bạn.',
    rankVi: 'Nghệ Nhân',
    unlockFamilies: ['fresh', 'floral', 'woody', 'amber'],
    levels: [
      {
        id: 'c5_l13',
        number: 13,
        titleVi: 'Penthouse Đón Khách',
        summaryVi: 'Đơn lớn cho một buổi tiệc tối, cần độ phủ hương ấm áp.',
        npc: 'hoang',
        introDialogueId: 'c5_l13_intro',
        outroDialogueId: 'c5_l13_outro',
        challengeId: 'cozy_movie_night',
        objectives: [
          {
            id: 'order',
            type: 'challenge',
            challengeId: 'cozy_movie_night',
            minScore: 70,
            descVi: 'Hoàn tất đơn "Penthouse Tiếp Khách Ấm Cúng" từ 70 điểm',
          },
        ],
        rewards: { xp: 150 },
      },
      {
        id: 'c5_l14',
        number: 14,
        titleVi: 'Spa Cân Bằng Giác Quan',
        summaryVi: 'Một khu nghỉ dưỡng đặt mùi thư giãn cho đêm hội.',
        npc: 'hoang',
        introDialogueId: 'c5_l14_intro',
        outroDialogueId: 'c5_l14_outro',
        challengeId: 'after_work_reset',
        objectives: [
          {
            id: 'order',
            type: 'challenge',
            challengeId: 'after_work_reset',
            minScore: 70,
            descVi: 'Hoàn tất đơn "Spa & Retreat Cân Bằng Giác Quan" từ 70 điểm',
          },
        ],
        rewards: { xp: 150 },
      },
      {
        id: 'c5_l15',
        number: 15,
        titleVi: 'Dấu Hương Của Riêng Bạn',
        summaryVi: 'Viết trang cuối của Sổ Hương bằng chính mùi hương của bạn.',
        npc: 'guide',
        introDialogueId: 'c5_l15_intro',
        turnInNpc: 'chi_nha',
        outroDialogueId: 'c5_l15_outro',
        autoStartArea: 'interior',
        objectives: [
          {
            id: 'signature',
            type: 'craft',
            minOverall: 85,
            descVi: 'Pha bình "chữ ký" của bạn với điểm tổng từ 85 trở lên',
          },
        ],
        rewards: { xp: 250, page: 5 },
      },
    ],
  },
];

export const STORY_LEVELS: StoryLevel[] = STORY_CHAPTERS.flatMap((c) => c.levels);

export const STORY_LEVEL_MAP = Object.fromEntries(STORY_LEVELS.map((l) => [l.id, l])) as Record<
  LevelId,
  StoryLevel
>;

export const STORY_CHAPTER_MAP = Object.fromEntries(STORY_CHAPTERS.map((c) => [c.id, c])) as Record<
  ChapterId,
  StoryChapter
>;

export const LEVEL_CHAPTER_ID = Object.fromEntries(
  STORY_CHAPTERS.flatMap((c) => c.levels.map((l) => [l.id, c.id]))
) as Record<LevelId, ChapterId>;

export const FINAL_RANK_VI = 'Nghệ Nhân Miyako';

export const STORY_PAGES: StoryPage[] = [
  {
    number: 1,
    titleVi: 'Trang 1: Lời Mở Đầu',
    bodyVi:
      'Gửi người học việc sẽ đến sau tôi: mùi hương không bắt đầu từ lọ tinh dầu, mà từ một khoảnh khắc ta muốn giữ lại. Hãy để ý mọi thứ quanh mình, kể cả đàn cá Koi đói bụng mỗi tối.',
  },
  {
    number: 2,
    titleVi: 'Trang 2: Ba Hồi Của Một Mùi Hương',
    bodyVi:
      'Hương Đầu là lời chào, Hương Giữa là câu chuyện, Hương Cuối là điều người ta còn nhớ khi đã rời đi. Một bình hương thiếu tầng nào cũng giống một bức thư thiếu đoạn kết.',
  },
  {
    number: 3,
    titleVi: 'Trang 3: Người Ở Phía Bên Kia',
    bodyVi:
      'Khi pha cho người khác, đừng hỏi họ thích mùi gì. Hãy hỏi họ muốn cảm thấy thế nào khi bước vào căn phòng của mình.',
  },
  {
    number: 4,
    titleVi: 'Trang 4: Mười Hai Cung, Bốn Nguyên Tố',
    bodyVi:
      'Lửa cho dũng khí, Đất cho bình yên, Khí cho tự do, Nước cho cảm xúc. Mỗi người mang trong mình một nguyên tố, và Studio này có đủ cả bốn.',
  },
  {
    number: 5,
    titleVi: 'Trang 5: Dấu Hương Của Bạn',
    bodyVi:
      'Trang này tôi để trống. Người viết tiếp nó sẽ là Nghệ Nhân Miyako kế tiếp, bằng chính mùi hương của họ.',
  },
];

export const STORY_PAGE_COUNT = STORY_PAGES.length;
