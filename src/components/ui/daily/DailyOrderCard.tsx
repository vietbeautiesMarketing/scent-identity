import { ArrowRight, Lock } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import {
  dailyChallengeId,
  describeTwistVi,
  generateDailyChallenge,
  getDailyKey,
  getDailyNow,
  msUntilNextDaily,
} from '../../../engine/dailyOrder';
import { DAILY_COSMETICS, getLiveStreak, getNextMilestone } from '../../../engine/dailyStreak';
import { challengeStars } from '../../../engine/storyEngine';
import { selectDailyUnlocked } from '../../../store/dailySlice';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

function formatCountdownVi(ms: number): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
}

export function StarRow({ stars }: { stars: number }) {
  return (
    <span aria-label={`${stars} sao`} className="tracking-tight">
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < stars ? 'text-amber-500' : 'text-stone-300'}>
          ★
        </span>
      ))}
    </span>
  );
}

/** Ticks once a minute so the day key and countdown stay current across midnight. */
function useDailyClock(): number {
  const [now, setNow] = useState(getDailyNow);
  useEffect(() => {
    const id = window.setInterval(() => setNow(getDailyNow()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export const DailyOrderCard = memo(function DailyOrderCard() {
  const now = useDailyClock();
  const key = getDailyKey(now);
  const challenge = generateDailyChallenge(key);
  const isUnlocked = useWorkshopStore(selectDailyUnlocked);
  const dailyProgress = useWorkshopStore((s) => s.dailyProgress);
  const isActive = useWorkshopStore(
    (s) => s.gameMode === 'challenge' && s.activeChallengeId === dailyChallengeId(key)
  );
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const startDailyOrder = useWorkshopStore((s) => s.startDailyOrder);

  const streak = getLiveStreak(dailyProgress, key);
  const bestToday = dailyProgress.bestScoreByKey[key];
  const next = getNextMilestone(dailyProgress);

  if (!isUnlocked) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 flex items-start gap-2">
        <Lock className="w-4 h-4 mt-0.5 text-stone-400 shrink-0" />
        <div>
          <p className="text-[11.5px] font-black text-studio-ink">📅 Đơn Hàng Hôm Nay</p>
          <p className="text-[10.5px] font-semibold text-studio-muted leading-snug">
            Mở khi bạn xong Chương 2. Mỗi ngày một đơn mới, mọi người cùng chung một đề và đua điểm trên bảng xếp hạng.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl border-2 bg-white/95 px-3 py-2.5 space-y-1.5 shadow-sm"
      style={{ borderColor: `${challenge.accentHex}66` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wide text-[#C2410C]">
          📅 Đơn Hàng Hôm Nay
        </span>
        <span className="text-[9.5px] font-bold text-studio-muted">
          Đơn mới sau {formatCountdownVi(msUntilNextDaily(now))}
        </span>
      </div>

      <div className="flex items-start gap-2">
        <span className="text-xl leading-none mt-0.5" aria-hidden>
          {challenge.emoji}
        </span>
        <div className="min-w-0">
          <p className="text-[12.5px] font-black text-studio-ink leading-tight">{challenge.titleVi}</p>
          {challenge.customerVi && (
            <p className="text-[10px] font-semibold text-studio-muted">Khách: {challenge.customerVi}</p>
          )}
        </div>
      </div>

      <p className="text-[11px] font-medium text-studio-ink/90 leading-relaxed">{challenge.promptVi}</p>

      <div className="flex flex-wrap gap-1">
        <span className="rounded-full bg-orange-100 text-[#C2410C] px-2 py-0.5 text-[10px] font-extrabold">
          🥢 {challenge.idealReedCount} que
        </span>
        {challenge.twist && (
          <span className="rounded-full bg-violet-100 text-violet-800 px-2 py-0.5 text-[10px] font-extrabold">
            ⚡ {describeTwistVi(challenge.twist)}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/80 px-2 py-1.5 text-[10.5px] font-bold text-studio-ink">
        <span>{streak > 0 ? `🔥 Chuỗi ${streak} ngày` : '🔥 Bắt đầu chuỗi hôm nay'}</span>
        {typeof bestToday === 'number' ? (
          <span className="inline-flex items-center gap-1">
            Hôm nay {bestToday} điểm <StarRow stars={challengeStars(bestToday)} />
          </span>
        ) : (
          <span className="text-studio-muted">Chưa nộp</span>
        )}
      </div>

      {next && (
        <p className="text-[10px] font-semibold text-studio-muted">
          Mốc {next.streak} ngày: {next.rewards.map((r) => `${DAILY_COSMETICS[r].emoji} ${DAILY_COSMETICS[r].labelVi}`).join(' + ')}
        </p>
      )}

      <button
        type="button"
        onClick={startDailyOrder}
        className="w-full inline-flex items-center justify-center gap-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:brightness-105 transition"
      >
        <span>
          {isActive
            ? sceneArea === 'interior'
              ? 'Tới Bàn Pha Chế'
              : 'Đã nhận · vào Studio để pha'
            : typeof bestToday === 'number'
              ? 'Pha lại để phá kỷ lục'
              : 'Nhận đơn hôm nay'}
        </span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
});
