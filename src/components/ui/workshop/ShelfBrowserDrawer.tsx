import {
  ArrowRight,
  Check,
  ExternalLink,
  GripVertical,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wind,
  X,
  Lock,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { SCENT_NOTE_MAP, SCENT_NOTES } from '../../../data/scentNotes';
import { MAIN_FAMILIES, WHEEL_SUBFAMILY_MAP } from '../../../data/wheelConfig';
import {
  getZodiacBadgesForNote,
  ZODIAC_COLLECTION,
  ZODIAC_ELEMENT_META,
  ZODIAC_PRODUCT_MAP,
  ZodiacElement,
} from '../../../data/zodiacCollection';
import { getFamilyUnlockChapter, getUnlockedFamilies } from '../../../engine/storyEngine';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { MainFamily, PyramidLayer, ScentNote } from '../../../types/fragrance';
import { buildOfficialCheckoutUrl } from '../../../utils/checkoutUrl';
import { getActiveStudioTutorialStep } from '../../../utils/studioTutorial';

const LAYER_LABELS: Record<PyramidLayer, { label: string; badge: string }> = {
  top: { label: 'Đầu (Top)', badge: 'bg-amber-100 text-amber-800' },
  heart: { label: 'Giữa (Heart)', badge: 'bg-pink-100 text-pink-800' },
  base: { label: 'Cuối (Base)', badge: 'bg-violet-100 text-violet-800' },
};

export function OilDropperBottleSVG({
  colorHex,
  size = 44,
  selected = false,
}: {
  colorHex: string;
  size?: number;
  selected?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size * 1.25}
      viewBox="0 0 44 56"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-sm"
    >
      {/* Rubber Dropper Bulb */}
      <rect x="17" y="2" width="10" height="10" rx="5" fill="#1C1626" />
      {/* Collar Ring */}
      <rect
        x="14"
        y="11"
        width="16"
        height="6"
        rx="2"
        fill={selected ? '#F97316' : '#E5B95C'}
      />
      {/* Bottle Shoulder */}
      <path d="M15 17 H29 L35 24 H9 Z" fill={colorHex} fillOpacity="0.45" stroke="#CBD5E1" strokeWidth="1" />
      {/* Glass Bottle Body */}
      <rect
        x="8"
        y="24"
        width="28"
        height="27"
        rx="6"
        fill="#FFFDF9"
        stroke={selected ? '#F97316' : '#CBD5E1'}
        strokeWidth={selected ? '2' : '1.2'}
      />
      {/* Oil Liquid Fill */}
      <rect x="10" y="30" width="24" height="19" rx="4" fill={colorHex} fillOpacity="0.88" />
      {/* Cream Minimal Label */}
      <rect x="12" y="33" width="20" height="11" rx="2" fill="#FFFDF9" fillOpacity="0.92" />
      <line x1="15" y1="37" x2="29" y2="37" stroke="#1C1626" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="17" y1="40.5" x2="27" y2="40.5" stroke="#FB923C" strokeWidth="1.2" strokeLinecap="round" />
      {/* Glass Highlight */}
      <line x1="12" y1="26" x2="12" y2="46" stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.65" strokeLinecap="round" />
    </svg>
  );
}

