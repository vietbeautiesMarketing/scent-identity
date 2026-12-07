import { ExternalLink, FlaskConical, Heart, ShoppingBag, Wind, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { matchFormulaToZodiac } from '../../../data/zodiacCollection';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { buildOfficialCheckoutUrl } from '../../../utils/checkoutUrl';
import { FragranceWheelSVG } from '../workshop/FragranceWheelSVG';

export function ShowcaseInspectModal() {
  const inspectedDiffuserId = useWorkshopStore((s) => s.inspectedDiffuserId);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const claimedVoucher = useWorkshopStore((s) => s.claimedVoucher);
  const toggleLikeDiffuser = useWorkshopStore((s) => s.toggleLikeDiffuser);
  const cloneDiffuserFormula = useWorkshopStore((s) => s.cloneDiffuserFormula);

  const [sniffStep, setSniffStep] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    setSniffStep(0);
  }, [inspectedDiffuserId]);

  if (!inspectedDiffuserId) return null;

  const diffuser = showcaseItems.find((item) => item.id === inspectedDiffuserId);
  if (!diffuser) return null;

  const matchedZodiac = matchFormulaToZodiac(diffuser.drops, diffuser.evaluation.vibeVector);
  const checkoutUrl = buildOfficialCheckoutUrl({
    campaign: 'showcase_inspect',
    content: matchedZodiac.zodiac.id,
    voucherCode: claimedVoucher?.code,
    discountPercent: claimedVoucher?.discountPercent,
    scentName: diffuser.design.customName,
    baseUrl: matchedZodiac.zodiac.sourceUrl,
  });

  const handleSniff = () => {
    soundEngine.playSniffChime();
    setSniffStep(1);
    setTimeout(() => setSniffStep(2), 500);
    setTimeout(() => setSniffStep(3), 1000);
  };

  const layerNotes = (layer: 'top' | 'heart' | 'base') =>
    diffuser.drops
      .map((d) => SCENT_NOTE_MAP[d.noteId])
      .filter((n) => n && n.layer === layer);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-studio-ink/40 backdrop-blur-sm p-3 sm:p-4">
      <div className="relative w-full max-w-lg rounded-[28px] bg-white shadow-2xl border border-white p-5">
        <button
          type="button"
          onClick={() => openShowcaseInspect(null)}
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-studio-muted hover:text-studio-ink"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-3">
          <span className="rounded-full bg-orange-100 text-[#C2410C] px-2.5 py-0.5 text-[11px] font-extrabold">
            Tác phẩm của {diffuser.creatorName}
          </span>
          <span className="rounded-full bg-stone-100 text-studio-muted px-2.5 py-0.5 text-[11px] font-bold">
            {diffuser.design.reedCount} que tán hương
          </span>
        </div>

        <h3 className="text-xl font-extrabold text-studio-ink">{diffuser.design.customName}</h3>
        <p className="text-xs font-semibold text-studio-muted mt-0.5">
          {diffuser.evaluation.archetype.badgeEmoji} {diffuser.evaluation.archetype.titleVi} •{' '}
          {diffuser.evaluation.harmonyLabelVi}
        </p>

        <div className="mt-4 flex items-center gap-4 rounded-2xl bg-studio-cream p-3 border border-stone-200/70">
          <FragranceWheelSVG drops={diffuser.drops} size={130} interactive={false} />
          <div className="flex-1 space-y-1.5">
            {diffuser.drops.map((d) => {
              const note = SCENT_NOTE_MAP[d.noteId];
              if (!note) return null;
              return (
                <div
                  key={d.noteId}
                  className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-studio-ink"
                >
                  <span>
                    {note.emoji} {note.nameVi}
                  </span>
                  <span className="text-studio-muted">{d.drops} giọt</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sensory Sniff Reveal */}
        <div className="mt-3 rounded-2xl bg-orange-50/80 border border-orange-200/80 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold text-studio-ink">
              Cảm nhận tầng hương trên que mây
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
              Bấm <b>"Ngửi Thử"</b> để cảm nhận từng làn hương lan tỏa từ Tầng Đầu đến Tầng Cuối.
            </p>
          ) : (
            <div className="space-y-1 text-[11px]">
              {sniffStep >= 1 && (
                <p className="text-amber-800 font-semibold">
                  ✨ <b>Mở đầu (Top):</b>{' '}
                  {layerNotes('top').map((n) => n.nameVi).join(', ') || 'Thoáng dịu nhẹ'}
                </p>
              )}
              {sniffStep >= 2 && (
                <p className="text-pink-800 font-semibold">
                  🌸 <b>Tầng giữa (Heart):</b>{' '}
                  {layerNotes('heart').map((n) => n.nameVi).join(', ') || 'Chuyển tầng êm ái'}
                </p>
              )}
              {sniffStep >= 3 && (
                <p className="text-violet-800 font-semibold">
                  🪵 <b>Lắng đọng (Base):</b>{' '}
                  {layerNotes('base').map((n) => n.nameVi).join(', ') || 'Nhẹ nhàng thanh sạch'}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => toggleLikeDiffuser(diffuser.id)}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold border transition ${
              diffuser.likedByLocal
                ? 'bg-rose-50 border-rose-300 text-rose-600'
                : 'bg-white border-stone-200 text-studio-ink hover:bg-stone-50'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${diffuser.likedByLocal ? 'fill-rose-500 text-rose-500' : ''}`}
            />
            Thả tim ({diffuser.likes})
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => cloneDiffuserFormula(diffuser)}
              className="flex items-center gap-1.5 rounded-full bg-[#1C1626] text-white px-3.5 py-2 text-xs font-extrabold hover:bg-stone-800 transition"
            >
              <FlaskConical className="w-4 h-4" />
              Pha Thử
            </button>

            <a
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-4 py-2 text-xs font-black shadow-sm hover:brightness-105 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Mua Tại Web Chính
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
