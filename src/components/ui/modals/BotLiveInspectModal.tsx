import { Eye, FlaskConical, Sparkles, Wind, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { evaluateBlend } from '../../../engine/fragranceEngine';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { ParticipantActivity } from '../../../types/participant';
import { FragranceWheelSVG } from '../workshop/FragranceWheelSVG';

const ACTIVITY_LABELS: Record<ParticipantActivity, { text: string; badge: string }> = {
  browsing_shelf: {
    text: 'Đang chọn tinh dầu trên kệ',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  crafting_diffuser: {
    text: 'Đang pha bình tán hương tại bàn',
    badge: 'bg-pink-100 text-pink-800',
  },
  admiring_showcase: {
    text: 'Đang ngắm Bàn Trưng Bày Chung',
    badge: 'bg-amber-100 text-amber-800',
  },
  roaming: {
    text: 'Đang bưng khay đi dạo studio',
    badge: 'bg-violet-100 text-violet-800',
  },
};

const VESSEL_LABELS = {
  apothecary: 'Bình Bầu Cổ Hẹp',
  ribbed: 'Khía Pha Lê',
  cube: 'Vuông Bo Góc',
  ceramic: 'Gốm Mờ Pastel',
};

const REED_STYLE_LABELS = {
  natural_rattan: 'Que mây tự nhiên',
  black_fiber: 'Que sợi đen',
  wavy_art: 'Que uốn nghệ thuật',
};

export function BotLiveInspectModal() {
  const inspectedBotId = useWorkshopStore((s) => s.inspectedBotId);
  const openBotInspect = useWorkshopStore((s) => s.openBotInspect);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const cloneBotCurrentMix = useWorkshopStore((s) => s.cloneBotCurrentMix);
  const bots = useWorkshopStore((s) => s.bots);

  const [sniffStep, setSniffStep] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    setSniffStep(0);
  }, [inspectedBotId]);

  if (!inspectedBotId) return null;

  const bot = bots.find((b) => b.id === inspectedBotId);
  if (!bot) return null;

  const drops = bot.heldNoteIds
    .filter((id) => Boolean(SCENT_NOTE_MAP[id]))
    .map((noteId, idx) => ({ noteId, drops: idx === 0 ? 3 : 2 }));

  const evaluation = evaluateBlend(drops, bot.activeDesign);
  const activityInfo = ACTIVITY_LABELS[bot.activity];

  const handleSniff = () => {
    soundEngine.playSniffChime();
    setSniffStep(1);
    setTimeout(() => setSniffStep(2), 450);
    setTimeout(() => setSniffStep(3), 900);
  };

  const layerNotes = (layer: 'top' | 'heart' | 'base') =>
    drops
      .map((d) => SCENT_NOTE_MAP[d.noteId])
      .filter((n) => n && n.layer === layer);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-studio-ink/40 backdrop-blur-sm p-3 sm:p-4">
      <div className="relative w-full max-w-lg rounded-[28px] bg-white shadow-2xl border border-white p-5">
        <button
          type="button"
          onClick={() => openBotInspect(null)}
          aria-label="Đóng cửa sổ xem Bot"
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-studio-muted hover:text-studio-ink"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-wrap items-center gap-2 mb-2.5 pr-8">
          <span className="rounded-full bg-studio-ink text-white px-2.5 py-0.5 text-[11px] font-extrabold flex items-center gap-1">
            <Eye className="w-3 h-3 text-[#FB923C]" />
            {bot.displayName}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${activityInfo.badge}`}
          >
            {activityInfo.text}
          </span>
        </div>

        <h3 className="text-lg font-extrabold text-studio-ink">
          Đang pha: {bot.activeDesign.customName || 'Công Thức Tinh Dầu Mới'}
        </h3>
        <p className="text-xs font-semibold text-studio-muted mt-0.5">
          {VESSEL_LABELS[bot.activeDesign.vesselShape]} •{' '}
          {bot.activeDesign.reedCount} {REED_STYLE_LABELS[bot.activeDesign.reedStyle]} •{' '}
          {evaluation.archetype.badgeEmoji} {evaluation.archetype.titleVi}
        </p>

        {/* Live Fragrance Wheel + Oils on Bot's Wooden Tray */}
        <div className="mt-3.5 flex items-center gap-4 rounded-2xl bg-studio-cream p-3 border border-stone-200/70">
          <FragranceWheelSVG drops={drops} size={126} interactive={false} />
          <div className="flex-1 space-y-1.5 min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#C2410C]">
              Lọ tinh dầu trên khay ({drops.length})
            </p>
            {drops.map((d) => {
              const note = SCENT_NOTE_MAP[d.noteId];
              if (!note) return null;
              return (
                <div
                  key={d.noteId}
                  className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-studio-ink"
                >
                  <span className="truncate">
                    {note.emoji} {note.nameVi}
                  </span>
                  <span className="text-[10px] font-extrabold text-studio-muted uppercase ml-2">
                    {note.layer}
                  </span>
                </div>
              );
            })}
            <p className="text-[10.5px] font-bold text-studio-muted pt-0.5">
              Hòa quyện: <span className="text-studio-ink">{evaluation.harmonyScore}/100</span>
            </p>
          </div>
        </div>

        {/* Sniff Test */}
        <div className="mt-3 rounded-2xl bg-orange-50/80 border border-orange-200/80 p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-extrabold text-studio-ink">
              Ngửi thử mùi {bot.displayName} đang phối
            </span>
            <button
              type="button"
              onClick={handleSniff}
              className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-3 py-1 text-[11px] font-extrabold shadow-sm hover:brightness-105 transition"
            >
              <Wind className="w-3.5 h-3.5" />
              Ngửi Thử
            </button>
          </div>

          {sniffStep === 0 ? (
            <p className="text-[11px] text-studio-muted">
              Bấm <b>"Ngửi Thử"</b> để cảm nhận 3 tầng hương đang tỏa từ khay pha chế của {bot.displayName}.
            </p>
          ) : (
            <div className="space-y-1 text-[11px]">
              {sniffStep >= 1 && (
                <p className="text-amber-800 font-semibold">
                  ✨ <b>Top:</b>{' '}
                  {layerNotes('top').map((n) => n.nameVi).join(', ') || 'Thoáng dịu nhẹ'}
                </p>
              )}
              {sniffStep >= 2 && (
                <p className="text-pink-800 font-semibold">
                  🌸 <b>Heart:</b>{' '}
                  {layerNotes('heart').map((n) => n.nameVi).join(', ') || 'Chuyển tầng êm ái'}
                </p>
              )}
              {sniffStep >= 3 && (
                <p className="text-violet-800 font-semibold">
                  🪵 <b>Base:</b>{' '}
                  {layerNotes('base').map((n) => n.nameVi).join(', ') || 'Nhẹ nhàng thanh sạch'}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {bot.latestDiffuserId ? (
            <button
              type="button"
              onClick={() => {
                const diffId = bot.latestDiffuserId!;
                openBotInspect(null);
                openShowcaseInspect(diffId);
              }}
              className="flex items-center gap-1.5 rounded-full bg-stone-100 hover:bg-stone-200 px-3.5 py-2 text-xs font-extrabold text-studio-ink transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Xem Bình Đã Trưng Bày
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => cloneBotCurrentMix(bot)}
            className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-4 py-2 text-xs font-extrabold shadow-md hover:brightness-105 transition"
          >
            <FlaskConical className="w-4 h-4" />
            Pha Thử Công Thức Này
          </button>
        </div>
      </div>
    </div>
  );
}