export function ShelfBrowserDrawer() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const drops = useWorkshopStore((s) => s.drops);
  const addNoteToTray = useWorkshopStore((s) => s.addNoteToTray);
  const removeNoteFromTray = useWorkshopStore((s) => s.removeNoteFromTray);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const storyProgress = useWorkshopStore((s) => s.storyProgress);
  const unlockedFamilies = useMemo(() => new Set(getUnlockedFamilies(storyProgress)), [storyProgress]);
  const selectedFamilyFilter = useWorkshopStore((s) => s.selectedFamilyFilter);
  const setFamilyFilter = useWorkshopStore((s) => s.setFamilyFilter);
  const selectedSubfamilyFilter = useWorkshopStore((s) => s.selectedSubfamilyFilter);
  const setSubfamilyFilter = useWorkshopStore((s) => s.setSubfamilyFilter);
  const selectedLayerFilter = useWorkshopStore((s) => s.selectedLayerFilter);
  const setLayerFilter = useWorkshopStore((s) => s.setLayerFilter);
  const setHoveredNoteId = useWorkshopStore((s) => s.setHoveredNoteId);
  const recommendedZodiacId = useWorkshopStore((s) => s.recommendedZodiacId);
  const applyZodiacPreset = useWorkshopStore((s) => s.applyZodiacPreset);
  const hasCompletedStudioTutorial = useWorkshopStore((s) => s.hasCompletedStudioTutorial);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const isOnboardingOpen = useWorkshopStore((s) => s.isOnboardingOpen);
  const isIdentityModalOpen = useWorkshopStore((s) => s.isIdentityModalOpen);
  const isVoucherPopupOpen = useWorkshopStore((s) => s.isVoucherPopupOpen);
  const isZodiacRevealOpen = useWorkshopStore((s) => s.isZodiacRevealOpen);
  const completedMissionIds = useWorkshopStore((s) => s.completedMissionIds);

  const [shelfMode, setShelfMode] = useState<'oils' | 'zodiac'>('oils');
  const [elementFilter, setElementFilter] = useState<ZodiacElement | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [draggingNoteId, setDraggingNoteId] = useState<string | null>(null);
  const [isTrayDragOver, setIsTrayDragOver] = useState(false);
  const [sniffNote, setSniffNote] = useState<ScentNote | null>(null);
  const [trayFullNotice, setTrayFullNotice] = useState(false);

  if (activeZone !== 'shelf') return null;

  const activeTutorialStep = getActiveStudioTutorialStep({
    hasCompletedStudioTutorial,
    gamePhase,
    sceneArea,
    isTransitioningArea,
    isOnboardingOpen,
    isIdentityModalOpen,
    isVoucherPopupOpen,
    isZodiacRevealOpen,
    dropsCount: drops.length,
    totalDrops: drops.reduce((sum, d) => sum + d.drops, 0),
    completedMissionIds,
  });

  const handleToggleTrayNote = (noteId: string) => {
    const isAlreadyOnTray = selectedIds.has(noteId);
    if (!isAlreadyOnTray && drops.length >= 3) {
      soundEngine.playUiClick();
      setTrayFullNotice(true);
      window.setTimeout(() => setTrayFullNotice(false), 2200);
      return;
    }
    setTrayFullNotice(false);
    toggleNoteOnTray(noteId);
  };

  const selectedIds = new Set(drops.map((d) => d.noteId));
  const cleanSearch = searchQuery.trim().toLowerCase();

  const filteredNotes = SCENT_NOTES.filter((note) => {
    if (selectedFamilyFilter !== 'all' && note.family !== selectedFamilyFilter) return false;
    if (selectedSubfamilyFilter && note.subfamily !== selectedSubfamilyFilter) return false;
    if (selectedLayerFilter !== 'all' && note.layer !== selectedLayerFilter) return false;
    if (cleanSearch) {
      const hay = `${note.nameVi} ${note.nameEn} ${note.keywordsVi.join(' ')} ${note.descriptionVi}`.toLowerCase();
      if (!hay.includes(cleanSearch)) return false;
    }
    return true;
  });

  const filteredZodiacs = ZODIAC_COLLECTION.filter((z) => {
    if (elementFilter !== 'all' && z.element !== elementFilter) return false;
    if (cleanSearch) {
      const hay = `${z.nameVi} ${z.nameEn} ${z.storyVi} ${z.authenticNotes.top.join(' ')} ${z.authenticNotes.heart.join(' ')} ${z.authenticNotes.base.join(' ')}`.toLowerCase();
      if (!hay.includes(cleanSearch)) return false;
    }
    return true;
  });

  const handleSelectFamilyTab = (fam: MainFamily | 'all') => {
    setShelfMode('oils');
    setFamilyFilter(fam);
  };

  return (
    <div
      role="dialog"
      aria-label="Thư viện 48 tinh dầu Miyako Home"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1C1626]/45 p-0 sm:p-5"
    >
      <div className="w-full max-w-5xl h-[100dvh] sm:h-auto sm:max-h-[92vh] rounded-none sm:rounded-[28px] bg-[#FFFDF9] border-0 sm:border-2 sm:border-orange-200/90 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="bg-[#1C1626] px-3.5 sm:px-5 py-2.5 sm:py-3.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#FB923C] truncate">
              THƯ VIỆN 48 TINH DẦU & BST 12 CUNG
            </h2>
            <p className="hidden sm:block text-[10.5px] font-bold text-white/90 mt-0.5">
              Kéo lọ tinh dầu thả xuống khay gỗ bên dưới hoặc bấm chọn trực tiếp (tối đa 3 lọ)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nốt hương, cung..."
                className="w-40 sm:w-52 rounded-full bg-white/10 border border-white/20 pl-8 pr-3 py-1.5 text-[11px] font-semibold text-white placeholder:text-white/50 outline-none focus:border-orange-400"
              />
            </div>

            <button
              type="button"
              onClick={() => goToZone('roam')}
              aria-label="Đóng Kệ Tinh Dầu"
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white hover:bg-white/25 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Navigation Tabs (4 Families × 12 + Zodiac Tab) */}
        <div className="px-3.5 sm:px-5 pt-2.5 sm:pt-3 pb-2 border-b border-stone-200/80 bg-[#FAF6F0] flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2">
          <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto gap-1.5 pb-0.5 sm:pb-0">
            <button
              type="button"
              onClick={() => handleSelectFamilyTab('all')}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition ${
                shelfMode === 'oils' && selectedFamilyFilter === 'all' && !selectedSubfamilyFilter
                  ? 'bg-[#1C1626] text-white border-[#1C1626]'
                  : 'bg-white text-studio-ink border-stone-200 hover:border-orange-300'
              }`}
            >
              Tất cả (48)
            </button>

            {MAIN_FAMILIES.map((fam) => {
              const active = shelfMode === 'oils' && selectedFamilyFilter === fam.id;
              const locked = !unlockedFamilies.has(fam.id);
              return (
                <button
                  key={fam.id}
                  type="button"
                  onClick={() => handleSelectFamilyTab(fam.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition ${
                    active
                      ? 'bg-[#1C1626] text-white border-[#1C1626]'
                      : 'bg-white text-studio-ink border-stone-200 hover:border-orange-300'
                  }`}
                >
                  {locked ? '🔒' : fam.emoji} {fam.labelVi} (12)
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShelfMode('zodiac');
              }}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition ${
                shelfMode === 'zodiac'
                  ? 'bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white border-orange-500 shadow-sm'
                  : 'bg-orange-50 text-[#C2410C] border-orange-200 hover:bg-orange-100'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              BST 12 Cung
            </button>
          </div>

          {shelfMode === 'oils' ? (
            <div className="flex items-center gap-1">
              {selectedSubfamilyFilter && (
                <button
                  type="button"
                  onClick={() => setSubfamilyFilter(null)}
                  className="rounded-full bg-pink-100 text-pink-700 px-2.5 py-1 text-[10.5px] font-extrabold"
                >
                  {WHEEL_SUBFAMILY_MAP[selectedSubfamilyFilter].labelVi} ✕
                </button>
              )}
              {(['all', 'top', 'heart', 'base'] as const).map((layer) => (
                <button
                  key={layer}
                  type="button"
                  onClick={() => setLayerFilter(layer)}
                  className={`rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold transition ${
                    selectedLayerFilter === layer
                      ? 'bg-orange-500 text-white'
                      : 'bg-white text-stone-600 border border-stone-200'
                  }`}
                >
                  {layer === 'all' ? 'Mọi tầng' : LAYER_LABELS[layer].label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: 'Tất cả 12 Cung' },
                  { id: 'fire', label: '🔥 Lửa' },
                  { id: 'earth', label: '🌿 Đất' },
                  { id: 'air', label: '🌬️ Khí' },
                  { id: 'water', label: '💧 Nước' },
                ] as const
              ).map((el) => (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setElementFilter(el.id);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[10.5px] font-extrabold border transition ${
                    elementFilter === el.id
                      ? 'bg-[#1C1626] text-white border-[#1C1626]'
                      : 'bg-white text-stone-700 border-stone-200'
                  }`}
                >
                  {el.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Scrollable Shelf Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-16 bg-[#FFFDF9]">
          {shelfMode === 'oils' ? (
            filteredNotes.length === 0 ? (
              <div className="py-12 text-center text-sm font-bold text-stone-500">
                Không tìm thấy tinh dầu nào khớp bộ lọc — thử đổi từ khóa hoặc chọn "Tất cả (48)" nhé!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredNotes.map((note, idx) => {
                  const isSelected = selectedIds.has(note.id);
                  const layerInfo = LAYER_LABELS[note.layer];
                  const subMeta = WHEEL_SUBFAMILY_MAP[note.subfamily];
                  const zodiacBadges = getZodiacBadgesForNote(note.id);
                  const isLocked = !isSelected && !unlockedFamilies.has(note.family);

                  return (
                    <div
                      key={note.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', note.id);
                        e.dataTransfer.effectAllowed = 'copy';
                        setDraggingNoteId(note.id);
                      }}
                      onDragEnd={() => {
                        setDraggingNoteId(null);
                        setIsTrayDragOver(false);
                      }}
                      onMouseEnter={() => setHoveredNoteId(note.id)}
                      onMouseLeave={() => setHoveredNoteId(null)}
                      className={`group relative hover:z-30 focus-within:z-30 rounded-2xl p-3 border-2 transition cursor-grab active:cursor-grabbing flex items-center gap-2.5 ${
                        isSelected
                          ? 'bg-orange-50/90 border-orange-400 shadow-sm'
                          : isLocked
                            ? 'bg-stone-50 border-stone-200/90 opacity-70'
                            : 'bg-white border-stone-200/90 hover:border-orange-300'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <OilDropperBottleSVG
                          colorHex={note.colorHex}
                          size={42}
                          selected={isSelected}
                        />
                        <GripVertical className="w-3.5 h-3.5 text-stone-300 group-hover:text-orange-400" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <p className="text-xs font-black text-[#1E1726] leading-tight truncate">
                              {note.emoji} {note.nameVi}
                            </p>
                            <p className="text-[10px] font-bold text-stone-500 truncate mt-0.5">
                              {subMeta.labelVi}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${layerInfo.badge}`}
                          >
                            {note.layer.toUpperCase()}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playSniffChime();
                              setSniffNote(note);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-stone-100 hover:bg-stone-200 px-2.5 py-1 text-[10px] font-extrabold text-stone-700 transition"
                          >
                            <Wind className="w-3 h-3 text-sky-500" />
                            Ngửi thử
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleTrayNote(note.id)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                              isSelected
                                ? 'bg-[#F97316] text-white'
                                : isLocked
                                  ? 'bg-stone-200 text-stone-500'
                                  : 'bg-[#1C1626] text-white hover:bg-orange-600'
                            }`}
                          >
                            {isLocked ? (
                              <>
                                <Lock className="w-3 h-3" />
                                Mở ở Chương {getFamilyUnlockChapter(note.family)}
                              </>
                            ) : isSelected ? (
                              <>
                                <Check className="w-3 h-3" />
                                Trên khay
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                Lấy vào khay
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Hover Description Popover */}
                      <div
                        className={`pointer-events-none absolute left-0 right-0 z-30 rounded-2xl bg-[#1C1626] text-white p-3 shadow-xl border border-orange-400/30 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 ${
                          idx < 3 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                        }`}
                      >
                        <p className="text-[11px] font-semibold text-white/95 leading-relaxed">
                          {note.descriptionVi}
                        </p>
                        {zodiacBadges.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {zodiacBadges.slice(0, 3).map((zb) => (
                              <span
                                key={zb.id}
                                className="rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold text-amber-200"
                              >
                                {zb.symbol} {zb.nameVi}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredZodiacs.map((z, idx) => {
                const isRec = recommendedZodiacId === z.id;
                const elMeta = ZODIAC_ELEMENT_META[z.element];
                return (
                  <div
                    key={z.id}
                    className={`group relative hover:z-30 focus-within:z-30 rounded-3xl p-4 border-2 space-y-3 transition ${
                      isRec
                        ? 'bg-orange-50/90 border-orange-400 shadow-sm'
                        : 'bg-white border-stone-200/90 hover:border-orange-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0"
                          style={{ backgroundColor: z.pastelHex }}
                        >
                          {z.symbol}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-[#1E1726] truncate">
                            Tinh Dầu {z.nameVi} ({z.nameEn})
                          </h3>
                          <p className="text-[10.5px] font-bold text-stone-500 truncate">
                            {z.dateRangeVi} • {z.taglineVi}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${elMeta.badgeClass}`}
                        >
                          {z.elementVi}
                        </span>
                        {isRec && (
                          <span className="rounded-full bg-[#F97316] text-white px-2 py-0.5 text-[9.5px] font-extrabold">
                            Hợp gu bạn
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-bold text-stone-500">
                        {z.priceRangeVi}
                      </span>
                      <button
                        type="button"
                        onClick={() => applyZodiacPreset(z.id, 'bench')}
                        className="rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:brightness-105 transition"
                      >
                        Nạp công thức cung này →
                      </button>
                    </div>

                    {/* Hover Description Popover */}
                    <div
                      className={`pointer-events-none absolute left-0 right-0 z-30 rounded-2xl bg-[#1C1626] text-white p-3.5 shadow-xl border border-orange-400/30 space-y-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 ${
                        idx < 2 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                      }`}
                    >
                      <p className="text-[11.5px] text-white/95 leading-relaxed">{z.storyVi}</p>
                      <div className="rounded-xl bg-white/10 px-2.5 py-2 space-y-1 text-[10.5px]">
                        <p>
                          <b className="text-amber-300">Hương đầu:</b>{' '}
                          {z.authenticNotes.top.join(', ')}
                        </p>
                        <p>
                          <b className="text-pink-300">Hương giữa:</b>{' '}
                          {z.authenticNotes.heart.join(', ')}
                        </p>
                        <p>
                          <b className="text-violet-300">Hương cuối:</b>{' '}
                          {z.authenticNotes.base.join(', ')}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Sniff Feedback Strip */}
        {sniffNote && (
          <div className="px-4 sm:px-5 py-2 bg-sky-50 border-t border-sky-200 flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-sky-950">
              <span className="mr-1.5">👃 Đang ngửi thử <b>{sniffNote.emoji} {sniffNote.nameVi}</b>:</span>
              {sniffNote.descriptionVi}
            </p>
            <button
              type="button"
              onClick={() => setSniffNote(null)}
              className="text-[11px] font-extrabold text-sky-700 hover:underline shrink-0"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Interactive Oak Wooden Tasting Tray (Drag & Drop Target!) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (!isTrayDragOver) setIsTrayDragOver(true);
          }}
          onDragLeave={() => setIsTrayDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsTrayDragOver(false);
            const droppedId = e.dataTransfer.getData('text/plain') || draggingNoteId;
            setDraggingNoteId(null);
            if (droppedId) addNoteToTray(droppedId);
          }}
          className={`px-4 sm:px-5 py-3.5 border-t-2 transition flex flex-col md:flex-row items-center justify-between gap-3 ${
            isTrayDragOver
              ? 'bg-orange-100 border-orange-400'
              : 'bg-[#F5E8D5] border-[#DEC4A1]'
          }`}
        >
          <div className="w-full md:flex-1">
            {activeTutorialStep?.id === 'pick_oils' && (
              <div className="mb-2 rounded-xl bg-[#1C1626] text-white px-3 py-1.5 text-[11px] font-bold flex items-center gap-1.5 tutorial-glow-ring">
                <Sparkles className="w-3.5 h-3.5 text-[#FB923C] shrink-0" />
                <span>{activeTutorialStep.panelHintVi}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-black uppercase tracking-wide text-[#7C4A21]">
                {trayFullNotice
                  ? 'Khay đã đủ 3/3 lọ — bỏ bớt 1 lọ để đổi mùi!'
                  : isTrayDragOver
                    ? '✨ Thả lọ tinh dầu vào khay gỗ ngay!'
                    : `Khay Gỗ Đựng Tinh Dầu (${drops.length}/3 Lọ)`}
              </span>
              {shelfMode === 'zodiac' && (
                <a
                  href={buildOfficialCheckoutUrl({
                    campaign: 'shelf_zodiac',
                    content: recommendedZodiacId || 'collection',
                    baseUrl: recommendedZodiacId
                      ? ZODIAC_PRODUCT_MAP[recommendedZodiacId]?.sourceUrl
                      : undefined,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#C2410C] hover:underline shrink-0"
                >
                  Trang BST Miyako
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const drop = drops[slotIdx];
                const note = drop ? SCENT_NOTE_MAP[drop.noteId] : null;

                if (!drop || !note) {
                  return (
                    <div
                      key={slotIdx}
                      className={`h-16 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center px-1 transition ${
                        isTrayDragOver
                          ? 'border-orange-500 bg-white text-[#C2410C] animate-pulse'
                          : activeTutorialStep?.id === 'pick_oils' && slotIdx === drops.length
                            ? 'tutorial-glow-ring border-orange-400 bg-white text-[#C2410C]'
                            : 'border-[#C9A87E] bg-[#FAF0E1]/80 text-[#9A744B]'
                      }`}
                    >
                      <span className="text-[10px] font-extrabold">Ô {slotIdx + 1}</span>
                      <span className="text-[9.5px] font-semibold hidden sm:inline">
                        Kéo lọ vào đây
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={note.id}
                    className="h-16 rounded-2xl bg-white border border-orange-200 px-2 py-1.5 flex items-center gap-1.5 shadow-sm"
                  >
                    <OilDropperBottleSVG colorHex={note.colorHex} size={26} selected />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10.5px] font-extrabold text-[#1E1726] truncate">
                        {note.nameVi}
                      </p>
                      <p className="text-[9.5px] font-bold text-[#C2410C]">
                        {drop.drops > 0 ? `${drop.drops} giọt` : 'Chưa nhỏ giọt'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeNoteFromTray(note.id)}
                      aria-label={`Bỏ ${note.nameVi}`}
                      className="w-5 h-5 rounded-full bg-stone-100 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center text-stone-500 shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="w-full md:w-auto flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              disabled={drops.length === 0}
              onClick={() => goToZone('bench')}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-5 py-2.5 sm:py-3 text-xs font-black text-white shadow-md hover:brightness-105 disabled:opacity-45 transition whitespace-nowrap ${
                activeTutorialStep?.id === 'pour_oils' ? 'tutorial-glow-ring' : ''
              }`}
            >
              {drops.length === 0 ? 'Chọn ít nhất 1 lọ hương' : 'Vào Bàn Pha Chế'}
              {drops.length > 0 && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
