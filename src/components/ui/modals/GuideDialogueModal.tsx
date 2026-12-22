import { useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import {
  VISITOR_SPACE_OPTIONS,
  VISITOR_STYLE_OPTIONS,
  VisitorSpace,
  VisitorStyle,
  ZODIAC_PRODUCT_MAP,
} from '../../../data/zodiacCollection';
import { SPEAKER_META } from '../../../data/story/types';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { HeartRow } from '../friends/HeartRow';
import { DialogueBox } from '../story/DialogueBox';

type DialogueNodeId =
  | 'start'
  | 'how_to_play'
  | 'how_to_craft'
  | 'reed_guide'
  | 'space_recipes'
  | 'recipe_bedroom'
  | 'recipe_desk'
  | 'recipe_lobby'
  | 'scent_marketing'
  | 'zodiac_story'
  | 'ask_style_guide'
  | 'ask_space_guide';

type DialogueAction =
  | 'go_shelf'
  | 'go_bench'
  | 'go_challenge'
  | 'open_onboarding'
  | 'apply_recommended_zodiac'
  | 'gift'
  | 'close';

interface DialogueChoice {
  label: string;
  next?: DialogueNodeId;
  action?: DialogueAction;
  stylePick?: VisitorStyle;
  spacePick?: VisitorSpace;
  highlight?: boolean;
}

interface DialogueNode {
  message: string;
  choices: DialogueChoice[];
}

const DIALOGUE_NODES: Record<DialogueNodeId, DialogueNode> = {
  start: {
    message:
      'Chào bạn đến với Miyako Home Studio! Mình có thể hỗ trợ bạn làm quen không gian hoặc gợi ý công thức tinh dầu tán hương đó. Bạn muốn tìm hiểu phần nào?',
    choices: [
      { label: 'Cách chơi & di chuyển trong Studio', next: 'how_to_play' },
      { label: 'Hướng dẫn pha bình tinh dầu tán hương', next: 'how_to_craft' },
      { label: 'Gợi ý công thức theo từng không gian', next: 'space_recipes' },
      { label: 'Chế độ Scent Marketing là gì?', next: 'scent_marketing' },
    ],
  },
  how_to_play: {
    message:
      'Bạn dùng WASD hoặc click xuống sàn để di chuyển, giữ Shift để chạy nhanh, bấm Space để nhảy. Khi đứng gần Kệ Tinh Dầu, Bàn Pha Chế, Bàn Trưng Bày, ghế ngồi hay cửa ra vào, phím E sẽ hiện ngay bên cạnh để bạn tương tác. Gặp mình hoặc các bạn pha chế thì bấm F để trò chuyện nhé!',
    choices: [
      { label: 'Đưa mình tới Kệ Tinh Dầu ngay', action: 'go_shelf', highlight: true },
      { label: 'Cách pha một bình hương chuẩn?', next: 'how_to_craft' },
      { label: 'Quay lại câu hỏi khác', next: 'start' },
    ],
  },
  how_to_craft: {
    message:
      'Để tạo mùi hương hài hòa, bạn chọn từ 2 đến 4 nốt theo tháp hương: Tầng Đầu tạo cảm giác tươi mở màn, Tầng Giữa là linh hồn mùi hương, và Tầng Cuối giúp giữ mùi bền lâu. Ở bàn pha chế, bạn có thể bấm Test Que Giấy Blotter để ngửi thử và xem gợi ý không gian.',
    choices: [
      { label: 'Chọn bao nhiêu que & loại bình nào hợp lý?', next: 'reed_guide' },
      { label: 'Mở Bàn Pha Chế để thử ngay', action: 'go_bench', highlight: true },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  reed_guide: {
    message:
      'Bao bì của Miyako Home có độ trong suốt sắc nét tựa pha lê nhưng siêu nhẹ và chống rơi vỡ. Về số lượng que tán hương: 3 que tỏa dịu cho bàn làm việc, 5 que cân bằng cho phòng ngủ hoặc boutique nhỏ, và 7 que giúp khuếch tán mạnh cho phòng khách hay sảnh lớn.',
    choices: [
      { label: 'Xem gợi ý công thức theo từng phòng', next: 'space_recipes' },
      { label: 'Tới Bàn Pha Chế chọn bình & que ngay', action: 'go_bench', highlight: true },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  space_recipes: {
    message:
      'Mỗi không gian cần một cấu trúc hương riêng để đạt hiệu quả thư giãn hoặc tập trung tối đa. Bạn đang muốn pha bình tinh dầu cho khu vực nào?',
    choices: [
      { label: 'Phòng ngủ thư giãn, dễ ngủ', next: 'recipe_bedroom' },
      { label: 'Góc làm việc tập trung, tĩnh lặng', next: 'recipe_desk' },
      { label: 'Boutique / Sảnh tiếp khách sang trọng', next: 'recipe_lobby' },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  recipe_bedroom: {
    message:
      'Với phòng ngủ, bạn hãy chọn nhóm Hoa Nhẹ kết hợp Tươi Mát hoặc Xạ Hương Trắng: ví dụ Hoa Lê Trắng + Hoa Mẫu Đơn + Xạ Hương Trắng. Cắm 5 que mây tự nhiên sẽ giúp hương lan tỏa êm dịu suốt buổi tối.',
    choices: [
      { label: 'Tới Kệ Tinh Dầu lấy nguyên liệu', action: 'go_shelf', highlight: true },
      { label: 'Xem công thức không gian khác', next: 'space_recipes' },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  recipe_desk: {
    message:
      'Cho góc làm việc, hãy phối nhóm Gỗ Ấm cùng Tươi Mát để đầu óc tỉnh táo: chẳng hạn Yuzu / Mưa Đầu Mùa + Trà Trắng + Gỗ Tuyết Tùng. Chọn bình khối tối giản cùng 3 que sợi đen sẽ rất tinh tế và vừa vặn.',
    choices: [
      { label: 'Tới Kệ Tinh Dầu lấy nguyên liệu', action: 'go_shelf', highlight: true },
      { label: 'Xem công thức không gian khác', next: 'space_recipes' },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  recipe_lobby: {
    message:
      'Tại sảnh lớn hoặc showroom boutique, bạn cần nhóm hương sang trọng và bám tỏa tốt như Hổ Phách + Gỗ Đàn Hương điểm xuyết Cam Bergamot hoặc Bạch Đậu Khấu. Dùng 7 que tán hương để hương thơm đón khách từ cửa.',
    choices: [
      { label: 'Tới Bàn Pha Chế thực hiện ngay', action: 'go_bench', highlight: true },
      { label: 'Xem công thức không gian khác', next: 'space_recipes' },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  scent_marketing: {
    message:
      'Ở chế độ Scent Marketing, bạn vào vai chuyên viên thiết kế mùi hương theo đề bài thực tế từ khách hàng (spa, boutique, khách sạn...). Hệ thống sẽ chấm điểm độ phù hợp tháp hương, số que và phong cách thiết kế của bạn.',
    choices: [
      { label: 'Thử ngay chế độ Scent Marketing', action: 'go_challenge', highlight: true },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  zodiac_story: {
    message:
      'Bộ sưu tập 12 Cung Hoàng Đạo (Zodiac Sign Collection) của Miyako Home chuyển hóa năng lượng 4 nguyên tố Lửa - Đất - Khí - Nước thành từng cấu trúc 3 tầng hương độc bản. Bạn có thể chọn cung theo ngày sinh hoặc để studio gợi ý theo gu của mình!',
    choices: [
      { label: 'Làm lại bài test gu & chọn cung hoàng đạo', action: 'open_onboarding', highlight: true },
      { label: 'Xem 12 công thức BST trên Kệ Tinh Dầu', action: 'go_shelf' },
      { label: 'Quay lại menu chính', next: 'start' },
    ],
  },
  ask_style_guide: {
    message:
      'Trong 48 nốt tinh dầu tại Miyako Home, bạn thấy mình rung động nhất với phong cách nào? Chọn một gu để mình hiểu bạn hơn nhé!',
    choices: [
      ...VISITOR_STYLE_OPTIONS.map((opt) => ({
        label: `${opt.emoji} ${opt.labelVi} — ${opt.descVi}`,
        stylePick: opt.id,
      })),
      { label: 'Quay lại', next: 'start' },
    ],
  },
  ask_space_guide: {
    message:
      'Tuyệt lắm! Bạn dự định đặt bình tinh dầu khuếch tán này ở không gian nào để mình tính chuẩn số que & dấu hương bản mệnh cho bạn?',
    choices: [
      ...VISITOR_SPACE_OPTIONS.map((opt) => ({
        label: `${opt.labelVi} (${opt.reedHintVi})`,
        spacePick: opt.id,
      })),
      { label: 'Quay lại', next: 'start' },
    ],
  },
};

export function GuideDialogueModal() {
  const isGuideDialogueOpen = useWorkshopStore((s) => s.isGuideDialogueOpen);
  const setGuideDialogueOpen = useWorkshopStore((s) => s.setGuideDialogueOpen);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const setGameMode = useWorkshopStore((s) => s.setGameMode);
  const setMissionPanelOpen = useWorkshopStore((s) => s.setMissionPanelOpen);
  const setMissionPanelTab = useWorkshopStore((s) => s.setMissionPanelTab);
  const playerName = useWorkshopStore((s) => s.playerName);
  const recommendedZodiacId = useWorkshopStore((s) => s.recommendedZodiacId);
  const discoveryStage = useWorkshopStore((s) => s.discoveryStage);
  const openOnboarding = useWorkshopStore((s) => s.openOnboarding);
  const applyZodiacPreset = useWorkshopStore((s) => s.applyZodiacPreset);
  const answerDiscoveryStyle = useWorkshopStore((s) => s.answerDiscoveryStyle);
  const answerDiscoverySpace = useWorkshopStore((s) => s.answerDiscoverySpace);

  const openGiftPicker = useWorkshopStore((s) => s.openGiftPicker);

  const [nodeId, setNodeId] = useState<DialogueNodeId>('start');

  useEffect(() => {
    if (isGuideDialogueOpen) {
      setNodeId('start');
    }
  }, [isGuideDialogueOpen]);

  if (!isGuideDialogueOpen) return null;

  const recommendedZodiac = recommendedZodiacId
    ? ZODIAC_PRODUCT_MAP[recommendedZodiacId]
    : null;

  const currentNode: DialogueNode =
    nodeId === 'start'
      ? {
          message: recommendedZodiac
            ? `Chào ${playerName}! Mình nhớ dấu hương bản mệnh của bạn là ${recommendedZodiac.symbol} ${recommendedZodiac.nameVi} (Nguyên tố ${recommendedZodiac.elementVi}). Hôm nay bạn muốn tiếp tục hành trình mùi hương theo hướng nào?`
            : `Chào ${playerName}! Cứ thoải mái dạo quanh kệ 48 tinh dầu nhé — nếu muốn, mình có thể trò chuyện vài câu để tìm ra bình hương 12 cung hợp bạn nhất!`,
          choices: [
            ...(recommendedZodiac
              ? [
                  {
                    label: `Pha ngay công thức ${recommendedZodiac.symbol} ${recommendedZodiac.nameVi}`,
                    action: 'apply_recommended_zodiac' as const,
                    highlight: true,
                  },
                ]
              : [
                  {
                    label: 'Tìm dấu hương 12 cung hợp gu với mình',
                    next:
                      discoveryStage === 'ask_space'
                        ? ('ask_space_guide' as const)
                        : ('ask_style_guide' as const),
                    highlight: true,
                  },
                ]),
            { label: 'Khám phá BST 12 Cung Hoàng Đạo Miyako', next: 'zodiac_story' },
            { label: 'Hướng dẫn pha bình tinh dầu tán hương', next: 'how_to_craft' },
            { label: 'Gợi ý công thức theo từng không gian', next: 'space_recipes' },
            { label: 'Cách chơi & di chuyển trong Studio', next: 'how_to_play' },
            { label: '🎁 Tặng Hướng dẫn viên một bình hương', action: 'gift' },
          ],
        }
      : DIALOGUE_NODES[nodeId];

  const handleChoice = (choice: DialogueChoice) => {
    soundEngine.playUiClick();

    if (choice.stylePick) {
      answerDiscoveryStyle(choice.stylePick);
      setNodeId('ask_space_guide');
      return;
    }
    if (choice.spacePick) {
      setGuideDialogueOpen(false);
      answerDiscoverySpace(choice.spacePick);
      return;
    }

    if (choice.action === 'gift') {
      openGiftPicker('guide');
      return;
    }
    if (choice.action === 'close') {
      setGuideDialogueOpen(false);
      return;
    }
    if (choice.action === 'open_onboarding') {
      setGuideDialogueOpen(false);
      openOnboarding();
      return;
    }
    if (choice.action === 'apply_recommended_zodiac' && recommendedZodiac) {
      setGuideDialogueOpen(false);
      applyZodiacPreset(recommendedZodiac.id, 'bench');
      return;
    }
    if (choice.action === 'go_shelf') {
      setGuideDialogueOpen(false);
      goToZone('shelf');
      return;
    }
    if (choice.action === 'go_bench') {
      setGuideDialogueOpen(false);
      goToZone('bench');
      return;
    }
    if (choice.action === 'go_challenge') {
      setGameMode('challenge');
      setMissionPanelTab('orders');
      setMissionPanelOpen(true);
      setGuideDialogueOpen(false);
      goToZone('bench');
      return;
    }
    if (choice.next) {
      setNodeId(choice.next);
    }
  };

  const meta = SPEAKER_META.guide;
  const close = () => {
    soundEngine.playUiClick();
    setGuideDialogueOpen(false);
  };

  return (
    <DialogueBox
      ariaLabel="Hội thoại cùng Hướng dẫn viên Miyako"
      speaker={{
        name: meta.nameVi,
        emoji: meta.emoji,
        accentHex: meta.accentHex,
        subtitle: 'Miyako Home Studio',
      }}
      text={currentNode.message}
      lineKey={`guide:${nodeId}`}
      choices={currentNode.choices}
      onChoose={(index) => handleChoice(currentNode.choices[index])}
      caption={<HeartRow npc="guide" />}
      onClose={close}
      onBack={
        nodeId !== 'start'
          ? () => {
              soundEngine.playUiClick();
              setNodeId('start');
            }
          : undefined
      }
    />
  );
}
