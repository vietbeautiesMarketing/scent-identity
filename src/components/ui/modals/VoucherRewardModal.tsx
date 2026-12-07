import { Check, Copy, ExternalLink, Gift, Info, ShoppingBag, X } from 'lucide-react';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { matchFormulaToZodiac } from '../../../data/zodiacCollection';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { buildOfficialCheckoutUrl } from '../../../utils/checkoutUrl';

const CONFETTI_PARTICLES: {
  tx: string;
  ty: string;
  rot: string;
  color: string;
  delay: string;
  shape: 'rect' | 'dot' | 'diamond';
}[] = [
  { tx: '-165px', ty: '-95px', rot: '240deg', color: '#F97316', delay: '0s', shape: 'rect' },
  { tx: '170px', ty: '-88px', rot: '-260deg', color: '#F43F5E', delay: '0.02s', shape: 'diamond' },
  { tx: '-115px', ty: '-135px', rot: '310deg', color: '#FBBF24', delay: '0.04s', shape: 'dot' },
  { tx: '112px', ty: '-132px', rot: '-220deg', color: '#FB923C', delay: '0.03s', shape: 'rect' },
  { tx: '-190px', ty: '-10px', rot: '185deg', color: '#FACC15', delay: '0.05s', shape: 'diamond' },
  { tx: '190px', ty: '-14px', rot: '-190deg', color: '#FB7185', delay: '0.02s', shape: 'rect' },
  { tx: '-140px', ty: '88px', rot: '275deg', color: '#F97316', delay: '0.05s', shape: 'dot' },
  { tx: '142px', ty: '84px', rot: '-245deg', color: '#FBBF24', delay: '0.06s', shape: 'diamond' },
  { tx: '0px', ty: '-148px', rot: '190deg', color: '#FB7185', delay: '0.01s', shape: 'rect' },
  { tx: '0px', ty: '112px', rot: '-180deg', color: '#34D399', delay: '0.06s', shape: 'dot' },
  { tx: '-62px', ty: '-128px', rot: '290deg', color: '#A855F7', delay: '0.03s', shape: 'diamond' },
  { tx: '64px', ty: '-124px', rot: '-290deg', color: '#F59E0B', delay: '0.04s', shape: 'rect' },
  { tx: '-185px', ty: '48px', rot: '210deg', color: '#38BDF8', delay: '0.05s', shape: 'rect' },
  { tx: '185px', ty: '46px', rot: '-210deg', color: '#34D399', delay: '0.04s', shape: 'diamond' },
  { tx: '-78px', ty: '104px', rot: '260deg', color: '#FB7185', delay: '0.07s', shape: 'rect' },
  { tx: '80px', ty: '102px', rot: '-260deg', color: '#A855F7', delay: '0.06s', shape: 'dot' },
  { tx: '-145px', ty: '-52px', rot: '195deg', color: '#FDE047', delay: '0.02s', shape: 'dot' },
  { tx: '148px', ty: '-50px', rot: '-195deg', color: '#38BDF8', delay: '0.03s', shape: 'rect' },
  { tx: '-35px', ty: '-98px', rot: '340deg', color: '#F97316', delay: '0.01s', shape: 'diamond' },
  { tx: '38px', ty: '-96px', rot: '-340deg', color: '#F43F5E', delay: '0.02s', shape: 'dot' },
  { tx: '-122px', ty: '36px', rot: '225deg', color: '#FBBF24', delay: '0.04s', shape: 'diamond' },
  { tx: '124px', ty: '34px', rot: '-225deg', color: '#F97316', delay: '0.05s', shape: 'dot' },
  { tx: '-42px', ty: '96px', rot: '150deg', color: '#FDE047', delay: '0.07s', shape: 'rect' },
  { tx: '44px', ty: '94px', rot: '-150deg', color: '#FB7185', delay: '0.06s', shape: 'diamond' },
];

