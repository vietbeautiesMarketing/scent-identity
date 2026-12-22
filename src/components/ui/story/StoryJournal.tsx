import { BookOpen, CheckCircle2, ChevronRight, Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { LEVEL_CHAPTER_ID, STORY_CHAPTERS, STORY_LEVELS, STORY_PAGES, STORY_PAGE_COUNT } from '../../../data/story/chapters';
import { SPEAKER_META, type StoryLevel, type StoryProgress } from '../../../data/story/types';
import {
  getActiveLevel,
  getObjectiveStatuses,
  getPlayerLevelNumber,
  getQuestMarkerNpc,
  getRankVi,
  isStoryComplete,
} from '../../../engine/storyEngine';
import { getArtisanLevel, getArtisanTitle, getNextLevelReward } from '../../../engine/artisanLevel';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { countAlbumCards } from '../../../engine/zodiacAlbum';
import { ZodiacAlbum } from './ZodiacAlbum';

/** Story level label, e.g. "Màn 3/15" (the artisan level is shown separately as "Cấp N"). */
function storyStageVi(progress: StoryProgress): string {
  const total = STORY_LEVELS.length;
  return `Màn ${Math.min(getPlayerLevelNumber(progress), total)}/${total}`;
}

function XpBar({ progress01, dark = false }: { progress01: number; dark?: boolean }) {
  return (
    <span
      className={`block h-1 w-full rounded-full overflow-hidden ${dark ? 'bg-white/15' : 'bg-orange-100'}`}
      aria-hidden
    >
      <span
        className="block h-full rounded-full bg-[#F97316] transition-[width] duration-500"
        style={{ width: `${Math.round(Math.max(0, Math.min(1, progress01)) * 100)}%` }}
      />
    </span>
  );
}

/** One line telling the player what to do next. */
function nextStepText(progress: StoryProgress, level: StoryLevel): string {
  const marker = getQuestMarkerNpc(progress);
  if (marker?.kind === 'new') return `Gặp ${SPEAKER_META[marker.npc].nameVi} để bắt đầu`;
  if (marker?.kind === 'turn_in') return `Quay lại báo cáo với ${SPEAKER_META[marker.npc].nameVi}`;
  const pending = getObjectiveStatuses(progress, level).find((s) => !s.done);
  if (!pending) return level.titleVi;
  return pending.target > 1
    ? `${pending.objective.descVi} (${pending.count}/${pending.target})`
    : pending.objective.descVi;
}

/** Compact HUD chip: current level and next step. Opens the journal. */
export function StoryQuestChip({ compact = false }: { compact?: boolean }) {
  const progress = useWorkshopStore((s) => s.storyProgress);
  const setOpen = useWorkshopStore((s) => s.setStoryJournalOpen);
  const level = getActiveLevel(progress);
  const done = isStoryComplete(progress);
  const artisan = getArtisanLevel(progress.xp);

  // J opens the journal (the panel closes itself on J / Esc).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyJ' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const st = useWorkshopStore.getState();
      if (st.isStoryJournalOpen || st.activeStoryDialogue || st.chapterTitleCard) return;
      setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      title={`Mở Sổ Hương (phím J) · ${storyStageVi(progress)} · ${getRankVi(progress)}`}
      className={`pointer-events-auto text-left flex items-center gap-2 rounded-2xl bg-[#FFFDF9]/95 border border-orange-200 shadow-md px-3 py-1.5 hover:bg-white transition ${
        compact ? 'max-w-[260px]' : 'max-w-[318px]'
      }`}
    >
      <span className="text-base shrink-0" aria-hidden="true">
        📜
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-black uppercase tracking-wider text-[#C2410C] truncate">
          Cấp {artisan.level} · {getArtisanTitle(artisan.level)}
        </span>
        <span className="block text-[11.5px] font-bold text-[#1E1726] leading-snug truncate">
          {done || !level ? 'Hành trình đã trọn vẹn ✨' : nextStepText(progress, level)}
        </span>
        <span className="block mt-1">
          <XpBar progress01={artisan.progress01} />
        </span>
      </span>
      <ChevronRight className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
    </button>
  );
}

/** Touch layout: a round button in the second HUD row (the full chip would cover chat). */
export function StoryQuestIconButton({ area }: { area: 'courtyard' | 'interior' }) {
  const progress = useWorkshopStore((s) => s.storyProgress);
  const setOpen = useWorkshopStore((s) => s.setStoryJournalOpen);
  const marker = getQuestMarkerNpc(progress);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={`Mở Sổ Hương, Cấp ${getArtisanLevel(progress.xp).level}`}
      className={`pointer-events-auto fixed top-[66px] safe-top z-30 w-10 h-10 rounded-full neo-pill shadow-pill flex items-center justify-center text-lg ${
        area === 'interior' ? 'left-[64px]' : 'left-4'
      }`}
    >
      <span aria-hidden="true">📜</span>
      <span className="absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1C1626] text-white text-[9.5px] font-black flex items-center justify-center">
        {getArtisanLevel(progress.xp).level}
      </span>
      {marker && (marker.kind === 'new' || marker.kind === 'turn_in') && (
        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#F97316] border-2 border-white" />
      )}
    </button>
  );
}

