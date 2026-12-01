import { Download, Music, Sparkles, Trophy, X } from 'lucide-react';
import { WORKSHOP_CHALLENGES } from '../../data/challenges';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { exportIdentityCardPng } from '../../utils/exportIdentityCard';
import { FragranceWheelSVG } from './FragranceWheelSVG';

export function ScentIdentityModal() {
  const isIdentityModalOpen = useWorkshopStore((s) => s.isIdentityModalOpen);
  const closeIdentityModal = useWorkshopStore((s) => s.closeIdentityModal);
  const latestCreatedDiffuser = useWorkshopStore((s) => s.latestCreatedDiffuser);
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const goToZone = useWorkshopStore((s) => s.goToZone);

  if (!isIdentityModalOpen || !latestCreatedDiffuser) return null;

  const { evaluation, design, drops, challengeId, challengeScore } = latestCreatedDiffuser;
  const { archetype } = evaluation;

  const challenge = challengeId
    ? WORKSHOP_CHALLENGES.find((c) => c.id === challengeId)
    : null;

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
              <p className="text-xs font-extrabold text-pink-600">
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

        {/* Challenge Leaderboard if in Challenge Mode */}
        {challenge && typeof challengeScore === 'number' && (
          <div className="mt-4 rounded-2xl bg-violet-50/90 border border-violet-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-violet-600" />
                <span className="text-xs font-extrabold text-studio-ink">
                  Bảng Xếp Hạng Chủ Đề: {challenge.emoji} {challenge.titleVi}
                </span>
              </div>
              <span className="rounded-full bg-violet-600 text-white px-2.5 py-0.5 text-xs font-extrabold">
                Bạn đạt {challengeScore} điểm!
              </span>
            </div>
            <div className="space-y-1.5">
              {challengeLeaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-xs ${
                    entry.id === latestCreatedDiffuser.id
                      ? 'bg-white font-extrabold text-pink-600 shadow-sm'
                      : 'bg-white/60 font-semibold text-studio-ink'
                  }`}
                >
                  <span>
                    #{idx + 1} {entry.creatorEmoji} {entry.creatorName} —{' '}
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
            className="flex items-center gap-1.5 rounded-full bg-stone-100 px-4 py-2.5 text-xs font-extrabold text-studio-ink hover:bg-stone-200 transition"
          >
            <Sparkles className="w-4 h-4 text-pink-500" />
            Xem Trên Bàn Trưng Bày
          </button>

          <button
            type="button"
            onClick={() => exportIdentityCardPng(latestCreatedDiffuser)}
            className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:brightness-105 transition"
          >
            <Download className="w-4 h-4" />
            Tải Thẻ Scent Identity (.PNG)
          </button>
        </div>
      </div>
    </div>
  );
}
