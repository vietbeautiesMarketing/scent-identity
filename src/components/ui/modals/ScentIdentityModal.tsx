import {
  Download,
  ExternalLink,
  Gift,
  Music,
  ShoppingBag,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { getChallengeById } from '../../../data/challenges';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import {
  matchFormulaToZodiac,
  ZODIAC_ELEMENT_META,
} from '../../../data/zodiacCollection';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { buildOfficialCheckoutUrl } from '../../../utils/checkoutUrl';
import { trackEvent } from '../../../utils/analytics';
import { downloadIdentityCard } from '../../../utils/exportIdentityCard';
import { ShareChallengeButton } from '../challenge/ShareChallengePanel';
import { FragranceWheelSVG } from '../workshop/FragranceWheelSVG';
import { describeTwistVi, isTwistSatisfied } from '../../../engine/dailyOrder';
import { DAILY_COSMETICS } from '../../../engine/dailyStreak';
import { StarRow } from '../daily/DailyOrderCard';

export function ScentIdentityModal() {
  const isIdentityModalOpen = useWorkshopStore((s) => s.isIdentityModalOpen);
  const closeIdentityModal = useWorkshopStore((s) => s.closeIdentityModal);
  const latestCreatedDiffuser = useWorkshopStore((s) => s.latestCreatedDiffuser);
  const claimedVoucher = useWorkshopStore((s) => s.claimedVoucher);
  const openVoucherPopup = useWorkshopStore((s) => s.openVoucherPopup);
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const lastDailyResult = useWorkshopStore((s) => s.lastDailyResult);

  if (!isIdentityModalOpen || !latestCreatedDiffuser) return null;

  const { evaluation, design, drops, challengeId, challengeScore } = latestCreatedDiffuser;
  const { archetype } = evaluation;
  const zodiacMatch = matchFormulaToZodiac(drops, evaluation.vibeVector);
  const zodiacElementMeta = ZODIAC_ELEMENT_META[zodiacMatch.zodiac.element];

  const checkoutUrl = buildOfficialCheckoutUrl({
    campaign: 'scent_identity_card',
    content: zodiacMatch.zodiac.id,
    voucherCode: claimedVoucher?.code,
    voucherTerm: claimedVoucher?.utmTerm,
    scentName: design.customName,
    baseUrl: zodiacMatch.zodiac.sourceUrl,
  });

  const challenge = getChallengeById(challengeId) ?? null;

  const challengeLeaderboard = challengeId
    ? showcaseItems
        .filter((i) => i.challengeId === challengeId && typeof i.challengeScore === 'number')
        .sort((a, b) => (b.challengeScore ?? 0) - (a.challengeScore ?? 0))
        .slice(0, 5)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-studio-ink/45 backdrop-blur-sm p-3 sm:p-4">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[32px] bg-white shadow-2xl border border-white p-5 sm:p-6">
        <button
          type="button"
          onClick={closeIdentityModal}
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-studio-muted hover:text-studio-ink"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Poster Card Preview */}
        <div
          className="rounded-3xl p-5 sm:p-6 border border-white shadow-inner"
          style={{
            background: `linear-gradient(135deg, ${archetype.gradientFrom}55, ${archetype.gradientTo}66)`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="miyako-banner rounded-full px-3.5 py-1 flex items-center gap-2">
              <span className="miyako-title text-[10px]">
                MIYAKO HOME • SCENT IDENTITY
              </span>
              <span className="text-white/40 text-[10px]">|</span>
              <span className="miyako-subtitle text-[9px]">ĐỘC BẢN - CHUYÊN SÂU</span>
            </div>
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-studio-ink shadow-sm">
              Điểm hòa quyện: {evaluation.overallScore}/100
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
            <div>
              <p className="text-xs font-extrabold text-[#C2410C]">
                {archetype.badgeEmoji} {archetype.titleEn}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-studio-ink leading-tight mt-0.5">
                {design.customName}
              </h2>
              <p className="text-sm font-bold text-studio-ink/80 mt-1">
                Aura: {archetype.titleVi}
              </p>
              <p className="text-xs text-studio-ink/80 leading-relaxed mt-2">
                {archetype.personalityVi}
              </p>

              <div className="flex flex-wrap gap-1.5 mt-3">
                {archetype.traitsVi.map((tr) => (
                  <span
                    key={tr}
                    className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-studio-ink"
                  >
                    #{tr}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center bg-white/85 rounded-2xl p-3 border border-white shadow-sm">
              <FragranceWheelSVG drops={drops} size={145} interactive={false} />
              <span className="text-[10px] font-bold text-studio-muted mt-1">
                {evaluation.harmonyLabelVi}
              </span>
            </div>
          </div>

          {/* Formula Pills */}
          <div className="mt-4 pt-3 border-t border-white/70 flex flex-wrap gap-1.5">
            {drops.map((d) => {
              const note = SCENT_NOTE_MAP[d.noteId];
              if (!note) return null;
              return (
                <span
                  key={d.noteId}
                  className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-studio-ink border border-stone-200/80"
                >
                  {note.emoji} {note.nameVi} ({d.drops} giọt)
                </span>
              );
            })}
          </div>

          {/* Room & Music Recommendation */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/85 p-3">
              <p className="text-[10px] font-extrabold text-orange-600 uppercase">
                Giải Pháp Không Gian & Độ Tỏa
              </p>
              <p className="text-xs font-bold text-studio-ink mt-0.5">
                {evaluation.scentThrowLabelVi}
              </p>
              <p className="text-[11px] text-studio-muted mt-0.5">
                {evaluation.recommendedRoomVi}
              </p>
            </div>
            <div className="rounded-2xl bg-white/85 p-3">
              <p className="text-[10px] font-extrabold text-studio-muted uppercase flex items-center gap-1">
                <Music className="w-3 h-3 text-orange-500" /> Bao Bì & Không Gian Đề Xuất
              </p>
              <p className="text-xs font-bold text-studio-ink mt-0.5">
                {archetype.idealSpaceVi}
              </p>
              <p className="text-[11px] text-studio-muted mt-0.5">
                Vỏ pha lê cải tiến siêu bền • Nhẹ & chống rơi vỡ
              </p>
            </div>
          </div>
        </div>

        {/* Authentic Miyako Zodiac Sign Match Card */}
        <div
          className="mt-4 rounded-2xl border border-orange-200 p-4 space-y-2"
          style={{ backgroundColor: zodiacMatch.zodiac.pastelHex }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xl">{zodiacMatch.zodiac.symbol}</span>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wide text-[#C2410C]">
                  BST Miyako Zodiac Sign Tương Đồng Nhất
                </p>
                <h3 className="text-sm font-black text-studio-ink">
                  Tinh Dầu Khuếch Tán {zodiacMatch.zodiac.nameVi} ({zodiacMatch.zodiac.nameEn})
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${zodiacElementMeta.badgeClass}`}
              >
                {zodiacMatch.zodiac.elementVi}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#C2410C] shadow-sm">
                Hợp {zodiacMatch.matchPct}%
              </span>
            </div>
          </div>

          <p className="text-[11.5px] text-studio-ink/85 leading-relaxed bg-white/85 rounded-xl p-2.5">
            {zodiacMatch.zodiac.storyVi}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10.5px] bg-white/80 rounded-xl p-2.5">
            <div>
              <b className="text-amber-700">Đầu:</b>{' '}
              {zodiacMatch.zodiac.authenticNotes.top.join(', ')}
            </div>
            <div>
              <b className="text-pink-700">Giữa:</b>{' '}
              {zodiacMatch.zodiac.authenticNotes.heart.join(', ')}
            </div>
            <div>
              <b className="text-violet-700">Cuối:</b>{' '}
              {zodiacMatch.zodiac.authenticNotes.base.join(', ')}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-studio-ink pt-0.5">
            <span>Giá BST gốc: {zodiacMatch.zodiac.priceRangeVi}</span>
            <a
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent('outbound_checkout_click', {
                  campaign: 'scent_identity_card',
                  zodiac: zodiacMatch.zodiac.id,
                  voucher_code: claimedVoucher?.code,
                })
              }
              className="inline-flex items-center gap-1 text-[#C2410C] font-extrabold hover:underline"
            >
              Mua sản phẩm chính hãng tại VietBeauties
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Voucher Banner */}
        <div className="mt-3 rounded-2xl border border-orange-200 bg-orange-50/85 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          {claimedVoucher ? (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <span className="rounded-full bg-[#F97316] text-white px-2.5 py-0.5 text-[10.5px] font-black shrink-0">
                  {claimedVoucher.badgeLabelVi}
                </span>
                <span className="text-xs font-extrabold text-studio-ink truncate">
                  Ưu đãi đã kích hoạt • Tự áp dụng khi thanh toán
                </span>
              </div>
            </>
          ) : (
            <>
              <span className="text-xs font-bold text-studio-ink flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#F97316]" />
                Bạn chưa mở hộp quà ưu đãi bí ẩn!
              </span>
              <button
                type="button"
                onClick={openVoucherPopup}
                className="rounded-full bg-[#1C1626] text-white px-3 py-1 text-[11px] font-extrabold hover:bg-[#F97316] transition"
              >
                Mở Hộp Quà Tặng
              </button>
            </>
          )}
        </div>

        {/* Challenge Leaderboard if in Challenge Mode */}
        {challenge && typeof challengeScore === 'number' && (
          <div className="mt-4 rounded-2xl bg-orange-50/90 border border-orange-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#F97316]" />
                <span className="text-xs font-extrabold text-studio-ink">
                  Bảng Xếp Hạng Chủ Đề: {challenge.emoji} {challenge.titleVi}
                </span>
              </div>
              <span className="rounded-full bg-[#F97316] text-white px-2.5 py-0.5 text-xs font-extrabold">
                Bạn đạt {challengeScore} điểm!
              </span>
            </div>
            {challenge.twist && (
              <p
                className={`mb-2 rounded-xl px-3 py-1.5 text-[11px] font-extrabold ${
                  isTwistSatisfied(challenge.twist, drops)
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {isTwistSatisfied(challenge.twist, drops) ? '✅ Đạt' : '❌ Chưa đạt'} yêu cầu đặc biệt:{' '}
                {describeTwistVi(challenge.twist)}
              </p>
            )}
            {lastDailyResult && challenge.id === `daily_${lastDailyResult.key}` && (
              <div className="mb-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-studio-ink shadow-sm space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>📅 Hôm nay: {lastDailyResult.score} điểm</span>
                  <StarRow stars={lastDailyResult.stars} />
                  <span>· Chuỗi 🔥{lastDailyResult.streak}</span>
                  {lastDailyResult.xpGained > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] text-amber-800">
                      +{lastDailyResult.xpGained} XP
                    </span>
                  )}
                  {!lastDailyResult.isFirstToday && lastDailyResult.isNewBest && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] text-emerald-800">
                      Kỷ lục mới!
                    </span>
                  )}
                </div>
                {lastDailyResult.newlyUnlocked.length > 0 && (
                  <p className="text-[11px] font-extrabold text-[#C2410C]">
                    Mở khóa:{' '}
                    {lastDailyResult.newlyUnlocked
                      .map((id) => `${DAILY_COSMETICS[id].emoji} ${DAILY_COSMETICS[id].labelVi}`)
                      .join(', ')}
                  </p>
                )}
              </div>
            )}
            <div className="space-y-1.5">
              {challengeLeaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-xs ${
                    entry.id === latestCreatedDiffuser.id
                      ? 'bg-white font-extrabold text-[#C2410C] shadow-sm'
                      : 'bg-white/60 font-semibold text-studio-ink'
                  }`}
                >
                  <span>
                    #{idx + 1} {entry.creatorBadgeEmoji ? `${entry.creatorBadgeEmoji} ` : ''}
                    {entry.creatorName}
                    {typeof entry.creatorLevel === 'number' && entry.creatorLevel > 0 ? ` · Cấp ${Math.floor(entry.creatorLevel)}` : ''}{' '}
                    —{' '}
                    <span className="text-studio-muted">{entry.design.customName}</span>
                  </span>
                  <span>{entry.challengeScore} đ</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              closeIdentityModal();
              goToZone('showcase');
            }}
            className="flex items-center gap-1.5 rounded-full bg-stone-100 px-3.5 py-2.5 text-xs font-extrabold text-studio-ink hover:bg-orange-50 transition"
          >
            <Sparkles className="w-4 h-4 text-[#F97316]" />
            Xem Bàn Trưng Bày
          </button>

          <button
            type="button"
            onClick={() => downloadIdentityCard(latestCreatedDiffuser)}
            className="flex items-center gap-1.5 rounded-full bg-white border border-stone-200 px-4 py-2.5 text-xs font-extrabold text-studio-ink hover:bg-stone-50 transition"
          >
            <Download className="w-4 h-4" />
            Tải Thẻ (.PNG)
          </button>

          <ShareChallengeButton diffuser={latestCreatedDiffuser} />

          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent('outbound_checkout_click', {
                campaign: 'scent_identity_card',
                zodiac: zodiacMatch.zodiac.id,
                voucher_code: claimedVoucher?.code,
              })
            }
            className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-5 py-2.5 text-xs font-black text-white shadow-md hover:brightness-105 transition"
          >
            <ShoppingBag className="w-4 h-4" />
            Mua & Thanh Toán Tại Web Chính
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
