import { Check, Copy, ExternalLink, Gift, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { matchFormulaToZodiac } from '../../../data/zodiacCollection';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { buildOfficialCheckoutUrl } from '../../../utils/checkoutUrl';

export function VoucherRewardModal() {
  const isVoucherPopupOpen = useWorkshopStore((s) => s.isVoucherPopupOpen);
  const latestCreatedDiffuser = useWorkshopStore((s) => s.latestCreatedDiffuser);
  const voucherDeck = useWorkshopStore((s) => s.voucherDeck);
  const claimedVoucher = useWorkshopStore((s) => s.claimedVoucher);
  const claimVoucher = useWorkshopStore((s) => s.claimVoucher);
  const closeVoucherPopup = useWorkshopStore((s) => s.closeVoucherPopup);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    setCopiedCode(null);
  }, [isVoucherPopupOpen, claimedVoucher?.id]);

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
          claimedVoucher ? 'max-w-xl' : 'max-w-3xl'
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

        {/* Celebratory Header */}
        <div className="pr-8 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
            <Gift className="w-3.5 h-3.5 text-[#FB923C]" />
            <span>Quà Tặng Chế Tác • 6 Hộp Quà Bí Ẩn</span>
          </div>
          <h2 className="text-lg sm:text-2xl font-black text-studio-ink leading-tight">
            Chúc mừng! Mùi hương “{design.customName}” đã hoàn tất ✨
          </h2>
          <p className="text-xs sm:text-[13px] font-semibold text-studio-muted leading-relaxed">
            {claimedVoucher
              ? `Bạn đã nhận thành công voucher giảm ${claimedVoucher.discountPercent}%! Mã ${claimedVoucher.code} sẽ tự động áp dụng khi bạn bấm sang web chính VietBeauties.`
              : 'Chọn ngẫu nhiên 1 trong 6 hộp quà bên dưới để mở khóa mã ưu đãi bất ngờ khi đặt mua tại website chính thức.'}
          </p>
        </div>

        {/* Voucher Area: 6 Mystery Boxes before picking -> Single Claimed Card after picking */}
        {!claimedVoucher ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {voucherDeck.map((voucher, idx) => (
              <button
                key={voucher.id}
                type="button"
                onClick={() => claimVoucher(voucher.id)}
                className="group relative rounded-2xl border-2 border-orange-200 bg-gradient-to-br from-[#FFF6E8] via-[#FFEDD5] to-[#FED7AA] p-3.5 sm:p-4 text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-[#F97316] active:scale-[0.98] transition flex flex-col justify-between min-h-[126px] sm:min-h-[140px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#1C1626] text-[#FB923C] text-sm font-black shadow-sm">
                    🎁
                  </span>
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#C2410C]">
                    #{idx + 1}
                  </span>
                </div>

                <div className="mt-2">
                  <p className="text-xs sm:text-sm font-black text-[#1E1726]">
                    Hộp Quà Miyako #{idx + 1}
                  </p>
                  <p className="text-[10.5px] font-bold text-[#9A5B25] mt-0.5">
                    Chạm để mở ưu đãi bí ẩn
                  </p>
                </div>

                <span className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-black text-[#EA580C] group-hover:translate-x-0.5 transition">
                  <Sparkles className="w-3 h-3" />
                  Mở nhận ngay
                </span>
              </button>
            ))}
          </div>
        ) : (
          (() => {
            const is50 = claimedVoucher.discountPercent === 50;
            return (
              <div
                className={`max-w-md mx-auto w-full relative rounded-2xl border-2 p-4 sm:p-5 transition flex flex-col justify-between shadow-lg ring-2 ${
                  is50
                    ? 'bg-gradient-to-br from-[#FFF1F2] via-[#FFE4E6] to-[#FECDD3] border-rose-500 ring-rose-300/60'
                    : 'bg-gradient-to-br from-[#FFF7ED] via-[#FFEDD5] to-[#FED7AA] border-[#F97316] ring-orange-300/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-black tracking-wide ${
                      is50 ? 'bg-rose-600 text-white' : 'bg-[#F97316] text-white'
                    }`}
                  >
                    GIẢM {claimedVoucher.discountPercent}%
                  </span>
                  <span className="rounded-full bg-[#1C1626] text-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold">
                    Đã chọn ✓
                  </span>
                </div>

                <div className="mt-3">
                  <p className="text-sm sm:text-base font-black text-studio-ink leading-snug">
                    {claimedVoucher.titleVi}
                  </p>
                  <p className="text-xs font-medium text-stone-700 leading-relaxed mt-1">
                    {claimedVoucher.subtitleVi}
                  </p>
                </div>

                <div className="mt-3.5 pt-3 border-t border-black/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs sm:text-sm font-black text-[#1C1626] truncate">
                      {claimedVoucher.code}
                    </p>
                    <p className="text-[10.5px] font-bold text-stone-600 truncate mt-0.5">
                      {claimedVoucher.minOrderVi} • {claimedVoucher.expiryLabelVi}
                    </p>
                  </div>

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
              </div>
            );
          })()
        )}

        {/* Matched Official Product Summary */}
        <div
          className="rounded-2xl border border-orange-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
          style={{ backgroundColor: zodiacMatch.zodiac.pastelHex }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg shrink-0">{zodiacMatch.zodiac.symbol}</span>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase text-[#C2410C]">
                Phiên bản chính hãng gợi ý ({zodiacMatch.matchPct}% hợp gu bạn)
              </p>
              <p className="text-xs font-extrabold text-studio-ink truncate">
                Tinh Dầu Khuếch Tán {zodiacMatch.zodiac.nameVi} • {zodiacMatch.zodiac.priceRangeVi}
              </p>
            </div>
          </div>
          {claimedVoucher && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-black text-[#C2410C] shadow-sm">
              Áp dụng mã {claimedVoucher.code} (-{claimedVoucher.discountPercent}%)
            </span>
          )}
        </div>

        {/* Footer CTAs */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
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
                ? `Thanh Toán Với Voucher -${claimedVoucher.discountPercent}% Tại Web Chính`
                : 'Thanh Toán Tại Web Chính VietBeauties'}
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
