import { ContactShadows, useAnimations, useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { ArrowLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { soundEngine } from '../../../audio/soundEngine';
import { CourtyardMascotId, useWorkshopStore } from '../../../store/useWorkshopStore';
import { BotCatModel } from '../../scene/characters/BotCat3D';
import { MomoShibaModel } from '../../scene/courtyard/MomoShibaDog3D';

const CHI_NHA_MODEL_URL = '/models/miyako-mascot.glb';
const HOANG_MODEL_URL = '/models/Mascot_Guide.glb';
const MOMO_SON_TUNG_VIDEO_URL =
  'https://www.tiktok.com/@miyako_mkt/video/7657849250339917064';

useGLTF.preload(CHI_NHA_MODEL_URL);
useGLTF.preload(HOANG_MODEL_URL);

type MascotNodeId =
  | 'start'
  | 'chi_nha_koi'
  | 'chi_nha_garden'
  | 'chi_nha_scent'
  | 'hoang_truck'
  | 'hoang_bags'
  | 'hoang_scent'
  | 'momo_sontung'
  | 'momo_pillow'
  | 'chi_nhi_chair'
  | 'chi_nhi_studio'
  | 'chi_nhi_bot'
  | 'bot_factory'
  | 'bot_lap';

interface MascotDialogueChoice {
  label: string;
  next?: MascotNodeId;
  action?: 'close' | 'enter_studio';
  externalUrl?: string;
  highlight?: boolean;
}

interface MascotDialogueNode {
  message: string;
  choices: MascotDialogueChoice[];
}

function getDialogueForMascot(
  mascotId: CourtyardMascotId,
  nodeId: MascotNodeId,
  playerName: string
): MascotDialogueNode {
  if (mascotId === 'chi_nha') {
    const nodes: Partial<Record<MascotNodeId, MascotDialogueNode>> = {
      start: {
        message: `Chào ${playerName}! Chị là Nhã, người trông coi khu vườn Miyako Home này. Chị đang cho mấy bé cá Koi ăn bữa tối — em muốn nghe chuyện gì về khu vườn tụi mình nào?`,
        choices: [
          { label: 'Trong hồ có những bé cá Koi nào vậy chị?', next: 'chi_nha_koi' },
          { label: 'Buổi tối ở khu vườn có gì thú vị nhất ạ?', next: 'chi_nha_garden' },
          { label: 'Chị Nhã thích mùi tinh dầu nào của Miyako nhất?', next: 'chi_nha_scent' },
          { label: 'Vào trong Studio pha tinh dầu cùng mọi người!', action: 'enter_studio', highlight: true },
        ],
      },
      chi_nha_koi: {
        message:
          'Hồ có 6 bé Koi đủ sắc màu đấy em: Kohaku cam trắng, Yamabuki vàng óng, bé Tancho có chấm đỏ ngay đỉnh đầu, rồi Showa, Sanke và Hi Utsuri nữa! Tụi nhỏ háo ăn lắm, vừa thấy chị ra sàn gỗ là bu lại đớp mồi rồi lại thong thả bơi khắp hồ.',
        choices: [
          { label: 'Chị hay cho cá ăn vào lúc nào?', next: 'chi_nha_garden' },
          { label: 'Hỏi chuyện khác với chị Nhã', next: 'start' },
          { label: 'Tạm biệt chị Nhã nhé!', action: 'close', highlight: true },
        ],
      },
      chi_nha_garden: {
        message:
          'Chị thích nhất tầm tối lên đèn ở sân vườn! Ánh đèn lồng soi xuống mặt nước hồ cá, còn chú mèo cam hay lững thững đi tuần quanh lối đá sỏi. Thỉnh thoảng chị cho cá ăn xong lại vào Studio nghỉ một chút rồi ra ngắm vườn tiếp.',
        choices: [
          { label: 'Mấy bé cá Koi có dạn người không chị?', next: 'chi_nha_koi' },
          { label: 'Mùi hương nào hợp với không gian hồ cá này?', next: 'chi_nha_scent' },
          { label: 'Quay lại nói chuyện tiếp', next: 'start' },
        ],
      },
      chi_nha_scent: {
        message:
          'Chị mê nhất sự dịu nhẹ của Trà Trắng kết hợp Hoa Sen hoặc Oải Hương! Đứng bên hồ nước nghe tiếng gió mà thoang thoảng mùi trà thanh mát thì bao nhiêu mệt mỏi tan biến hết luôn. Lát em vào Studio nhớ thử phối tầng hương này nha!',
        choices: [
          { label: 'Vào Studio thử phối mùi ngay!', action: 'enter_studio', highlight: true },
          { label: 'Hỏi thêm về khu vườn của chị', next: 'start' },
          { label: 'Cảm ơn chị Nhã nhiều ạ!', action: 'close' },
        ],
      },
    };
    return nodes[nodeId] ?? nodes.start!;
  }

  if (mascotId === 'chi_nhi') {
    const chiNhiNodes: Partial<Record<MascotNodeId, MascotDialogueNode>> = {
      start: {
        message: `Chào ${playerName} nhé! Chị là Nhi, lúc rảnh chị hay ra chiếc ghế xích đu mây đen bên hồ cá Koi này ngồi đung đưa hóng gió cho thư giãn. Có bé mèo Bột cứ thấy chị ngồi lên ghế là nhảy tót lên đùi nằm cho chị vuốt ve luôn đó ✨`,
        choices: [
          { label: 'Bé mèo Bột hay nằm trên đùi chị dễ thương quá!', next: 'chi_nhi_bot' },
          { label: 'Ghế xích đu này ngồi có êm không chị Nhi?', next: 'chi_nhi_chair' },
          { label: 'Khi vào trong Studio chị thường làm gì thế?', next: 'chi_nhi_studio' },
          { label: 'Vào Studio pha chế tinh dầu thử ngay!', action: 'enter_studio', highlight: true },
          { label: 'Để chị Nhi ngồi chill với Bột nhé!', action: 'close' },
        ],
      },
      chi_nhi_bot: {
        message:
          'Bột là mèo cưng của chị đó — bé lông trắng muốt, hai mảng tóc mái cam bổ luống ngay trán nhìn cưng xỉu! Sắp tới Bột chuẩn bị vào xí nghiệp đi làm kiếm tiền nuôi chị Nhi, nên tranh thủ lúc còn ở nhà chị phải vuốt ve cưng chiều bé suốt luôn 🐾',
        choices: [
          { label: 'Ghế xích đu này ngồi có êm không chị Nhi?', next: 'chi_nhi_chair' },
          { label: 'Quay lại menu chính', next: 'start' },
          { label: 'Chúc hai chị em thật vui nhé!', action: 'close', highlight: true },
        ],
      },
      chi_nhi_chair: {
        message:
          'Êm lắm luôn! Chiếc ghế xích đu hình quả trứng đan mây đen này đung đưa lên xuống nhẹ nhàng, ngồi đây nghe tiếng nước hồ cá Koi ngay bên cạnh với ngửi hương hoa vườn Miyako là quên hết mệt mỏi. Lát nữa lúc chị vào Studio thì bạn cũng có thể bấm E ngồi thử lên ghế đó nha!',
        choices: [
          { label: 'Kể thêm về bé mèo Bột đi chị!', next: 'chi_nhi_bot' },
          { label: 'Trong Studio chị hay phụ việc gì vậy?', next: 'chi_nhi_studio' },
          { label: 'Quay lại hỏi chuyện khác', next: 'start' },
          { label: 'Cảm ơn chị Nhi nha!', action: 'close', highlight: true },
        ],
      },
      chi_nhi_studio: {
        message:
          'Mỗi lần đứng dậy vào Studio là chị phụ kiểm tra các nốt hương hoa cỏ nhẹ nhàng như Trà Trắng, Ngọc Lan Tây với Hoa Nhài, nghỉ ngơi uống ly trà mát rồi lại thong thả đi ra vườn ngồi hít thở không khí trong lành tiếp!',
        choices: [
          { label: 'Vào Studio khám phá các nốt hương cùng chị!', action: 'enter_studio', highlight: true },
          { label: 'Quay lại menu chính', next: 'start' },
          { label: 'Chúc chị Nhi thư giãn vui vẻ!', action: 'close' },
        ],
      },
    };
    return chiNhiNodes[nodeId] ?? chiNhiNodes.start!;
  }

  if (mascotId === 'bot') {
    const botNodes: Partial<Record<MascotNodeId, MascotDialogueNode>> = {
      start: {
        message: `Meo~ Chào ${playerName}! Mình là Bột — mèo cưng của chị Nhi đây! Mấy hôm nữa mình chuẩn bị xách cặp vào xí nghiệp đi làm kiếm tiền nuôi chị Nhi rồi, nên giờ cứ thấy chị Nhi ngồi lên ghế xích đu là phải chạy tới nằm gọn trên đùi cho chị vuốt ve nạp năng lượng đã 🐱`,
        choices: [
          { label: 'Ồ! Bé Bột sắp vào xí nghiệp đi làm việc gì thế?', next: 'bot_factory', highlight: true },
          { label: 'Nằm trên đùi chị Nhi ngồi xích đu thích lắm ha?', next: 'bot_lap' },
          { label: 'Gãi cằm Bột rồi chúc Bột đi làm thật ngầu nha!', action: 'close' },
        ],
      },
      bot_factory: {
        message:
          'Bột sắp nhận ca đứng dây chuyền kiểm tra mùi hương & đóng gói hộp tinh dầu siêu tốc ở xí nghiệp! Lương tháng đầu lĩnh xong là Bột mua ngay pate thượng hạng với trà sữa trân châu nuôi chị Nhi ngồi ghế xích đu chill cả ngày luôn 💪🐾',
        choices: [
          { label: 'Sao Bột mê nằm lên đùi chị Nhi vậy?', next: 'bot_lap' },
          { label: 'Quay lại hỏi chuyện Bột', next: 'start' },
          { label: 'Chúc bé Bột công nhân gương mẫu sớm phát tài nha!', action: 'close', highlight: true },
        ],
      },
      bot_lap: {
        message:
          'Thích mê luôn meo~ Ghế xích đu đung đưa lên xuống êm ru, lại được bàn tay chị Nhi vuốt nhẹ từ hai mảng tóc mái cam trên trán xuống tận chiếc đuôi cam dài, Bột chỉ biết híp mắt gừ gừ ngủ quên trời đất thôi 💤',
        choices: [
          { label: 'Nghe kể về kế hoạch đi làm xí nghiệp của Bột!', next: 'bot_factory' },
          { label: 'Quay lại menu chính', next: 'start' },
          { label: 'Để Bột nằm cuộn tròn chill tiếp nhé!', action: 'close' },
        ],
      },
    };
    return botNodes[nodeId] ?? botNodes.start!;
  }

  if (mascotId === 'momo') {
    const momoNodes: Partial<Record<MascotNodeId, MascotDialogueNode>> = {
      start: {
        message: `Gâu gâu! Chào ${playerName}! Đây là Mo Mo — chú chó Shiba Inu siêu quấn người của Miyako Home! Bật mí nè: Mo Mo cực kỳ nổi tiếng ở đây vì từng có dịp gặp gỡ trực tiếp Sơn Tùng M-TP đó nha ✨`,
        choices: [
          {
            label: '🎬 Xem video Mo Mo gặp Sơn Tùng M-TP trên TikTok',
            externalUrl: MOMO_SON_TUNG_VIDEO_URL,
            highlight: true,
          },
          { label: 'Kể thêm về lần Mo Mo gặp Sơn Tùng M-TP đi!', next: 'momo_sontung' },
          { label: 'Chiếc gối hoa vịt vàng Mo Mo hay đeo ngủ là gì vậy?', next: 'momo_pillow' },
          { label: 'Xoa đầu Mo Mo rồi đi dạo vườn tiếp nhé!', action: 'close' },
        ],
      },
      momo_sontung: {
        message:
          'Lúc đó Mo Mo lắc đuôi rối rít luôn! Khoảnh khắc chú Shiba vàng ươm của nhà Miyako đứng cạnh Sơn Tùng M-TP đã được quay lại thành kỷ niệm để đời trên kênh TikTok chính thức của Miyako Home đó!',
        choices: [
          {
            label: '🎬 Mở ngay video TikTok Mo Mo & Sơn Tùng M-TP',
            externalUrl: MOMO_SON_TUNG_VIDEO_URL,
            highlight: true,
          },
          { label: 'Xem chiếc gối ngủ vịt vàng của Mo Mo', next: 'momo_pillow' },
          { label: 'Quay lại menu giới thiệu Mo Mo', next: 'start' },
        ],
      },
      momo_pillow: {
        message:
          'Đây là chiếc gối cổ hình bông hoa 7 cánh in họa tiết vịt vàng siêu cưng của Mo Mo! Cứ đi tuần quanh sân vườn một lúc là chú lại ra trước cửa Studio nằm cuộn tròn, đeo chiếc gối vịt vàng êm ái để ngủ một giấc ngon lành 💤',
        choices: [
          {
            label: '🎬 Xem video Mo Mo gặp Sơn Tùng M-TP',
            externalUrl: MOMO_SON_TUNG_VIDEO_URL,
            highlight: true,
          },
          { label: 'Quay lại menu chính', next: 'start' },
          { label: 'Chúc Mo Mo ngủ ngon nhé!', action: 'close' },
        ],
      },
    };
    return momoNodes[nodeId] ?? momoNodes.start!;
  }

  const hoangNodes: Partial<Record<MascotNodeId, MascotDialogueNode>> = {
    start: {
      message: `Ê chào ${playerName}! Mình là Hoàng, phụ trách giao các đơn tinh dầu của Miyako Home. Tranh thủ lúc mình đang chuyển mấy túi quà cam lên chiếc bán tải kia, bạn muốn hỏi gì không?`,
      choices: [
        { label: 'Chiếc bán tải cam kia chở gì mà nhìn ngầu thế?', next: 'hoang_truck' },
        { label: 'Trong mấy túi giấy màu cam Hoàng cầm có gì vậy?', next: 'hoang_bags' },
        { label: 'Đi giao hàng suốt ngày, Hoàng thích mùi nào nhất?', next: 'hoang_scent' },
        { label: 'Để Hoàng xếp nốt hàng lên xe nhé!', action: 'close', highlight: true },
      ],
    },
    hoang_truck: {
      message:
        'Em bán tải màu cam dán chữ đỏ Miyako Home là bạn đồng hành của mình đó! Cứ xếp đủ 6 túi quà gọn gàng lên thùng là mình chạy qua khu phố giao cho khách, giao xong lại lùi xe ngay ngắn về đúng vỉa hè này để lấy mẻ mới.',
      choices: [
        { label: 'Mấy túi hàng cam bên trong đóng gói gì thế?', next: 'hoang_bags' },
        { label: 'Quay lại menu hỏi Hoàng', next: 'start' },
        { label: 'Chúc Hoàng lái xe an toàn nha!', action: 'close', highlight: true },
      ],
    },
    hoang_bags: {
      message:
        'Mỗi túi giấy cam là một bộ bình khuếch tán que mây pha theo gu riêng hoặc thuộc BST 12 Cung Hoàng Đạo của khách đặt đó! Hàng vừa đóng gói trong Studio là mình bưng từng túi từ cửa ra xếp ngay ngắn lên xe để giữ chai lọ luôn đẹp nhất.',
      choices: [
        { label: 'Hoàng hay giao mùi nào đắt khách nhất?', next: 'hoang_scent' },
        { label: 'Vào trong Studio tự tay pha thử một bình!', action: 'enter_studio', highlight: true },
        { label: 'Quay lại hỏi chuyện khác', next: 'start' },
      ],
    },
    hoang_scent: {
      message:
        'Dân chạy xe giao hàng như mình chuộng nhất Cam Bergamot tươi tỉnh đầu ngày phối với Gỗ Tuyết Tùng cho khoang lái luôn sạch thơm, dễ tập trung! Còn khách spa với quán cà phê thì đặt nhiều mùi Trà Trắng và Hổ Phách lắm.',
      choices: [
        { label: 'Vào Studio pha ngay công thức đó!', action: 'enter_studio', highlight: true },
        { label: 'Quay lại menu chính', next: 'start' },
        { label: 'Hẹn gặp lại Hoàng nhé!', action: 'close' },
      ],
    },
  };
  return hoangNodes[nodeId] ?? hoangNodes.start!;
}

function MascotStage3D({
  mascotId,
  isGreeting,
}: {
  mascotId: CourtyardMascotId;
  isGreeting: boolean;
}) {
  const modelUrl = mascotId === 'chi_nha' ? CHI_NHA_MODEL_URL : HOANG_MODEL_URL;
  const { scene, animations } = useGLTF(modelUrl);
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const { actions } = useAnimations(animations, groupRef);

  useEffect(() => {
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
    });
  }, [clonedScene]);

  useEffect(() => {
    const preferredNames =
      mascotId === 'chi_nha'
        ? ['Idle', 'Walk']
        : isGreeting
          ? ['Guide_Wave', 'Guide_Idle']
          : ['Guide_Explain', 'Guide_Idle'];

    const targetName =
      preferredNames.find((name) => Boolean(actions[name])) ?? Object.keys(actions)[0];
    const targetAction = targetName ? actions[targetName] : undefined;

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
  }, [actions, mascotId, isGreeting]);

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

function MomoPortraitStage({ isSleeping }: { isSleeping: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = 0.42 + Math.sin(state.clock.elapsedTime * 1.05) * 0.16;
  });

  return (
    <group ref={groupRef} position={[0, -0.46, 0]}>
      <MomoShibaModel isSleeping={isSleeping} isWalking={false} scale={1.55} />
    </group>
  );
}

