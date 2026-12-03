import {
  ArrowLeft,
  ArrowRight,
  Dices,
  FlaskConical,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Store,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { WHEEL_SUBFAMILY_MAP } from '../../data/wheelConfig';
import { matchFormulaToZodiac } from '../../data/zodiacCollection';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import {
  BotanicalAccent,
  ReedCount,
  ReedStyle,
  VesselShape,
} from '../../types/fragrance';
import { FragranceWheelSVG } from './FragranceWheelSVG';
import { OilDropperBottleSVG } from './ShelfBrowserDrawer';

const REED_STYLE_OPTIONS: { id: ReedStyle; label: string }[] = [
  { id: 'natural_rattan', label: 'Que mây tự nhiên' },
  { id: 'black_fiber', label: 'Que sợi đen' },
  { id: 'wavy_art', label: 'Que uốn nghệ thuật' },
];

const REED_COUNTS: { count: ReedCount; label: string; room: string }[] = [
  { count: 3, label: '3 Que', room: 'Bàn học (Dịu nhẹ)' },
  { count: 5, label: '5 Que', room: 'Phòng ngủ (Cân bằng)' },
  { count: 7, label: '7 Que', room: 'Phòng khách (Tỏa mạnh)' },
];

const ACCENT_OPTIONS: { id: BotanicalAccent; label: string; emoji: string }[] = [
  { id: 'eucalyptus', label: 'Khuynh diệp', emoji: '🌿' },
  { id: 'sola_flower', label: 'Hoa Sola', emoji: '🌼' },
  { id: 'dried_orange', label: 'Cam khô', emoji: '🍊' },
  { id: 'bunny_tail', label: 'Đuôi thỏ', emoji: '🌾' },
  { id: 'none', label: 'Tối giản', emoji: '✨' },
];

function InteractiveMixingBeakerSVG({
  liquidColorHex,
  fillRatio,
  pouringColorHex,
  isStirring,
  isDragOver,
}: {
  liquidColorHex: string;
  fillRatio: number;
  pouringColorHex: string | null;
  isStirring: boolean;
  isDragOver: boolean;
}) {
  const hasLiquid = fillRatio > 0;
  const clampedRatio = hasLiquid ? Math.max(0.08, Math.min(0.9, fillRatio)) : 0;
  const liquidHeight = clampedRatio * 124;
  const liquidY = 208 - liquidHeight;

  return (
    <svg
      width="210"
      height="240"
      viewBox="0 0 210 240"
      fill="none"
      aria-label="Bình thủy tinh pha chế"
      className={`transition-transform duration-200 ${isDragOver ? 'scale-105' : ''}`}
    >
      {/* Pouring Tilted Bottle & Droplets */}
      {pouringColorHex && (
        <g>
          <g transform="translate(124, 6) rotate(-42)">
            <rect x="0" y="10" width="22" height="32" rx="5" fill={pouringColorHex} stroke="#1C1626" strokeWidth="1.5" />
            <rect x="6" y="0" width="10" height="10" rx="3" fill="#1C1626" />
          </g>
          <circle cx="105" cy="48" r="5" fill={pouringColorHex} className="animate-bounce" />
          <circle cx="101" cy="68" r="4" fill={pouringColorHex} opacity="0.85" />
          <circle cx="107" cy="88" r="3.5" fill={pouringColorHex} opacity="0.7" />
        </g>
      )}

      {/* Glass Mixing Rod When Stirring */}
      {isStirring && (
        <g>
          <line
            x1="126"
            y1="38"
            x2="92"
            y2="195"
            stroke="#94A3B8"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="96" cy="148" r="24" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 6" opacity="0.75" />
          <circle cx="112" cy="168" r="14" stroke="#FEF08A" strokeWidth="2" opacity="0.8" />
        </g>
      )}

      {/* Drop Target Halo */}
      {isDragOver && (
        <ellipse
          cx="105"
          cy="78"
          rx="52"
          ry="12"
          fill="#FFEDD5"
          stroke="#F97316"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
      )}

      {/* Soft Shadow Beneath Beaker */}
      <ellipse cx="105" cy="222" rx="64" ry="10" fill="#D6B08C" fillOpacity="0.32" />

      {/* Glass Beaker Outline */}
      <path
        d="M58 76 H152 L158 202 C158 212 148 218 136 218 H74 C62 218 52 212 52 202 Z"
        fill="#FFFFFF"
        fillOpacity="0.75"
        stroke={isDragOver ? '#F97316' : '#CBD5E1'}
        strokeWidth={isDragOver ? '3' : '2'}
      />

      {/* Inner Essential Oil Liquid */}
      <clipPath id="beakerClip">
        <path d="M56 80 H154 L154 202 C154 209 146 213 135 213 H75 C64 213 56 209 56 202 Z" />
      </clipPath>
      {hasLiquid && (
        <g clipPath="url(#beakerClip)">
          <rect
            x="52"
            y={liquidY}
            width="106"
            height={220 - liquidY}
            fill={liquidColorHex}
            fillOpacity="0.88"
          />
          <ellipse cx="105" cy={liquidY} rx="48" ry="6" fill="#FFFFFF" fillOpacity="0.35" />
        </g>
      )}

      {/* Beaker Rim */}
      <ellipse
        cx="105"
        cy="76"
        rx="47"
        ry="7"
        fill="#FFFDF9"
        fillOpacity="0.7"
        stroke={isDragOver ? '#F97316' : '#94A3B8'}
        strokeWidth="2"
      />

      {/* Measurement Ticks */}
      {[110, 134, 158, 182].map((ty) => (
        <line key={ty} x1="68" y1={ty} x2="80" y2={ty} stroke="#475569" strokeWidth="1.5" strokeOpacity="0.45" />
      ))}

      {/* Vertical Glass Specular Highlight */}
      <line x1="64" y1="92" x2="62" y2="196" stroke="#FFFFFF" strokeWidth="3.5" strokeOpacity="0.75" strokeLinecap="round" />
    </svg>
  );
}

function InteractiveDiffuserPreviewSVG({
  vesselShape,
  collarHex,
  liquidColorHex,
  reedStyle,
  reedCount,
  botanicalAccent,
  labelTitle,
  labelSubtitle,
  isDropTarget,
}: {
  vesselShape: VesselShape;
  collarHex: string;
  liquidColorHex: string;
  reedStyle: ReedStyle;
  reedCount: ReedCount;
  botanicalAccent: BotanicalAccent;
  labelTitle: string;
  labelSubtitle: string;
  isDropTarget: boolean;
}) {
  const reedColor = reedStyle === 'black_fiber' ? '#1E1B2E' : '#D7B384';
  const angles = Array.from({ length: reedCount }, (_, idx) => {
    const mid = (reedCount - 1) / 2;
    return (idx - mid) * 8;
  });

  return (
    <svg
      width="220"
      height="255"
      viewBox="0 0 220 255"
      fill="none"
      aria-label="Bình khuếch tán hoàn chỉnh"
      className={`transition-transform duration-200 ${isDropTarget ? 'scale-105' : ''}`}
    >
      <ellipse cx="110" cy="240" rx="64" ry="10" fill="#D6B08C" fillOpacity="0.32" />

      {/* Reed Sticks Fanned Out */}
      {angles.map((deg, idx) => (
        <g key={idx} transform={`rotate(${deg} 110 135)`}>
          {reedStyle === 'wavy_art' ? (
            <path
              d="M110 138 Q103 95 112 60 T108 16"
              stroke={reedColor}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <line
              x1="110"
              y1="138"
              x2="110"
              y2="16"
              stroke={reedColor}
              strokeWidth="4"
              strokeLinecap="round"
            />
          )}
        </g>
      ))}

      {/* Botanical Accent */}
      {botanicalAccent === 'sola_flower' && (
        <g transform="translate(132, 68)">
          <circle cx="0" cy="0" r="14" fill="#FFFDF9" stroke="#FDBA74" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="5" fill="#FDE68A" />
        </g>
      )}
      {botanicalAccent === 'eucalyptus' && (
        <g transform="translate(80, 72) rotate(-18)">
          <line x1="0" y1="45" x2="0" y2="-10" stroke="#15803D" strokeWidth="2.5" />
          <ellipse cx="-8" cy="18" rx="7" ry="4" fill="#86EFAC" />
          <ellipse cx="8" cy="6" rx="7" ry="4" fill="#4ADE80" />
          <ellipse cx="-6" cy="-4" rx="6" ry="3.5" fill="#86EFAC" />
        </g>
      )}
      {botanicalAccent === 'dried_orange' && (
        <g transform="translate(132, 88)">
          <circle cx="0" cy="0" r="13" fill="#FB923C" stroke="#C2410C" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="9" fill="#FED7AA" />
        </g>
      )}
      {botanicalAccent === 'bunny_tail' && (
        <g transform="translate(82, 66) rotate(-14)">
          <line x1="0" y1="50" x2="0" y2="0" stroke="#D7B384" strokeWidth="2" />
          <ellipse cx="0" cy="0" rx="6" ry="14" fill="#FEF3C7" stroke="#E7C99B" strokeWidth="1" />
        </g>
      )}

      {/* Drop Target Ring on Neck */}
      {isDropTarget && (
        <circle
          cx="110"
          cy="118"
          r="30"
          fill="#FFEDD5"
          fillOpacity="0.65"
          stroke="#F97316"
          strokeWidth="2.5"
          strokeDasharray="4 4"
        />
      )}

      {/* Vessel Shape */}
      {vesselShape === 'cube' ? (
        <>
          <rect x="58" y="132" width="104" height="98" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="64" y="156" width="92" height="68" rx="10" fill={liquidColorHex} fillOpacity="0.88" />
        </>
      ) : vesselShape === 'ceramic' ? (
        <>
          <path d="M74 132 H146 L158 218 C158 228 148 232 136 232 H84 C72 232 62 228 62 218 Z" fill="#FAF4EC" stroke="#E7D8C5" strokeWidth="2" />
          <path d="M66 196 H154 L158 218 C158 228 148 232 136 232 H84 C72 232 62 228 62 218 Z" fill={liquidColorHex} fillOpacity="0.85" />
        </>
      ) : (
        <>
          <path d="M84 128 H136 L156 154 V216 C156 226 146 232 134 232 H86 C74 232 64 226 64 216 V154 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="68" y="160" width="84" height="66" rx="12" fill={liquidColorHex} fillOpacity="0.86" />
          {vesselShape === 'ribbed' && (
            <g stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2">
              <line x1="82" y1="156" x2="82" y2="226" />
              <line x1="96" y1="156" x2="96" y2="226" />
              <line x1="124" y1="156" x2="124" y2="226" />
              <line x1="138" y1="156" x2="138" y2="226" />
            </g>
          )}
        </>
      )}

      {/* Collar Finish */}
      <rect x="90" y="114" width="40" height="18" rx="5" fill={collarHex} stroke="#94A3B8" strokeWidth="1.2" />

      {/* Front Miyako Paper Label */}
      <rect x="78" y="168" width="64" height="44" rx="6" fill="#FFFDF9" stroke="#E7E5E4" strokeWidth="1.2" />
      <text x="110" y="182" textAnchor="middle" fill="#F97316" fontSize="6.5" fontWeight="900">
        MIYAKO HOME
      </text>
      <text x="110" y="194" textAnchor="middle" fill="#1C1626" fontSize="7.5" fontWeight="800">
        {labelTitle.slice(0, 16)}
      </text>
      <text x="110" y="204" textAnchor="middle" fill="#78716C" fontSize="5.2" fontWeight="600">
        {labelSubtitle.slice(0, 22)}
      </text>
    </svg>
  );
}

export function CraftingBenchPanel() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const drops = useWorkshopStore((s) => s.drops);
  const pourDrop = useWorkshopStore((s) => s.pourDrop);
  const setNoteDrops = useWorkshopStore((s) => s.setNoteDrops);
  const resetPouredDrops = useWorkshopStore((s) => s.resetPouredDrops);
  const removeNoteFromTray = useWorkshopStore((s) => s.removeNoteFromTray);
  const design = useWorkshopStore((s) => s.design);
  const updateDesign = useWorkshopStore((s) => s.updateDesign);
  const randomizeDiffuserName = useWorkshopStore((s) => s.randomizeDiffuserName);
  const liveEvaluation = useWorkshopStore((s) => s.liveEvaluation);
  const completeDiffuserCreation = useWorkshopStore((s) => s.completeDiffuserCreation);

  const [tab, setTab] = useState<'blend' | 'vessel' | 'finish'>('blend');
  const [showBlotterReport, setShowBlotterReport] = useState(false);
  const [draggingBottleId, setDraggingBottleId] = useState<string | null>(null);
  const [isBeakerDragOver, setIsBeakerDragOver] = useState(false);
  const [pouringColorHex, setPouringColorHex] = useState<string | null>(null);
  const [pourToast, setPourToast] = useState<string | null>(null);
  const [isStirring, setIsStirring] = useState(false);
  const [hasStirred, setHasStirred] = useState(false);
  const [isDiffuserDropTarget, setIsDiffuserDropTarget] = useState(false);

  const pourTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pourTimerRef.current) window.clearTimeout(pourTimerRef.current);
    };
  }, []);

  if (activeZone !== 'bench') return null;

  const triggerPourAnimation = (noteId: string) => {
    const note = SCENT_NOTE_MAP[noteId];
    if (!note) return;
    pourDrop(noteId, 1);
    setHasStirred(false);
    setPouringColorHex(note.colorHex);
    setPourToast(`+1 giọt ${note.nameVi}`);
    if (pourTimerRef.current) window.clearTimeout(pourTimerRef.current);
    pourTimerRef.current = window.setTimeout(() => {
      setPouringColorHex(null);
      setPourToast(null);
    }, 650);
  };

  const handleStir = () => {
    soundEngine.playSniffChime();
    setIsStirring(true);
    setHasStirred(true);
    window.setTimeout(() => setIsStirring(false), 850);
  };

  const collarHex = '#D6B08C';

  const topNotes = drops
    .map((d) => SCENT_NOTE_MAP[d.noteId])
    .filter((n) => n && n.layer === 'top')
    .map((n) => n!.nameVi);
  const heartNotes = drops
    .map((d) => SCENT_NOTE_MAP[d.noteId])
    .filter((n) => n && n.layer === 'heart')
    .map((n) => n!.nameVi);
  const baseNotes = drops
    .map((d) => SCENT_NOTE_MAP[d.noteId])
    .filter((n) => n && n.layer === 'base')
    .map((n) => n!.nameVi);

  const zodiacMatch = matchFormulaToZodiac(drops, liveEvaluation.vibeVector);

  return (
    <div
      role="dialog"
      aria-label="Bàn pha chế tinh dầu tương tác Miyako Home"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1C1626]/45 p-2.5 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Banner */}
        <div className="bg-[#1C1626] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#FB923C]">
              BÀN PHA CHẾ TƯƠNG TÁC • QUY TRÌNH TEST HƯƠNG
            </h2>
            <p className="text-[10.5px] font-bold text-white/90 mt-0.5">
              Kéo lọ tinh dầu vào bình thủy tinh để rót từng giọt, khuấy đều và tự tay cắm que
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToZone('shelf')}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-[11px] font-extrabold text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Lấy thêm từ Kệ 48 Hương
            </button>
            <button
              type="button"
              onClick={() => goToZone('roam')}
              aria-label="Đóng Bàn Pha Chế"
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white hover:bg-white/25 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3-Step Studio Navigation */}
        <div className="px-5 py-2.5 bg-[#FAF6F0] border-b border-stone-200/80 grid grid-cols-3 gap-2">
          {[
            { id: 'blend' as const, label: '1. Rót & Khuấy Hương' },
            { id: 'vessel' as const, label: '2. Cắm Que & Decor' },
            { id: 'finish' as const, label: '3. Nhãn & Hoàn Tất' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setTab(item.id);
              }}
              className={`rounded-2xl py-2 text-xs font-extrabold transition ${
                tab === item.id
                  ? 'bg-[#1C1626] text-white shadow-sm'
                  : 'bg-white text-stone-600 border border-stone-200 hover:border-orange-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Two-Column Lab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-4">
          {/* LEFT: Tactile Lab Stage */}
          <div className="rounded-3xl bg-gradient-to-b from-[#FFF8EE] via-[#FFF3E3] to-[#FDEBD6] border border-orange-200/80 p-4 flex flex-col items-center justify-between gap-3">
            {tab === 'blend' && (
              <>
                <div className="w-full">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black uppercase tracking-wide text-[#9A5B25]">
                      Lọ tinh dầu trên khay ({drops.length}/3) — Kéo thả vào bình hoặc bấm vào lọ để nhỏ từng giọt
                    </span>
                  </div>

                  {drops.length === 0 ? (
                    <div className="rounded-2xl bg-white/90 border border-dashed border-orange-300 p-4 text-center">
                      <p className="text-xs font-bold text-stone-600">
                        Khay đang trống. Hãy sang Kệ Tinh Dầu kéo tối đa 3 lọ vào khay nhé!
                      </p>
                      <button
                        type="button"
                        onClick={() => goToZone('shelf')}
                        className="mt-2 rounded-full bg-[#F97316] text-white px-4 py-1.5 text-xs font-extrabold"
                      >
                        Mở Kệ 48 Tinh Dầu
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {drops.map((d) => {
                        const note = SCENT_NOTE_MAP[d.noteId];
                        if (!note) return null;
                        return (
                          <button
                            key={d.noteId}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', `pour:${d.noteId}`);
                              e.dataTransfer.effectAllowed = 'copy';
                              setDraggingBottleId(d.noteId);
                            }}
                            onDragEnd={() => {
                              setDraggingBottleId(null);
                              setIsBeakerDragOver(false);
                            }}
                            onClick={() => triggerPourAnimation(d.noteId)}
                            className="rounded-2xl bg-white border border-orange-200 hover:border-orange-400 p-2 flex flex-col items-center gap-1 shadow-sm active:scale-95 transition cursor-grab active:cursor-grabbing"
                          >
                            <OilDropperBottleSVG colorHex={note.colorHex} size={34} selected />
                            <span className="text-[10.5px] font-extrabold text-[#1E1726] truncate max-w-full">
                              {note.nameVi}
                            </span>
                            <span className="rounded-full bg-orange-100 text-[#C2410C] px-2 py-0.5 text-[9.5px] font-black">
                              {d.drops}/6 giọt (+1)
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Central Crystal Mixing Vessel (Drop Target!) */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                    if (!isBeakerDragOver) setIsBeakerDragOver(true);
                  }}
                  onDragLeave={() => setIsBeakerDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsBeakerDragOver(false);
                    const raw = e.dataTransfer.getData('text/plain');
                    const noteId = raw.startsWith('pour:')
                      ? raw.slice(5)
                      : draggingBottleId;
                    setDraggingBottleId(null);
                    if (noteId) triggerPourAnimation(noteId);
                  }}
                  className="relative flex flex-col items-center justify-center py-1"
                >
                  {pourToast && (
                    <span className="absolute -top-1 rounded-full bg-[#1C1626] text-white px-3 py-1 text-[11px] font-black shadow-md animate-bounce">
                      {pourToast}
                    </span>
                  )}

                  <InteractiveMixingBeakerSVG
                    liquidColorHex={liveEvaluation.blendedColorHex}
                    fillRatio={liveEvaluation.totalDrops / 18}
                    pouringColorHex={pouringColorHex}
                    isStirring={isStirring}
                    isDragOver={isBeakerDragOver}
                  />

                  <p className="text-[11px] font-extrabold text-[#7C4A21] text-center">
                    {liveEvaluation.totalDrops === 0
                      ? 'Bình đang trống (0 giọt) — kéo hoặc bấm lọ ở trên để tự nhỏ từng giọt!'
                      : `Tổng: ${liveEvaluation.totalDrops} giọt • ${
                          hasStirred ? 'Đã khuấy hòa quyện ✓' : 'Khuấy nhẹ để các tầng quyện vào nhau'
                        }`}
                  </p>
                </div>

                {/* Interactive Lab Actions: Stir + Blotter Dip + Reset */}
                <div className="w-full flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={liveEvaluation.totalDrops === 0}
                    onClick={handleStir}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white hover:bg-orange-50 border border-orange-300 py-2.5 px-3 text-xs font-extrabold text-[#C2410C] shadow-sm disabled:opacity-45 transition"
                  >
                    <Wand2 className="w-4 h-4" />
                    Khuấy Đều
                  </button>

                  <button
                    type="button"
                    disabled={liveEvaluation.totalDrops === 0}
                    onClick={() => {
                      soundEngine.playSniffChime();
                      setShowBlotterReport((v) => !v);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#1C1626] hover:brightness-110 py-2.5 px-3 text-xs font-extrabold text-white shadow-sm disabled:opacity-45 transition"
                  >
                    <FlaskConical className="w-4 h-4 text-[#FB923C]" />
                    {showBlotterReport ? 'Ẩn Que Test' : 'Test Que Giấy'}
                  </button>

                  {liveEvaluation.totalDrops > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setHasStirred(false);
                        setShowBlotterReport(false);
                        resetPouredDrops();
                      }}
                      title="Đổ bỏ bình để nhỏ giọt lại từ đầu"
                      className="inline-flex items-center justify-center gap-1 rounded-2xl bg-stone-100 hover:bg-stone-200 border border-stone-200 py-2.5 px-3 text-xs font-extrabold text-stone-700 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Đổ lại
                    </button>
                  )}
                </div>

                {showBlotterReport && (
                  <div className="w-full rounded-2xl bg-white border border-orange-200 p-3 space-y-1 text-[11px]">
                    <p className="font-black text-[#C2410C]">
                      Kết Quả Test Hương Trên Que Giấy:
                    </p>
                    <p>
                      <b>Tầng Đầu:</b> {topNotes.join(', ') || 'Chưa có'}
                    </p>
                    <p>
                      <b>Tầng Giữa:</b> {heartNotes.join(', ') || 'Chưa có'}
                    </p>
                    <p>
                      <b>Tầng Cuối:</b> {baseNotes.join(', ') || 'Chưa có'}
                    </p>
                    <p className="text-stone-600 pt-0.5">{liveEvaluation.perfumerTipVi}</p>
                  </div>
                )}
              </>
            )}

            {(tab === 'vessel' || tab === 'finish') && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'copy';
                  if (!isDiffuserDropTarget) setIsDiffuserDropTarget(true);
                }}
                onDragLeave={() => setIsDiffuserDropTarget(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDiffuserDropTarget(false);
                  const raw = e.dataTransfer.getData('text/plain');
                  if (raw.startsWith('reeds:')) {
                    const cnt = Number(raw.slice(6)) as ReedCount;
                    if (cnt === 3 || cnt === 5 || cnt === 7) {
                      updateDesign({ reedCount: cnt });
                    }
                  } else if (raw.startsWith('accent:')) {
                    updateDesign({ botanicalAccent: raw.slice(7) as BotanicalAccent });
                  }
                }}
                className="w-full flex-1 flex flex-col items-center justify-center gap-3 py-2"
              >
                <span className="rounded-full bg-white/90 border border-orange-200 px-3 py-1 text-[11px] font-extrabold text-[#9A5B25]">
                  {tab === 'vessel'
                    ? 'Kéo bó que hoặc nhánh hoa thả thẳng vào cổ bình bên dưới!'
                    : 'Xem trước bình khuếch tán & nhãn dán Miyako Home'}
                </span>

                <InteractiveDiffuserPreviewSVG
                  vesselShape={design.vesselShape}
                  collarHex={collarHex}
                  liquidColorHex={liveEvaluation.blendedColorHex}
                  reedStyle={design.reedStyle}
                  reedCount={design.reedCount}
                  botanicalAccent={design.botanicalAccent}
                  labelTitle={design.customName || liveEvaluation.archetype.titleVi}
                  labelSubtitle={design.tagline || 'MIYAKO HOME STUDIO'}
                  isDropTarget={isDiffuserDropTarget}
                />

                <div className="w-full rounded-2xl bg-white/90 border border-orange-200 p-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-black text-[#1E1726]">
                      {zodiacMatch.zodiac.symbol} Gần nhất với BST {zodiacMatch.zodiac.nameVi} ({zodiacMatch.matchPct}%)
                    </p>
                    <p className="text-[11px] text-stone-600">{liveEvaluation.recommendedRoomVi}</p>
                  </div>
                  <span className="rounded-full bg-orange-100 text-[#C2410C] px-2.5 py-1 text-[11px] font-black shrink-0">
                    {design.reedCount} Que
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Perfumer Controls & Live Metrics */}
          <div className="flex flex-col justify-between gap-3">
            {tab === 'blend' && (
              <div className="space-y-3">
                {/* Live Fragrance Wheel + Harmony */}
                <div className="rounded-2xl bg-[#FAF6F0] p-3 border border-stone-200 flex items-center gap-3">
                  <FragranceWheelSVG drops={drops} size={116} interactive={false} />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#C2410C]">
                        Độ Hòa Quyện
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-black text-[#1E1726] shadow-sm">
                        {liveEvaluation.harmonyScore}/100
                      </span>
                    </div>
                    <p className="text-xs font-black text-[#1E1726]">
                      {liveEvaluation.harmonyLabelVi}
                    </p>
                    <p className="text-[11px] text-stone-600 leading-snug">
                      {liveEvaluation.harmonyDescVi}
                    </p>
                  </div>
                </div>

                {/* Pyramid Balance */}
                <div className="rounded-2xl bg-white p-3 border border-stone-200 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-extrabold">
                    <span>Tháp Hương Khuếch Tán (3 Tầng)</span>
                    <span className="text-violet-700">{liveEvaluation.pyramidScore}/100</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden flex">
                    <div style={{ width: `${liveEvaluation.topPct}%` }} className="bg-amber-400" />
                    <div style={{ width: `${liveEvaluation.heartPct}%` }} className="bg-pink-400" />
                    <div style={{ width: `${liveEvaluation.basePct}%` }} className="bg-violet-500" />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-stone-500">
                    <span>Đầu: {liveEvaluation.topPct}%</span>
                    <span>Giữa: {liveEvaluation.heartPct}%</span>
                    <span>Cuối: {liveEvaluation.basePct}%</span>
                  </div>
                </div>

                {/* Precise Drop Adjusters */}
                <div className="space-y-2">
                  {drops.map((drop) => {
                    const note = SCENT_NOTE_MAP[drop.noteId];
                    if (!note) return null;
                    const subMeta = WHEEL_SUBFAMILY_MAP[note.subfamily];
                    return (
                      <div
                        key={drop.noteId}
                        className="rounded-2xl bg-white border border-stone-200 p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0"
                            style={{ backgroundColor: subMeta.pastelHex }}
                          >
                            {note.emoji}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#1E1726] truncate">
                              {note.nameVi}
                            </p>
                            <p className="text-[10px] font-bold text-stone-500">
                              {note.layer.toUpperCase()} • {drop.drops} giọt
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={drop.drops <= 0}
                            onClick={() => setNoteDrops(drop.noteId, drop.drops - 1)}
                            aria-label="Giảm 1 giọt"
                            className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 disabled:opacity-40 flex items-center justify-center text-stone-700"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-black">
                            {drop.drops}
                          </span>
                          <button
                            type="button"
                            disabled={drop.drops >= 6}
                            onClick={() => triggerPourAnimation(drop.noteId)}
                            aria-label="Rót thêm 1 giọt"
                            className="w-7 h-7 rounded-full bg-orange-100 hover:bg-orange-200 disabled:opacity-40 flex items-center justify-center text-[#C2410C]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeNoteFromTray(drop.noteId)}
                            aria-label={`Bỏ ${note.nameVi}`}
                            className="w-7 h-7 rounded-full bg-stone-100 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center text-stone-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'vessel' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#FAF6F0] border border-stone-200 p-3 text-xs text-stone-700">
                  <b className="text-[#1C1626]">Form bình chuẩn Miyako Home:</b> sử dụng dáng bình cố định của studio — bạn hãy tự chọn loại que, số que và nhánh hoa cắm kèm nhé!
                </div>

                <div>
                  <p className="text-xs font-extrabold text-studio-ink mb-1.5">
                    Loại que & Bó que cắm (kéo vào bình để cắm!)
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 mb-2">
                    {REED_STYLE_OPTIONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => updateDesign({ reedStyle: r.id })}
                        className={`rounded-xl px-2 py-2 text-[10.5px] font-bold border transition ${
                          design.reedStyle === r.id
                            ? 'bg-[#1C1626] text-white border-[#1C1626]'
                            : 'bg-white text-studio-ink border-stone-200'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {REED_COUNTS.map((rc) => (
                      <button
                        key={rc.count}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData('text/plain', `reeds:${rc.count}`)
                        }
                        onClick={() => updateDesign({ reedCount: rc.count })}
                        className={`rounded-2xl p-2 border text-center transition cursor-grab active:cursor-grabbing ${
                          design.reedCount === rc.count
                            ? 'bg-orange-50 border-orange-400 shadow-sm'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <p className="text-xs font-extrabold text-studio-ink">{rc.label}</p>
                        <p className="text-[9.5px] text-studio-muted leading-tight mt-0.5">
                          {rc.room}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-extrabold text-studio-ink mb-1.5">
                    Nhánh hoa & Decor cắm kèm (kéo vào bình!)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ACCENT_OPTIONS.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData('text/plain', `accent:${acc.id}`)
                        }
                        onClick={() => updateDesign({ botanicalAccent: acc.id })}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-bold border transition cursor-grab active:cursor-grabbing ${
                          design.botanicalAccent === acc.id
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                            : 'bg-white border-stone-200 text-studio-ink'
                        }`}
                      >
                        {acc.emoji} {acc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'finish' && (
              <div className="space-y-3">
                <div
                  className="rounded-2xl p-3.5 border border-orange-200"
                  style={{
                    backgroundColor: zodiacMatch.zodiac.pastelHex,
                  }}
                >
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#C2410C]">
                    Scent Identity Dự Kiến
                  </p>
                  <p className="text-sm font-black text-[#1E1726] mt-0.5">
                    {liveEvaluation.archetype.badgeEmoji} {liveEvaluation.archetype.titleVi}
                  </p>
                  <p className="text-[11px] text-stone-700 mt-1">
                    {liveEvaluation.scentThrowLabelVi} • {liveEvaluation.recommendedRoomVi}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-extrabold text-studio-ink">
                      Đặt tên cho bình tán hương
                    </label>
                    <button
                      type="button"
                      onClick={randomizeDiffuserName}
                      className="flex items-center gap-1 text-[11px] font-bold text-[#C2410C] hover:underline"
                    >
                      <Dices className="w-3.5 h-3.5" /> Gợi ý tên mới
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={36}
                    value={design.customName}
                    onChange={(e) => updateDesign({ customName: e.target.value })}
                    placeholder={liveEvaluation.archetype.titleVi}
                    className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-studio-ink focus:outline-none focus:ring-2 focus:ring-orange-300"
                  />
                </div>

                <div>
                  <label className="text-xs font-extrabold text-studio-ink block mb-1">
                    Thông điệp ngắn trên nhãn bình
                  </label>
                  <input
                    type="text"
                    maxLength={48}
                    value={design.tagline}
                    onChange={(e) => updateDesign({ tagline: e.target.value })}
                    placeholder="Hand-blended in Miyako Home Studio"
                    className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-600 focus:outline-none focus:ring-2 focus:ring-orange-300"
                  />
                </div>

                <div className="rounded-2xl bg-[#FAF6F0] border border-stone-200 p-3 flex items-center gap-2 text-xs text-stone-600">
                  <Store className="w-4 h-4 text-[#F97316] shrink-0" />
                  <span>
                    Bình sau khi hoàn tất sẽ được trưng bày ngay tại <b>Bàn Trưng Bày Chung</b> và đối chiếu với <b>BST 12 Cung Hoàng Đạo</b>.
                  </span>
                </div>
              </div>
            )}

            {/* Right Footer CTA */}
            <div className="pt-2 border-t border-stone-200 flex items-center gap-2">
              {tab !== 'finish' ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setTab(tab === 'blend' ? 'vessel' : 'finish');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1C1626] text-white py-3 text-xs font-extrabold hover:brightness-110 transition"
                >
                  {tab === 'blend' ? 'Tiếp: Cắm Que & Decor' : 'Tiếp: Dán Nhãn Hoàn Tất'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={completeDiffuserCreation}
                  disabled={liveEvaluation.totalDrops === 0}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white py-3 text-xs font-black shadow-md hover:brightness-105 disabled:opacity-50 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  {liveEvaluation.totalDrops === 0
                    ? 'Hãy nhỏ ít nhất 1 giọt ở Bước 1'
                    : 'Hoàn Tất & Đặt Lên Bàn Trưng Bày'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