function LevelRow({ level, progress }: { level: StoryLevel; progress: StoryProgress }) {
  const isDone = progress.completedLevelIds.includes(level.id);
  const isActive = progress.activeLevelId === level.id;
  const stars = progress.levelStars[level.id];
  return (
    <li
      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold ${
        isActive
          ? 'bg-orange-50 border border-orange-300 text-[#1E1726]'
          : isDone
            ? 'text-emerald-900/80'
            : 'text-stone-400'
      }`}
    >
      <span className="flex items-center gap-2 min-w-0">
        {isDone ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : isActive ? (
          <span className="w-3.5 h-3.5 rounded-full bg-[#F97316] shrink-0" />
        ) : (
          <Lock className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="truncate">
          Level {level.number}: {isDone || isActive ? level.titleVi : '???'}
        </span>
      </span>
      {stars ? (
        <span className="shrink-0 text-amber-500" aria-label={`${stars} sao`}>
          {'★'.repeat(stars)}
          <span className="text-stone-300">{'★'.repeat(3 - stars)}</span>
        </span>
      ) : null}
    </li>
  );
}

export function StoryJournalPanel() {
  const isOpen = useWorkshopStore((s) => s.isStoryJournalOpen);
  const progress = useWorkshopStore((s) => s.storyProgress);
  const setOpen = useWorkshopStore((s) => s.setStoryJournalOpen);
  const setStoryFreePlay = useWorkshopStore((s) => s.setStoryFreePlay);
  const resetStoryProgress = useWorkshopStore((s) => s.resetStoryProgress);
  const albumCount = useWorkshopStore((s) => countAlbumCards(s.albumProgress));
  const [tab, setTab] = useState<'story' | 'album'>('story');
  const [openPage, setOpenPage] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setOpenPage(null);
      setConfirmReset(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyJ') {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setOpen]);

  if (!isOpen) return null;

  const level = getActiveLevel(progress);
  const done = isStoryComplete(progress);
  const statuses = level ? getObjectiveStatuses(progress, level) : [];
  const activeChapterId = level ? LEVEL_CHAPTER_ID[level.id] : null;
  const page = openPage ? STORY_PAGES.find((p) => p.number === openPage) : null;
  const artisan = getArtisanLevel(progress.xp);
  const nextReward = getNextLevelReward(artisan.level);

  return (
    <div
      role="dialog"
      aria-label="Sổ Hương: hành trình nghệ nhân"
      onClick={() => setOpen(false)}
      className="pointer-events-auto fixed inset-0 z-[58] flex items-center justify-center bg-[#1C1626]/45 p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] max-h-[90dvh] overflow-y-auto rounded-[26px] bg-[#FFFDF9] border-2 border-orange-200 shadow-2xl"
      >
        <header className="sticky top-0 z-10 bg-[#1C1626] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-orange-300">Sổ Hương</p>
            <h2 className="text-lg font-black leading-tight truncate">
              Cấp {artisan.level} · {getArtisanTitle(artisan.level)}
            </h2>
            <div className="my-1 max-w-[260px]">
              <XpBar progress01={artisan.progress01} dark />
            </div>
            <p className="text-[11px] font-semibold text-white/70">
              {artisan.isMax
                ? `${progress.xp} XP · cấp tối đa`
                : `${artisan.xpIntoLevel}/${artisan.xpForNext} XP tới Cấp ${artisan.level + 1}`}
              {nextReward?.titleVi ? ` · Cấp ${nextReward.level}: ${nextReward.titleVi}` : ''}
            </p>
            <p className="text-[11px] font-semibold text-white/70">
              {storyStageVi(progress)} · {getRankVi(progress)} · {progress.pagesFound.length}/{STORY_PAGE_COUNT} trang sổ
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng Sổ Hương"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div role="tablist" aria-label="Mục Sổ Hương" className="px-4 sm:px-5 pt-4 grid grid-cols-2 gap-2">
          {(
            [
              ['story', '📜 Hành Trình'],
              ['album', `♈ 12 Cung (${albumCount}/12)`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                soundEngine.playUiClick();
                setTab(id);
              }}
              className={`rounded-full px-3 py-2 text-[12.5px] font-black transition ${
                tab === id ? 'bg-[#F97316] text-white' : 'bg-orange-50 text-[#C2410C] hover:bg-orange-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'album' && (
          <div className="p-4 sm:p-5">
            <ZodiacAlbum />
          </div>
        )}
        <div className={tab === 'story' ? 'p-4 sm:p-5 space-y-4' : 'hidden'}>
          {/* Current level */}
          {done || !level ? (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
              <p className="text-sm font-black text-emerald-900">Hành trình đã trọn vẹn ✨</p>
              <p className="text-[12px] font-semibold text-emerald-900/80 mt-1">
                Bạn là Nghệ Nhân Miyako. Mọi ngăn kệ đã mở, cứ tự do pha và nhận đơn nhé.
              </p>
            </section>
          ) : (
            <section className="rounded-2xl border border-orange-300 bg-gradient-to-br from-orange-50 to-amber-50/70 p-3.5 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-[#C2410C]">
                Đang làm · Level {level.number}
              </p>
              <p className="text-[15px] font-black text-[#1E1726] leading-snug">{level.titleVi}</p>
              <p className="text-[12px] font-semibold text-stone-600 leading-relaxed">{level.summaryVi}</p>
              <ul className="space-y-1 pt-1">
                {statuses.map((s) => (
                  <li key={s.objective.id} className="flex items-start gap-2 text-[12px] font-bold">
                    {s.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-px" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border-2 border-orange-300 shrink-0 mt-px" />
                    )}
                    <span className={s.done ? 'text-emerald-900/70 line-through' : 'text-[#1E1726]'}>
                      {s.objective.descVi}
                      {s.target > 1 && ` (${s.count}/${s.target})`}
                    </span>
                  </li>
                ))}
              </ul>
              {getQuestMarkerNpc(progress) && (
                <p className="text-[11.5px] font-extrabold text-[#C2410C] pt-0.5">
                  👉 {nextStepText(progress, level)}
                </p>
              )}
            </section>
          )}

          {/* Chapters */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-stone-500">Hành trình</h3>
            {STORY_CHAPTERS.map((chapter) => {
              const chapterDone = chapter.levels.every((l) => progress.completedLevelIds.includes(l.id));
              const reached = chapterDone || chapter.id === activeChapterId;
              return (
                <div key={chapter.id} className="rounded-2xl border border-stone-200 bg-white p-2.5">
                  <p className="flex items-center justify-between gap-2 px-1 pb-1.5">
                    <span className={`text-[12.5px] font-black ${reached ? 'text-[#1E1726]' : 'text-stone-400'}`}>
                      Chương {chapter.number}: {reached ? chapter.titleVi : '???'}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-stone-400 shrink-0">
                      {chapter.rankVi}
                    </span>
                  </p>
                  <ul className="space-y-1">
                    {chapter.levels.map((l) => (
                      <LevelRow key={l.id} level={l} progress={progress} />
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>

          {/* Pages */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-stone-500">
              Các trang Sổ Hương 12 Cung
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {STORY_PAGES.map((p) => {
                const found = progress.pagesFound.includes(p.number);
                return (
                  <button
                    key={p.number}
                    type="button"
                    disabled={!found}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setOpenPage(openPage === p.number ? null : p.number);
                    }}
                    className={`aspect-[3/4] rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-[11px] font-black transition ${
                      found
                        ? openPage === p.number
                          ? 'bg-orange-500 border-orange-500 text-white'
                          : 'bg-amber-50 border-amber-300 text-[#C2410C] hover:bg-amber-100'
                        : 'bg-stone-100 border-stone-200 text-stone-300'
                    }`}
                  >
                    {found ? <BookOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}#{p.number}
                  </button>
                );
              })}
            </div>
            {page && (
              <article className="rounded-2xl border border-amber-300 bg-amber-50/80 p-3.5">
                <p className="text-[13px] font-black text-[#7C2D12]">{page.titleVi}</p>
                <p className="text-[12.5px] font-semibold text-[#7C2D12]/85 leading-relaxed mt-1 whitespace-pre-line">
                  {page.bodyVi}
                </p>
              </article>
            )}
          </section>

          {/* Settings */}
          <section className="rounded-2xl border border-stone-200 bg-stone-50 p-3 space-y-2.5">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <span>
                <span className="block text-[12.5px] font-black text-[#1E1726]">Chơi tự do</span>
                <span className="block text-[11px] font-semibold text-stone-500 leading-snug">
                  Mở mọi ngăn kệ ngay và tắt cảnh truyện tự bật. Bạn vẫn có thể nói chuyện với NPC để đi tiếp
                  hành trình.
                </span>
              </span>
              <input
                type="checkbox"
                checked={progress.freePlay}
                onChange={(e) => setStoryFreePlay(e.target.checked)}
                className="mt-1 w-5 h-5 accent-orange-500 shrink-0"
              />
            </label>
            {confirmReset ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-bold text-rose-700">Xóa toàn bộ tiến độ truyện?</span>
                <span className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full bg-white border border-stone-200 px-3 py-1 text-[11px] font-extrabold"
                  >
                    Thôi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetStoryProgress();
                      setConfirmReset(false);
                    }}
                    className="rounded-full bg-rose-600 text-white px-3 py-1 text-[11px] font-extrabold"
                  >
                    Chơi lại
                  </button>
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-[11px] font-extrabold text-stone-500 underline hover:text-rose-700"
              >
                Chơi lại hành trình từ đầu
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