function BotPortraitStage({ isCurled }: { isCurled: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = 0.36 + Math.sin(state.clock.elapsedTime * 1.05) * 0.18;
  });

  return (
    <group ref={groupRef} position={[0, -0.34, 0]} scale={2.45}>
      <BotCatModel isWalking={false} isCurled={isCurled} isPurring />
    </group>
  );
}

function MascotPortrait3D({
  mascotId,
  isGreeting,
  nodeId,
}: {
  mascotId: CourtyardMascotId;
  isGreeting: boolean;
  nodeId: MascotNodeId;
}) {
  const bgGradient =
    mascotId === 'chi_nha'
      ? 'radial-gradient(circle at 50% 45%, #F0FDFB 0%, #D5F3EE 62%, #B4E5DE 100%)'
      : mascotId === 'chi_nhi'
        ? 'radial-gradient(circle at 50% 45%, #F8FAFC 0%, #E2E8F0 62%, #CBD5E1 100%)'
        : mascotId === 'bot'
          ? 'radial-gradient(circle at 50% 45%, #FFFDF9 0%, #FFEBD4 62%, #FBD3AC 100%)'
          : mascotId === 'momo'
            ? 'radial-gradient(circle at 50% 45%, #FFFDF2 0%, #FEF0BA 62%, #FDE07E 100%)'
            : 'radial-gradient(circle at 50% 45%, #FFF8EE 0%, #FFE4C2 62%, #FDCF9B 100%)';

  const isPetCanvas = mascotId === 'momo' || mascotId === 'bot';

  return (
    <div
      className="relative h-[190px] sm:h-[240px] md:h-auto md:min-h-[360px] w-full flex items-center justify-center border-b md:border-b-0 md:border-r border-orange-200/80"
      style={{ backgroundImage: bgGradient }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          position: isPetCanvas ? [0, 0.2, 2.25] : [0, 0.05, 3.05],
          fov: 35,
          near: 0.1,
          far: 25,
        }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
        className="w-full h-full"
      >
        <ambientLight intensity={0.95} color="#FFFBF5" />
        <hemisphereLight args={['#FFFDF9', '#FDE6C4', 0.85]} />
        <directionalLight position={[2.4, 4.2, 3.8]} intensity={1.5} color="#FFF5E0" />
        <pointLight position={[-2.2, 1.8, -1.4]} intensity={2.0} color="#FDBA74" distance={7} />

        <Suspense fallback={null}>
          {mascotId === 'momo' ? (
            <MomoPortraitStage isSleeping={nodeId === 'momo_pillow'} />
          ) : mascotId === 'bot' ? (
            <BotPortraitStage isCurled={nodeId === 'bot_lap'} />
          ) : (
            <MascotStage3D mascotId={mascotId} isGreeting={isGreeting} />
          )}
        </Suspense>

        <ContactShadows
          position={[0, isPetCanvas ? -0.47 : -0.785, 0]}
          opacity={0.34}
          scale={2.2}
          blur={2.2}
          far={2}
          resolution={256}
          frames={1}
          color="#7C2D12"
        />
      </Canvas>
    </div>
  );
}