const GIFT_PALETTES = [
  { body: '#F97316', bodyDark: '#EA580C', lid: '#FB923C', ribbon: '#FEF08A', ribbonDark: '#FACC15' },
  { body: '#F43F5E', bodyDark: '#E11D48', lid: '#FB7185', ribbon: '#FEF08A', ribbonDark: '#FDE047' },
  { body: '#D97706', bodyDark: '#B45309', lid: '#F59E0B', ribbon: '#FFFBEB', ribbonDark: '#FDE68A' },
];

function GiftBoxSVG({
  paletteIdx = 0,
  isOpening = false,
}: {
  paletteIdx?: number;
  isOpening?: boolean;
}) {
  const pal = GIFT_PALETTES[paletteIdx % GIFT_PALETTES.length];
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className="w-[88px] h-[88px] sm:w-[110px] sm:h-[110px] drop-shadow-[0_12px_18px_rgba(194,65,12,0.28)] overflow-visible"
    >
      {/* Tabletop Shadow */}
      <ellipse cx="48" cy="86" rx="29" ry="5.5" fill="#9A3412" fillOpacity="0.2" />

      {/* Gift Base */}
      <g>
        <rect
          x="16"
          y="39"
          width="64"
          height="43"
          rx="10"
          fill={pal.body}
          stroke="#FFFDF9"
          strokeWidth="2.4"
        />
        {/* 3D Side Shading */}
        <path
          d="M58 40 H70 C75 40 79 44 79 49 V72 C79 77 75 81 70 81 H58 V40 Z"
          fill={pal.bodyDark}
          fillOpacity="0.45"
        />
        {/* Specular Highlight */}
        <line
          x1="23"
          y1="46"
          x2="23"
          y2="75"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Vertical Ribbon */}
        <rect x="42" y="39" width="12" height="43" fill={pal.ribbon} />
        <rect x="49" y="39" width="5" height="43" fill={pal.ribbonDark} fillOpacity="0.65" />
      </g>

      {/* Animated Lid + Bow */}
      <g
        style={{ transformOrigin: '48px 34px' }}
        className={
          isOpening
            ? 'animate-gift-lid-pop'
            : 'transition-transform duration-200 group-hover:-translate-y-2 group-hover:-rotate-3'
        }
      >
        {/* Inner Rim */}
        <rect
          x="12"
          y="27"
          width="72"
          height="16"
          rx="6.5"
          fill={pal.lid}
          stroke="#FFFDF9"
          strokeWidth="2.4"
        />
        <rect x="42" y="27" width="12" height="16" fill={pal.ribbonDark} />
        {/* Large Luxury Bow Loops */}
        <path
          d="M48 27 C36 10 21 15 27 25 C31 28 41 28 48 27 Z"
          fill={pal.ribbon}
          stroke="#B45309"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />
        <path
          d="M48 27 C60 10 75 15 69 25 C65 28 55 28 48 27 Z"
          fill={pal.ribbon}
          stroke="#B45309"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />
        <circle cx="48" cy="26.5" r="5" fill={pal.ribbonDark} stroke="#FFFDF9" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

