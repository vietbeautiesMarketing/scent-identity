import { RefreshCw, Trophy, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { getChallengeById, WORKSHOP_CHALLENGES } from '../../../data/challenges';
import { fetchGlobalLeaderboard } from '../../../services/presence/CloudflareMultiplayerClient';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { selectDailyUnlocked } from '../../../store/dailySlice';
import { getTodayDailyChallenge, parseDailyChallengeId } from '../../../engine/dailyOrder';
import { CraftedDiffuser } from '../../../types/fragrance';

interface GlobalLeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RANK_BADGES = ['🥇', '🥈', '🥉'];

/** Highest-scoring entry per creator name, best first. */
function bestPerCreator(items: CraftedDiffuser[]): CraftedDiffuser[] {
  const best = new Map<string, CraftedDiffuser>();
  for (const item of items) {
    const prev = best.get(item.creatorName);
    if (!prev || (item.challengeScore ?? 0) > (prev.challengeScore ?? 0)) best.set(item.creatorName, item);
  }
  return [...best.values()].sort((a, b) => (b.challengeScore ?? 0) - (a.challengeScore ?? 0));
}

export function GlobalLeaderboardModal({
  isOpen,
  onClose,
}: GlobalLeaderboardModalProps) {
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const todayDaily = getTodayDailyChallenge();
  const isDailyUnlocked = useWorkshopStore(selectDailyUnlocked);
  const [selectedTab, setSelectedTab] = useState<string>(() =>
    isDailyUnlocked ? todayDaily.id : 'all'
  );
  const isDailyTab = parseDailyChallengeId(selectedTab) !== null;
  const [serverEntries, setServerEntries] = useState<CraftedDiffuser[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLiveD1, setIsLiveD1] = useState(false);

  const loadLeaderboard = useCallback(async (challengeId: string) => {
    setIsLoading(true);
    try {
      // Daily orders allow retries, so keep each player's best entry only.
      const isDaily = parseDailyChallengeId(challengeId) !== null;
      const raw = await fetchGlobalLeaderboard(challengeId, isDaily ? 30 : 10, isDaily);
      const items = isDaily ? bestPerCreator(raw).slice(0, 10) : raw;
      setServerEntries(items);
      setIsLiveD1(items.length > 0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // The modal stays mounted: if a day rolled over since the last open, follow today's order.
  useEffect(() => {
    if (isOpen && isDailyTab && selectedTab !== todayDaily.id) setSelectedTab(todayDaily.id);
  }, [isOpen, isDailyTab, selectedTab, todayDaily.id]);

  useEffect(() => {
    if (!isOpen) return;
    void loadLeaderboard(selectedTab);
  }, [isOpen, selectedTab, loadLeaderboard]);

  if (!isOpen) return null;

  const localFallback = showcaseItems
    .filter(
      (item) =>
        typeof item.challengeScore === 'number' &&
        (selectedTab === 'all' || item.challengeId === selectedTab)
    )
    .sort((a, b) => (b.challengeScore ?? 0) - (a.challengeScore ?? 0));

  const localEntries = (isDailyTab ? bestPerCreator(localFallback) : localFallback).slice(0, 10);
  const entries = isLiveD1 ? serverEntries : localEntries;

  return (
    <div
      role="dialog"
      aria-label="Bảng xếp hạng toàn server"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/55 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-lg max-h-[88dvh] flex flex-col rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-stone-200/70">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-sm">
              <Trophy className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-black text-studio-ink leading-tight">
                Bảng Xếp Hạng Toàn Server
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                    isLiveD1
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isLiveD1 ? 'bg-emerald-500' : 'bg-stone-400'
                    }`}
                  />
                  {isLiveD1 ? 'Cloudflare D1 Live' : 'Local'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                void loadLeaderboard(selectedTab);
              }}
              aria-label="Làm mới bảng xếp hạng"
              title="Làm mới"
              className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              aria-label="Đóng bảng xếp hạng"
              className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Challenge Filter Tabs */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 overflow-x-auto border-b border-stone-100 bg-stone-50/70">
          {isDailyUnlocked && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setSelectedTab(todayDaily.id);
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                selectedTab === todayDaily.id
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                  : 'bg-orange-50 border border-orange-200 text-[#C2410C] hover:bg-orange-100'
              }`}
            >
              📅 Hôm nay
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setSelectedTab('all');
            }}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
              selectedTab === 'all'
                ? 'bg-studio-ink text-white shadow-sm'
                : 'bg-white border border-stone-200 text-studio-ink hover:bg-orange-50'
            }`}
          >
            🏆 Tất Cả
          </button>
          {WORKSHOP_CHALLENGES.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setSelectedTab(ch.id);
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                selectedTab === ch.id
                  ? 'bg-studio-ink text-white shadow-sm'
                  : 'bg-white border border-stone-200 text-studio-ink hover:bg-orange-50'
              }`}
            >
              {ch.emoji} {ch.titleVi.split(' ').slice(0, 3).join(' ')}
            </button>
          ))}
        </div>

        {/* Entries List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2">
          {isLoading && entries.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-studio-muted">
              Đang tải bảng xếp hạng...
            </div>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-extrabold text-studio-ink">
                Chưa có bài thi nào ở mục này ✨
              </p>
              <p className="text-xs font-semibold text-studio-muted">
                Hãy bật chế độ <strong>Nhận Đơn</strong> tại Bàn Pha Chế để ghi danh lên bảng vàng!
              </p>
            </div>
          ) : (
            entries.map((entry, idx) => {
              const chMeta = getChallengeById(entry.challengeId) ?? null;
              const rankDisplay = RANK_BADGES[idx] ?? `#${idx + 1}`;
              return (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 border ${
                    idx === 0
                      ? 'bg-amber-50/90 border-amber-200'
                      : 'bg-white border-stone-200/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center text-sm font-black text-studio-ink shrink-0">
                      {rankDisplay}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-studio-ink truncate">
                        {entry.design?.customName || 'Công thức Miyako'}
                      </p>
                      <p className="text-[11px] font-semibold text-studio-muted truncate">
                        bởi{' '}
                        <strong className="text-studio-ink">
                          {entry.creatorBadgeEmoji ? `${entry.creatorBadgeEmoji} ` : ''}
                          {entry.creatorName}
                        </strong>
                        {typeof entry.creatorLevel === 'number' && entry.creatorLevel > 0 && (
                          <span className="ml-1 rounded-full bg-[#1C1626] px-1.5 py-px text-[9.5px] font-black text-white align-middle">
                            Cấp {Math.floor(entry.creatorLevel)}
                          </span>
                        )}
                        {chMeta ? ` • ${chMeta.emoji} ${chMeta.titleVi}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-black text-[#C2410C]">
                    {entry.challengeScore ?? 0} đ
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