export function CourtyardMascotDialogueModal() {
  const activeMascot = useWorkshopStore((s) => s.activeCourtyardMascotDialogue);
  const openCourtyardMascotDialogue = useWorkshopStore(
    (s) => s.openCourtyardMascotDialogue
  );
  const enterStudioInterior = useWorkshopStore((s) => s.enterStudioInterior);
  const playerName = useWorkshopStore((s) => s.playerName);

  const [nodeId, setNodeId] = useState<MascotNodeId>('start');

  useEffect(() => {
    if (activeMascot) {
      setNodeId('start');
    }
  }, [activeMascot]);

  if (!activeMascot) return null;

  const badgeTitle =
    activeMascot === 'chi_nha'
      ? 'CHỊ NHÃ • CHĂM SÓC HỒ CÁ KOI'
      : activeMascot === 'chi_nhi'
        ? 'CHỊ NHI • THƯ GIÃN BÊN HỒ CÁ KOI'
        : activeMascot === 'bot'
          ? 'BỘT • MÈO CƯNG SẮP ĐI LÀM XÍ NGHIỆP'
          : activeMascot === 'momo'
            ? 'MO MO • CHÚ CHÓ SHIBA MIYAKO HOME'
            : 'HOÀNG • GIAO HÀNG MIYAKO HOME';

  const currentNode = getDialogueForMascot(activeMascot, nodeId, playerName);

  const handleChoice = (choice: MascotDialogueChoice) => {
    soundEngine.playUiClick();
    if (choice.externalUrl) {
      window.open(choice.externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (choice.action === 'close') {
      openCourtyardMascotDialogue(null);
      return;
    }
    if (choice.action === 'enter_studio') {
      openCourtyardMascotDialogue(null);
      enterStudioInterior();
      return;
    }
    if (choice.next) {
      if (activeMascot === 'momo') {
        soundEngine.playDogBark();
      } else if (activeMascot === 'bot') {
        soundEngine.playCatMeow();
      }
      setNodeId(choice.next);
    }
  };

  return (
    <div
      role="dialog"
      aria-label={`Trò chuyện cùng ${
        activeMascot === 'chi_nha'
          ? 'Chị Nhã'
          : activeMascot === 'chi_nhi'
            ? 'Chị Nhi'
            : activeMascot === 'bot'
              ? 'Bột'
              : activeMascot === 'momo'
                ? 'Mo Mo'
                : 'Hoàng'
      }`}
      onClick={() => {
        soundEngine.playUiClick();
        openCourtyardMascotDialogue(null);
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/35 backdrop-blur-[3px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[780px] max-h-[90dvh] overflow-y-auto rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl grid grid-cols-1 md:grid-cols-[260px_1fr]"
      >
        <MascotPortrait3D
          mascotId={activeMascot}
          isGreeting={nodeId === 'start'}
          nodeId={nodeId}
        />

        <div className="bg-[#FFFDF9] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#1C1626] px-3.5 py-1 border border-orange-400/40">
                <span className="w-2 h-2 rounded-full bg-[#FB923C]" />
                <span className="text-[11px] font-black uppercase tracking-wider text-white">
                  {badgeTitle}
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
                    openCourtyardMascotDialogue(null);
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
                {choice.externalUrl ? (
                  <ExternalLink
                    className={`w-4 h-4 shrink-0 ${
                      choice.highlight ? 'text-white' : 'text-[#F97316]'
                    }`}
                  />
                ) : (
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                      choice.highlight ? 'text-white' : 'text-[#F97316]'
                    }`}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