export function VoucherRewardModal() {
  const isVoucherPopupOpen = useWorkshopStore((s) => s.isVoucherPopupOpen);
  const latestCreatedDiffuser = useWorkshopStore((s) => s.latestCreatedDiffuser);
  const voucherDeck = useWorkshopStore((s) => s.voucherDeck);
  const claimedVoucher = useWorkshopStore((s) => s.claimedVoucher);
  const claimVoucher = useWorkshopStore((s) => s.claimVoucher);
  const closeVoucherPopup = useWorkshopStore((s) => s.closeVoucherPopup);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [openingVoucherId, setOpeningVoucherId] = useState<string | null>(null);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopiedCode(null);
    setOpeningVoucherId(null);
    if (openTimerRef.current) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, [isVoucherPopupOpen, claimedVoucher?.id]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  if (!isVoucherPopupOpen || !latestCreatedDiffuser) return null;

  const { design, drops, evaluation } = latestCreatedDiffuser;
  const zodiacMatch = matchFormulaToZodiac(drops, evaluation.vibeVector);

  const checkoutUrl = buildOfficialCheckoutUrl({
    campaign: 'craft_voucher_reward',
    content: zodiacMatch.zodiac.id,
    voucherCode: claimedVoucher?.code,
    discountPercent: claimedVoucher?.discountPercent,
    scentName: design.customName,
    baseUrl: zodiacMatch.zodiac.sourceUrl,
  });

  const handlePickGift = (voucherId: string) => {
    if (openingVoucherId || claimedVoucher) return;
    soundEngine.playBottlePick();
    setOpeningVoucherId(voucherId);
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setOpeningVoucherId(null);
      soundEngine.playSniffChime();
      claimVoucher(voucherId);
    }, 620);
  };

  const handleCopyCode = async (code: string) => {
    soundEngine.playUiClick();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((cur) => (cur === code ? null : cur)), 2200);
    } catch {
      setCopiedCode(code);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Quà tặng voucher sau khi chế tác mùi hương"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/55 backdrop-blur-sm p-2.5 sm:p-4"
    >
      <div
        className={`relative w-full ${
          claimedVoucher ? 'max-w-lg' : 'max-w-2xl'
        } max-h-[92dvh] overflow-y-auto rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl p-4 sm:p-6 space-y-4`}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            closeVoucherPopup(false);
          }}
          aria-label="Đóng hộp quà voucher"
          className="absolute right-3.5 top-3.5 w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Minimal Celebratory Header */}
        <div className="pr-8 space-y-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
            <Gift className="w-3.5 h-3.5 text-[#FB923C]" />
            <span>Quà Tặng Chế Tác</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-studio-ink leading-tight">
            “{design.customName}” đã hoàn tất ✨
          </h2>
          <p className="text-xs font-semibold text-studio-muted">
            {claimedVoucher
              ? `Đã mở voucher -${claimedVoucher.discountPercent}% • Tự áp dụng khi qua web chính`
              : 'Chọn 1 hộp quà bí ẩn bên dưới'}
          </p>
        </div>

        {/* 6 Frameless Oversized Wiggling Gifts -> Dramatic Burst Voucher Reveal */}
        {!claimedVoucher ? (
          <div className="grid grid-cols-3 gap-3 sm:gap-5 py-2 sm:py-3">
            {voucherDeck.map((voucher, idx) => {
              const isOpening = openingVoucherId === voucher.id;
              const isOtherOpening = Boolean(openingVoucherId) && !isOpening;

              return (
                <button
                  key={voucher.id}
                  type="button"
                  disabled={Boolean(openingVoucherId)}
                  onClick={() => handlePickGift(voucher.id)}
                  aria-label={`Mở hộp quà #${idx + 1}`}
                  className={`group relative flex flex-col items-center justify-center py-2 transition-all duration-300 focus:outline-none ${
                    isOpening
                      ? 'z-20 scale-115'
                      : isOtherOpening
                        ? 'opacity-0 scale-75 pointer-events-none'
                        : 'hover:scale-110 active:scale-95'
                  }`}
                >
                  {/* Warm Ambient Glow Behind Gift */}
                  <span
                    className={`pointer-events-none absolute w-24 h-24 rounded-full blur-xl transition-opacity duration-300 ${
                      isOpening
                        ? 'bg-amber-400/75 opacity-100 scale-125'
                        : 'bg-orange-300/35 opacity-60 group-hover:opacity-100'
                    }`}
                  />

                  {/* Expanding Shockwave & Sunburst When Opening */}
                  {isOpening && (
                    <>
                      <span
                        className="pointer-events-none absolute w-28 h-28 rounded-full animate-sunburst-spin opacity-90"
                        style={{
                          background:
                            'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.5) 0deg 15deg, transparent 15deg 30deg)',
                          maskImage: 'radial-gradient(circle, black 30%, transparent 72%)',
                          WebkitMaskImage: 'radial-gradient(circle, black 30%, transparent 72%)',
                        }}
                      />
                      <span className="pointer-events-none absolute w-24 h-24 rounded-full border-4 border-amber-300 animate-shockwave" />
                      <span
                        className="pointer-events-none absolute w-24 h-24 rounded-full border-4 border-orange-400 animate-shockwave"
                        style={{ animationDelay: '0.12s' }}
                      />
                    </>
                  )}

                  {/* Twinkling Ambient Sparkles */}
                  {!isOtherOpening && (
                    <>
                      <span
                        style={{ animationDelay: `${idx * 0.25}s` }}
                        className="pointer-events-none absolute left-3 top-1 text-xs text-amber-400 animate-sparkle-twinkle"
                      >
                        ✦
                      </span>
                      <span
                        style={{ animationDelay: `${idx * 0.25 + 0.6}s` }}
                        className="pointer-events-none absolute right-4 bottom-4 text-[10px] text-orange-400 animate-sparkle-twinkle"
                      >
                        ✦
                      </span>
                    </>
                  )}

                  {/* Subtle Corner Number Pill */}
                  <span className="pointer-events-none absolute right-2 top-0 rounded-full bg-white/95 border border-orange-200 px-2 py-0.5 text-[10px] font-black text-[#C2410C] shadow-sm z-10">
                    #{idx + 1}
                  </span>

                  {/* Oversized Wiggling / Bursting Frameless Gift Box */}
                  <div
                    style={
                      isOpening
                        ? undefined
                        : ({ animationDelay: `${idx * 0.24}s` } as CSSProperties)
                    }
                    className={`relative z-10 ${
                      isOpening ? 'animate-gift-shake-intense' : 'animate-gift-wiggle'
                    }`}
                  >
                    <GiftBoxSVG paletteIdx={idx} isOpening={isOpening} />
                  </div>

                  {/* Hover-only Caption Pill */}
                  <span className="pointer-events-none relative z-20 -mt-1 rounded-full bg-[#1C1626] px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-200 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 shadow-md whitespace-nowrap">
                    Mở quà ✨
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          (() => {
            const is50 = claimedVoucher.discountPercent === 50;
            return (
              <div className="relative py-4">
                {/* Spinning Golden Sunburst Aura Behind Revealed Voucher */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
                  <div
                    className="w-72 h-72 rounded-full animate-sunburst-spin opacity-65"
                    style={{
                      background: is50
                        ? 'repeating-conic-gradient(from 0deg, rgba(244,63,94,0.22) 0deg 14deg, transparent 14deg 28deg)'
                        : 'repeating-conic-gradient(from 0deg, rgba(251,146,60,0.25) 0deg 14deg, transparent 14deg 28deg)',
                      maskImage: 'radial-gradient(circle, black 20%, transparent 70%)',
                      WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 70%)',
                    }}
                  />
                  <span className="absolute w-36 h-36 rounded-full border-4 border-amber-300/80 animate-shockwave" />
                  <span
                    className="absolute w-36 h-36 rounded-full border-2 border-rose-400/70 animate-shockwave"
                    style={{ animationDelay: '0.12s' }}
                  />
                </div>

                {/* 24 Multi-shape Confetti Particles */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
                  {CONFETTI_PARTICLES.map((p, idx) => (
                    <span
                      key={idx}
                      style={
                        {
                          '--tx': p.tx,
                          '--ty': p.ty,
                          '--rot': p.rot,
                          backgroundColor: p.color,
                          animationDelay: p.delay,
                        } as CSSProperties
                      }
                      className={`absolute animate-confetti-burst ${
                        p.shape === 'dot'
                          ? 'w-2.5 h-2.5 rounded-full'
                          : p.shape === 'diamond'
                            ? 'w-2.5 h-2.5 rotate-45 rounded-[2px]'
                            : 'w-3 h-1.5 rounded-sm'
                      }`}
                    />
                  ))}
                </div>

                {/* Single Revealed Voucher Card (Minimal text, full terms on hover) */}
                <div
                  tabIndex={0}
                  className={`group animate-voucher-reveal max-w-md mx-auto w-full relative rounded-2xl border-2 p-4 sm:p-5 flex flex-col justify-between shadow-xl ring-2 overflow-visible outline-none ${
                    is50
                      ? 'bg-gradient-to-br from-[#FFF1F2] via-[#FFE4E6] to-[#FECDD3] border-rose-500 ring-rose-300/60'
                      : 'bg-gradient-to-br from-[#FFF7ED] via-[#FFEDD5] to-[#FED7AA] border-[#F97316] ring-orange-300/60'
                  }`}
                >
                  {/* Shimmer Light Sweep */}
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                    <div className="animate-voucher-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                  </div>

                  <div className="relative flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3.5 py-1 text-sm font-black tracking-wide shadow-sm ${
                        is50 ? 'bg-rose-600 text-white' : 'bg-[#F97316] text-white'
                      }`}
                    >
                      GIẢM {claimedVoucher.discountPercent}%
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                        <Info className="w-3 h-3 text-[#F97316]" />
                        Chi tiết
                      </span>
                      <span className="rounded-full bg-[#1C1626] text-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold">
                        Đã chọn ✓
                      </span>
                    </div>
                  </div>

                  <p className="relative mt-2.5 text-sm sm:text-base font-black text-studio-ink leading-snug">
                    {claimedVoucher.titleVi}
                  </p>

                  <div className="relative mt-3 pt-2.5 border-t border-black/10 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm sm:text-base font-black text-[#1C1626] tracking-wide">
                      {claimedVoucher.code}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(claimedVoucher.code)}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1C1626] border border-stone-200 hover:bg-stone-100 transition shadow-sm"
                    >
                      {copiedCode === claimedVoucher.code ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  {/* Hover-Only Voucher Description & Conditions Popover */}
                  <div className="pointer-events-none absolute left-2 right-2 bottom-full mb-2 z-30 rounded-2xl bg-[#1C1626] text-white p-3 shadow-xl border border-orange-400/35 opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 transition-all duration-150">
                    <p className="text-xs font-bold text-white/95 leading-relaxed">
                      {claimedVoucher.subtitleVi}
                    </p>
                    <p className="text-[10.5px] font-extrabold text-amber-300 mt-1">
                      {claimedVoucher.minOrderVi} • {claimedVoucher.expiryLabelVi}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()
        )}

        {/* Compact Matched Official Product Bar */}
        <div
          className="rounded-2xl border border-orange-200/80 px-3.5 py-2 flex items-center justify-between gap-2"
          style={{ backgroundColor: zodiacMatch.zodiac.pastelHex }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base shrink-0">{zodiacMatch.zodiac.symbol}</span>
            <p className="text-xs font-extrabold text-studio-ink truncate">
              Gợi ý: {zodiacMatch.zodiac.nameVi} ({zodiacMatch.matchPct}%)
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#C2410C] shrink-0">
            {zodiacMatch.zodiac.priceRangeVi}
          </span>
        </div>

        {/* Footer CTAs */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              closeVoucherPopup(true);
            }}
            className="rounded-full bg-stone-100 hover:bg-orange-50 px-4 py-2.5 text-xs font-extrabold text-studio-ink transition text-center"
          >
            Xem Hồ Sơ Mùi Hương
          </button>

          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              soundEngine.playUiClick();
              if (claimedVoucher?.code) {
                navigator.clipboard?.writeText(claimedVoucher.code).catch(() => {});
              }
            }}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-5 py-2.5 text-xs font-black text-white shadow-md hover:brightness-105 transition"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>
              {claimedVoucher
                ? `Thanh Toán (-${claimedVoucher.discountPercent}%) Tại Web Chính`
                : 'Thanh Toán Tại Web Chính'}
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
