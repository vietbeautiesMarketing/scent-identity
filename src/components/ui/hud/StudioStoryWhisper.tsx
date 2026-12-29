import { ArrowRight, Compass, ExternalLink, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import {
  recommendZodiacForProfile,
  VISITOR_SPACE_OPTIONS,
  VISITOR_STYLE_OPTIONS,
  ZODIAC_ELEMENT_META,
  ZODIAC_PRODUCT_MAP,
  ZodiacId,
} from '../../../data/zodiacCollection';
import {
  isDirect50Zodiac,
  OFFICIAL_VOUCHER_CODE_50_PERCENT,
} from '../../../data/vouchers';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { buildOfficialCheckoutUrl } from '../../../utils/checkoutUrl';
import { useMobileTouchMode } from './MobileTouchControls';
import { useVisibleTutorialStep } from './StudioTutorialBanner';

export function StudioStoryWhisper() {
  const isTouchMode = useMobileTouchMode();
  // Below lg the tutorial banner sits at the top too, so the card goes under it.
  const whisperTop =
    useVisibleTutorialStep() !== null
      ? 'top-[196px] lg:top-[60px]'
      : 'top-[118px] sm:top-[60px]';
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const hasCompletedOnboarding = useWorkshopStore((s) => s.hasCompletedOnboarding);
  const isOnboardingOpen = useWorkshopStore((s) => s.isOnboardingOpen);
  const isGuideDialogueOpen = useWorkshopStore((s) => s.isGuideDialogueOpen);
  const isIdentityModalOpen = useWorkshopStore((s) => s.isIdentityModalOpen);
  const discoveryStage = useWorkshopStore((s) => s.discoveryStage);
  const isWhisperDismissed = useWorkshopStore((s) => s.isWhisperDismissed);
  const isZodiacRevealOpen = useWorkshopStore((s) => s.isZodiacRevealOpen);
  const visitorProfile = useWorkshopStore((s) => s.visitorProfile);
  const recommendedZodiacId = useWorkshopStore((s) => s.recommendedZodiacId);
  const claimedVoucher = useWorkshopStore((s) => s.claimedVoucher);
  const playerName = useWorkshopStore((s) => s.playerName);

  const answerDiscoveryStyle = useWorkshopStore((s) => s.answerDiscoveryStyle);
  const answerDiscoverySpace = useWorkshopStore((s) => s.answerDiscoverySpace);
  const dismissWhisper = useWorkshopStore((s) => s.dismissWhisper);
  const setZodiacRevealOpen = useWorkshopStore((s) => s.setZodiacRevealOpen);
  const applyZodiacPreset = useWorkshopStore((s) => s.applyZodiacPreset);
  const completeOnboarding = useWorkshopStore((s) => s.completeOnboarding);
  const openOnboarding = useWorkshopStore((s) => s.openOnboarding);

  const [selectedCandidateId, setSelectedCandidateId] = useState<ZodiacId | null>(null);
  const autoDismissedMobileRef = useRef(false);

  useEffect(() => {
    if (isTouchMode && hasCompletedOnboarding && !autoDismissedMobileRef.current) {
      autoDismissedMobileRef.current = true;
      if (discoveryStage === 'ask_style' || discoveryStage === 'ask_space') {
        dismissWhisper();
      }
    }
  }, [isTouchMode, hasCompletedOnboarding, discoveryStage, dismissWhisper]);

  useEffect(() => {
    if (isZodiacRevealOpen) {
      setSelectedCandidateId(recommendedZodiacId);
    }
  }, [isZodiacRevealOpen, recommendedZodiacId]);

  if (!hasCompletedOnboarding || isOnboardingOpen || isGuideDialogueOpen || isIdentityModalOpen) {
    return null;
  }

  // Step 3 Reveal Modal (triggered after answering Step 2 in-game or from TopHUD pill)
  if (isZodiacRevealOpen && visitorProfile) {
    const rec = recommendZodiacForProfile(visitorProfile);
    const activeZodiac = selectedCandidateId
      ? ZODIAC_PRODUCT_MAP[selectedCandidateId]
      : rec.primary;
    const elMeta = ZODIAC_ELEMENT_META[activeZodiac.element];
    const candidates = [rec.primary, ...rec.alternatives];

    return (
      <div
        role="dialog"
        aria-label="Dấu hương bản mệnh 12 cung hoàng đạo"
        onClick={() => setZodiacRevealOpen(false)}
        className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/45 p-3 sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-orange-100">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] px-3 py-1 text-[10.5px] font-black uppercase tracking-wider text-white">
              <Sparkles className="w-3 h-3 text-[#FB923C]" />
              DẤU HƯƠNG BẢN MỆNH • MIYAKO HOME
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setZodiacRevealOpen(false);
              }}
              aria-label="Đóng gợi ý cung hoàng đạo"
              className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h2 className="text-lg font-black text-[#1E1726]">
              Gợi Ý Dành Riêng Cho {playerName}
            </h2>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              {rec.personalizedStoryVi}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {candidates.map((cand, idx) => {
              const active = activeZodiac.id === cand.id;
              return (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setSelectedCandidateId(cand.id);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold border transition ${
                    active
                      ? 'bg-[#1C1626] text-white border-[#1C1626]'
                      : 'bg-white text-[#1E1726] border-stone-200 hover:border-orange-300'
                  }`}
                >
                  {cand.symbol} {cand.nameVi} {idx === 0 ? '★ Hợp nhất' : ''}
                </button>
              );
            })}
          </div>

          <div
            className="rounded-3xl border border-orange-200 p-4 space-y-3"
            style={{ backgroundColor: activeZodiac.pastelHex }}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{activeZodiac.symbol}</span>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-[#1E1726]">
                    Tinh Dầu Khuếch Tán {activeZodiac.nameVi} ({activeZodiac.nameEn})
                  </h3>
                  <p className="text-[11px] font-bold text-stone-600">
                    {activeZodiac.dateRangeVi} • {activeZodiac.taglineVi}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-extrabold ${elMeta.badgeClass}`}
              >
                {elMeta.labelVi}
              </span>
            </div>

            <p className="text-xs sm:text-[13px] text-[#1E1726] leading-relaxed bg-white rounded-2xl p-3">
              {activeZodiac.storyVi}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { title: 'Hương Đầu (Top)', items: activeZodiac.authenticNotes.top },
                { title: 'Hương Giữa (Heart)', items: activeZodiac.authenticNotes.heart },
                { title: 'Hương Cuối (Base)', items: activeZodiac.authenticNotes.base },
              ].map((tier) => (
                <div key={tier.title} className="rounded-2xl bg-white p-2.5">
                  <p className="text-[10px] font-black uppercase text-[#C2410C]">{tier.title}</p>
                  <p className="text-[11.5px] font-bold text-[#1E1726] mt-0.5 leading-snug">
                    {tier.items.join(', ')}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#1E1726]">
              <span>🏠 {activeZodiac.idealSpaceVi}</span>
              <span>💎 Giá tham khảo: {activeZodiac.priceRangeVi}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-orange-50 border border-orange-200 px-3.5 py-2.5 flex items-start gap-2">
            <Compass className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
            <p className="text-[11.5px] font-semibold text-[#1E1726] leading-snug">
              <b>Định hướng lối chơi:</b> {rec.recommendedPlaystyleVi}
            </p>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openOnboarding}
                className="rounded-full bg-stone-100 hover:bg-stone-200 px-3.5 py-2 text-[11px] font-extrabold text-stone-700 transition"
              >
                Đổi thông tin
              </button>
              <a
                href={buildOfficialCheckoutUrl({
                  campaign: 'zodiac_reveal',
                  content: activeZodiac.id,
                  voucherCode: isDirect50Zodiac(activeZodiac.id)
                    ? OFFICIAL_VOUCHER_CODE_50_PERCENT
                    : claimedVoucher?.code,
                  voucherTerm: isDirect50Zodiac(activeZodiac.id)
                    ? 'voucher_50pct'
                    : claimedVoucher?.utmTerm,
                  scentName: activeZodiac.nameVi,
                  baseUrl: activeZodiac.sourceUrl,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-white border border-stone-200 hover:border-orange-300 px-3 py-2 text-[11px] font-extrabold text-stone-700 transition"
              >
                BST Gốc
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => completeOnboarding(visitorProfile, 'browse_shelf', activeZodiac.id)}
                className="rounded-full bg-white border border-orange-300 hover:bg-orange-50 px-3.5 py-2 text-xs font-extrabold text-[#C2410C] transition"
              >
                Mở Kệ 48 Hương
              </button>
              <button
                type="button"
                onClick={() => applyZodiacPreset(activeZodiac.id, 'bench')}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-4 py-2 text-xs font-extrabold text-white shadow-md hover:brightness-105 transition"
              >
                Pha ngay {activeZodiac.nameVi}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // In-game progressive Step 2 Whispers (only while roaming inside Studio)
  if (activeZone !== 'roam' || isWhisperDismissed) return null;

  if (discoveryStage === 'ask_style') {
    return (
      <div className={`pointer-events-auto fixed ${whisperTop} inset-x-4 mx-auto sm:inset-x-auto sm:right-4 z-30 w-auto sm:w-[340px] max-w-[340px] rounded-2xl bg-[#FFFDF9] border border-orange-200/90 shadow-lg p-3.5 space-y-2.5`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#C2410C]">
              <Sparkles className="w-3 h-3 text-[#F97316]" />
              Gợi ý Miyako • 1/2
            </span>
            <p className="text-[13px] font-extrabold text-[#1E1726] leading-snug mt-0.5">
              Gu mùi nào hợp với {playerName}?
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              dismissWhisper();
            }}
            aria-label="Ẩn gợi ý"
            className="w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {VISITOR_STYLE_OPTIONS.map((opt, idx) => {
            const isFullWidth = idx === VISITOR_STYLE_OPTIONS.length - 1;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => answerDiscoveryStyle(opt.id)}
                className={`rounded-xl bg-white hover:bg-orange-50 border border-stone-200 hover:border-orange-300 px-2.5 py-2 text-[11px] font-extrabold text-[#1E1726] flex items-center gap-1.5 transition ${
                  isFullWidth ? 'col-span-2 justify-center' : 'justify-start'
                }`}
              >
                <span className="shrink-0">{opt.emoji}</span>
                <span className="truncate">{opt.labelVi}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (discoveryStage === 'ask_space') {
    return (
      <div className={`pointer-events-auto fixed ${whisperTop} inset-x-4 mx-auto sm:inset-x-auto sm:right-4 z-30 w-auto sm:w-[340px] max-w-[340px] rounded-2xl bg-[#FFFDF9] border border-orange-200/90 shadow-lg p-3.5 space-y-2.5`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#C2410C]">
              <Sparkles className="w-3 h-3 text-[#F97316]" />
              Gợi ý Miyako • 2/2
            </span>
            <p className="text-[13px] font-extrabold text-[#1E1726] leading-snug mt-0.5">
              Bạn đặt bình ở không gian nào?
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              dismissWhisper();
            }}
            aria-label="Ẩn gợi ý"
            className="w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {VISITOR_SPACE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => answerDiscoverySpace(opt.id)}
              className="rounded-xl bg-white hover:bg-[#1C1626] hover:text-white border border-stone-200 px-2.5 py-2 text-[11px] font-extrabold text-[#1E1726] text-center transition"
            >
              {opt.labelVi}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
