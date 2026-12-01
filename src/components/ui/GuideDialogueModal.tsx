import { ContactShadows, useAnimations, useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { ArrowLeft, ChevronRight, X } from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { soundEngine } from '../../audio/soundEngine';
import { useWorkshopStore } from '../../store/useWorkshopStore';

const GUIDE_MODEL_URL = '/models/Mascot_Guide.glb';
useGLTF.preload(GUIDE_MODEL_URL);

type DialogueNodeId =
  | 'start'
  | 'how_to_play'
  | 'how_to_craft'
  | 'reed_guide'
  | 'space_recipes'
  | 'recipe_bedroom'
  | 'recipe_desk'
  | 'recipe_lobby'
  | 'scent_marketing';

type DialogueAction = 'go_shelf' | 'go_bench' | 'go_challenge' | 'close';

interface DialogueChoice {
  label: string;
  next?: DialogueNodeId;
  action?: DialogueAction;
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
      'Bạn dùng WASD hoặc click xuống sàn để di chuyển. Khi đứng gần Kệ Tinh Dầu, Bàn Pha Chế, Bàn Trưng Bày, ghế ngồi hay cửa ra vào, phím E sẽ hiện ngay bên cạnh để bạn tương tác. Gặp mình hoặc các bạn pha chế thì bấm F để trò chuyện nhé!',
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
};

function GuideModelStage({ isGreeting }: { isGreeting: boolean }) {
  const { scene, animations } = useGLTF(GUIDE_MODEL_URL);
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const { actions } = useAnimations(animations, groupRef);

  useEffect(() => {
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    });
  }, [clonedScene]);

  useEffect(() => {
    const targetName = isGreeting ? 'Guide_Wave' : 'Guide_Explain';
    const targetAction =
      actions[targetName] ?? actions['Guide_Idle'] ?? Object.values(actions)[0];

    for (const [name, action] of Object.entries(actions)) {
      if (action && name !== targetName && action.isRunning()) {
        action.fadeOut(0.18);
      }
    }

    if (targetAction) {
      targetAction.enabled = true;
      targetAction
        .reset()
        .setLoop(THREE.LoopRepeat, Infinity)
        .setEffectiveWeight(1)
        .setEffectiveTimeScale(1)
        .fadeIn(0.18)
        .play();
    }
  }, [actions, isGreeting]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 1.1) * 0.14;
  });

  return (
    <group ref={groupRef} position={[0, -0.78, 0]} scale={0.96}>
      <primitive object={clonedScene} />
    </group>
  );
}

function GuidePortrait3D({ isGreeting }: { isGreeting: boolean }) {
  return (
    <div
      className="relative min-h-[240px] md:min-h-[360px] w-full flex items-center justify-center border-b md:border-b-0 md:border-r border-orange-200/80"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 45%, #FFF8EE 0%, #FFE8CC 62%, #FBD6AC 100%)',
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.05, 3.05], fov: 35, near: 0.1, far: 25 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
        className="w-full h-full"
      >
        <ambientLight intensity={0.95} color="#FFFBF5" />
        <hemisphereLight args={['#FFFDF9', '#FDE6C4', 0.85]} />
        <directionalLight
          position={[2.4, 4.2, 3.8]}
          intensity={1.5}
          color="#FFF5E0"
          castShadow
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
        />
        <pointLight position={[-2.2, 1.8, -1.4]} intensity={2.0} color="#FDBA74" distance={7} />

        <Suspense fallback={null}>
          <GuideModelStage isGreeting={isGreeting} />
        </Suspense>

        <ContactShadows
          position={[0, -0.785, 0]}
          opacity={0.34}
          scale={2.2}
          blur={2.2}
          far={2}
          color="#7C2D12"
        />
      </Canvas>
    </div>
  );
}

export function GuideDialogueModal() {
  const isGuideDialogueOpen = useWorkshopStore((s) => s.isGuideDialogueOpen);
  const setGuideDialogueOpen = useWorkshopStore((s) => s.setGuideDialogueOpen);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const setGameMode = useWorkshopStore((s) => s.setGameMode);

  const [nodeId, setNodeId] = useState<DialogueNodeId>('start');

  useEffect(() => {
    if (isGuideDialogueOpen) {
      setNodeId('start');
    }
  }, [isGuideDialogueOpen]);

  if (!isGuideDialogueOpen) return null;

  const currentNode = DIALOGUE_NODES[nodeId];

  const handleChoice = (choice: DialogueChoice) => {
    soundEngine.playUiClick();

    if (choice.action === 'close') {
      setGuideDialogueOpen(false);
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
      setGuideDialogueOpen(false);
      goToZone('bench');
      return;
    }
    if (choice.next) {
      setNodeId(choice.next);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Hội thoại cùng Hướng dẫn viên Miyako"
      onClick={() => {
        soundEngine.playUiClick();
        setGuideDialogueOpen(false);
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/35 backdrop-blur-[3px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[780px] rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl grid grid-cols-1 md:grid-cols-[260px_1fr] overflow-hidden"
      >
        {/* Left Column: Live Animated 3D Mascot_Guide */}
        <GuidePortrait3D isGreeting={nodeId === 'start'} />

        {/* Right Column: Dialogue Header, Speech Text & Interactive Choices */}
        <div className="bg-[#FFFDF9] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#1C1626] px-3.5 py-1 border border-orange-400/40">
                <span className="w-2 h-2 rounded-full bg-[#FB923C]" />
                <span className="text-[11px] font-black uppercase tracking-wider text-white">
                  HƯỚNG DẪN VIÊN MIYAKO
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {nodeId !== 'start' && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setNodeId('start');
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-orange-50 hover:bg-orange-100 text-[#C2410C] px-2.5 py-1 text-[11px] font-extrabold transition"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    Menu
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setGuideDialogueOpen(false);
                  }}
                  aria-label="Đóng hội thoại"
                  className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-sm font-semibold text-[#1E1726] leading-relaxed">
              {currentNode.message}
            </p>
          </div>

          <div className="pt-3 border-t border-orange-100 grid grid-cols-1 gap-2">
            {currentNode.choices.map((choice) => (
              <button
                key={choice.label}
                type="button"
                onClick={() => handleChoice(choice)}
                className={`group flex items-center justify-between gap-2 text-left rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] font-extrabold border transition ${
                  choice.highlight
                    ? 'bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white border-orange-400 shadow-sm hover:brightness-105'
                    : 'bg-white hover:bg-orange-50/90 text-[#1E1726] border-stone-200/90 hover:border-orange-300'
                }`}
              >
                <span className="leading-snug">{choice.label}</span>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                    choice.highlight ? 'text-white' : 'text-[#F97316]'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
