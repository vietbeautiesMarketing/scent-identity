import { useEffect } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { STORY_CHAPTER_MAP } from '../../../data/story/chapters';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

const AUTO_DISMISS_MS = 3600;

export function ChapterTitleCard() {
  const chapterId = useWorkshopStore((s) => s.chapterTitleCard);
  const dismiss = useWorkshopStore((s) => s.dismissChapterTitleCard);

  useEffect(() => {
    if (!chapterId) return;
    soundEngine.playSniffChime();
    const timer = setTimeout(dismiss, AUTO_DISMISS_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dismiss();
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey, { capture: true });
    };
  }, [chapterId, dismiss]);

  if (!chapterId) return null;
  const chapter = STORY_CHAPTER_MAP[chapterId];

  return (
    <div
      role="dialog"
      aria-label={`Chương ${chapter.number}: ${chapter.titleVi}`}
      onClick={dismiss}
      className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-[#1C1626]/60 cursor-pointer"
    >
      <div className="story-card-in text-center px-6">
        <p className="text-[12px] sm:text-sm font-black uppercase tracking-[0.35em] text-orange-300">
          Chương {chapter.number}
        </p>
        <h2 className="mt-2 text-3xl sm:text-5xl font-black text-white drop-shadow-lg">
          {chapter.titleVi}
        </h2>
        <p className="mt-3 text-sm sm:text-base font-semibold text-orange-100/90 max-w-[520px] mx-auto">
          {chapter.subtitleVi}
        </p>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/90">
          Cấp bậc: {chapter.rankVi}
        </p>
      </div>
    </div>
  );
}
