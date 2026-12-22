import { Swords, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { WHEEL_SUBFAMILY_MAP } from '../../../data/wheelConfig';
import { GUESS_WIN_PCT, type FriendChallenge, type FriendChallengeResult } from '../../../engine/shareChallenge';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import { useVisibleTutorialStep } from '../hud/StudioTutorialBanner';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import type { FormulaDrop, PyramidLayer } from '../../../types/fragrance';

const LAYER_VI: Record<PyramidLayer, string> = { top: 'Hương Đầu', heart: 'Hương Giữa', base: 'Hương Cuối' };

/** What the guesser may know: style, scent groups per layer and the number of oils. */
function guessHints(ch: FriendChallenge): string[] {
  return ch.from.drops.map((d) => {
    const note = SCENT_NOTE_MAP[d.noteId];
    return `${LAYER_VI[note.layer]}: nhóm ${WHEEL_SUBFAMILY_MAP[note.subfamily].labelVi}`;
  });
}

function Formula({ title, drops }: { title: string; drops: FormulaDrop[] }) {
  return (
    <div className="rounded-xl bg-white border border-stone-200 px-3 py-2">
      <p className="text-[11px] font-black text-[#C2410C]">{title}</p>
      <p className="text-[12.5px] font-bold leading-relaxed">
        {drops
          .filter((d) => d.drops > 0)
          .map((d) => `${SCENT_NOTE_MAP[d.noteId].emoji} ${SCENT_NOTE_MAP[d.noteId].nameVi} ×${d.drops}`)
          .join(' · ')}
      </p>
    </div>
  );
}

function Shell({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEscapeClose(true, onClose);
  return (
    <div
      role="dialog"
      aria-label={label}
      className="pointer-events-auto fixed inset-0 z-[58] flex items-center justify-center bg-[#1C1626]/50 p-3"
    >
      <div className="relative w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-[26px] bg-[#FFFDF9] border-2 border-orange-200 shadow-2xl p-5 space-y-3 text-studio-ink animate-scene-pop-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

const PRIMARY = 'flex-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-4 py-2.5 text-[13px] font-black';
const SECONDARY = 'rounded-full border border-stone-200 bg-white px-4 py-2.5 text-[13px] font-extrabold';

function Offer({ ch }: { ch: FriendChallenge }) {
  const accept = useWorkshopStore((s) => s.acceptFriendChallenge);
  const end = useWorkshopStore((s) => s.endFriendChallenge);
  const { from, challenge } = ch;
  return (
    <Shell label={`${from.creatorName} thách bạn`} onClose={end}>
      <p className="text-3xl" aria-hidden="true">
        {challenge ? challenge.emoji : '🕵️'}
      </p>
      <h2 className="text-xl font-black leading-tight pr-8">{from.creatorName} thách bạn!</h2>
      {challenge ? (
        <>
          <p className="text-[13px] font-semibold leading-relaxed">
            Cùng đơn <b>{challenge.titleVi}</b>, {from.creatorName} đạt{' '}
            <b className="text-[#C2410C]">{from.challengeScore} điểm</b>. Pha một bình và vượt qua nhé.
          </p>
          <p className="rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2 text-[12px] font-semibold">
            {challenge.promptVi}
          </p>
        </>
      ) : (
        <>
          <p className="text-[13px] font-semibold leading-relaxed">
            Đoán mùi: {from.creatorName} vừa pha bình <b>{from.design.customName}</b> và giấu công thức. Hãy pha một
            bình giống nhất có thể, từ {GUESS_WIN_PCT}% là thắng.
          </p>
          <div className="rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2 text-[12.5px] font-bold space-y-0.5">
            <p>
              {from.evaluation.archetype.badgeEmoji} Phong cách: {from.evaluation.archetype.titleVi}
            </p>
            {guessHints(ch).map((h, i) => (
              <p key={i}>• {h}</p>
            ))}
          </div>
        </>
      )}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={accept} className={PRIMARY}>
          Nhận thách
        </button>
        <button type="button" onClick={end} className={SECONDARY}>
          Để sau
        </button>
      </div>
    </Shell>
  );
}

function resultTitle(ch: FriendChallenge, r: FriendChallengeResult): string {
  const name = ch.from.creatorName;
  if (r.kind === 'order') {
    if (r.outcome === 'win') return `Bạn thắng ${name}!`;
    return r.outcome === 'tie' ? `Hòa với ${name}!` : `${name} vẫn dẫn trước`;
  }
  if (r.mine >= 95) return 'Đúng y chang!';
  return r.outcome === 'win' ? 'Mũi thính thật!' : 'Chưa trúng rồi';
}

function Result({ ch, r }: { ch: FriendChallenge; r: FriendChallengeResult }) {
  const [showAnswer, setShowAnswer] = useState(r.kind === 'order' || r.outcome === 'win');
  const retry = useWorkshopStore((s) => s.retryFriendChallenge);
  const end = useWorkshopStore((s) => s.endFriendChallenge);
  return (
    <Shell label="Kết quả thách đấu" onClose={end}>
      <p className="text-3xl" aria-hidden="true">
        {r.outcome === 'win' ? '🏆' : r.outcome === 'tie' ? '🤝' : '🌿'}
      </p>
      <h2 className="text-xl font-black leading-tight pr-8">{resultTitle(ch, r)}</h2>
      {r.kind === 'order' ? (
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-2xl bg-orange-50 border border-orange-200 py-3">
            <p className="text-[11px] font-black text-[#C2410C]">Bạn</p>
            <p className="text-3xl font-black">{r.mine}</p>
          </div>
          <div className="rounded-2xl bg-stone-50 border border-stone-200 py-3">
            <p className="text-[11px] font-black text-stone-500 truncate px-2">{ch.from.creatorName}</p>
            <p className="text-3xl font-black">{r.theirs}</p>
          </div>
        </div>
      ) : (
        <p className="rounded-2xl bg-orange-50 border border-orange-200 py-3 text-center">
          <span className="block text-[11px] font-black text-[#C2410C]">Giống công thức gốc</span>
          <span className="block text-3xl font-black">{r.mine}%</span>
        </p>
      )}
      {/* After a miss the recipe stays hidden until asked for, so another try is still a guess. */}
      {showAnswer ? (
        <Formula title={`Công thức của ${ch.from.creatorName}`} drops={ch.from.drops} />
      ) : (
        <button
          type="button"
          onClick={() => setShowAnswer(true)}
          className="w-full rounded-xl border border-dashed border-orange-300 px-3 py-2 text-[12px] font-extrabold text-[#C2410C]"
        >
          Chịu thua, xem đáp án
        </button>
      )}
      <Formula title="Công thức của bạn" drops={r.myDrops} />
      <div className="flex flex-wrap gap-2 pt-1">
        {r.outcome === 'win' || (r.kind === 'guess' && showAnswer) ? (
          <button type="button" onClick={end} className={PRIMARY}>
            Xong
          </button>
        ) : (
          <>
            <button type="button" onClick={retry} className={PRIMARY}>
              Thử lại
            </button>
            <button type="button" onClick={end} className={SECONDARY}>
              Dừng ở đây
            </button>
          </>
        )}
      </div>
    </Shell>
  );
}

/** Reminder while the challenge is on, with a way out. */
function ActiveBar({ ch }: { ch: FriendChallenge }) {
  const end = useWorkshopStore((s) => s.endFriendChallenge);
  const hidden = useWorkshopStore(
    (s) => s.activeStoryDialogue !== null || s.isVoucherPopupOpen || s.isIdentityModalOpen || s.loadingMode !== null
  );
  // Newcomers from a shared link still need the tutorial, so sit below its banner.
  const belowTutorial = useVisibleTutorialStep() !== null;
  // Station panels fill a phone screen from the top; the bottom edge is free.
  const atStation = useWorkshopStore((s) => s.activeZone === 'bench' || s.activeZone === 'shelf');
  if (hidden) return null;
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 ${
        atStation
          ? 'bottom-3 sm:bottom-auto sm:top-[76px]'
          : belowTutorial
            ? 'top-[196px] sm:top-[92px]'
            : 'top-[118px] sm:top-[76px]'
      }`}
    >
      <div className="pointer-events-auto max-w-[min(520px,100%)] rounded-2xl bg-[#1C1626]/95 text-white shadow-lg px-3.5 py-2 flex items-center gap-2.5">
        <Swords className="w-4 h-4 text-orange-300 shrink-0" />
        <p className="min-w-0 text-[11.5px] font-bold leading-snug">
          {ch.challenge
            ? `Thách của ${ch.from.creatorName}: ${ch.challenge.titleVi}, vượt ${ch.from.challengeScore} điểm`
            : `Đoán mùi của ${ch.from.creatorName}: ${guessHints(ch).join(' · ')}`}
        </p>
        <button
          type="button"
          onClick={end}
          aria-label="Bỏ thách đấu"
          className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function FriendChallengeModal() {
  const ch = useWorkshopStore((s) => s.friendChallenge);
  const phase = useWorkshopStore((s) => s.friendChallengePhase);
  const result = useWorkshopStore((s) => s.friendChallengeResult);
  if (!ch) return null;
  if (phase === 'offer') return <Offer ch={ch} />;
  if (phase === 'active') return <ActiveBar ch={ch} />;
  if (phase === 'result' && result) return <Result ch={ch} r={result} />;
  return null;
}
