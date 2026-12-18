import { useEffect } from 'react';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import type { StoryNotice } from '../../../store/storySlice';

const ICON: Record<StoryNotice['kind'], string> = {
  objective: '✅',
  level: '🌟',
  page: '📜',
  rank: '🏅',
  lock: '🔒',
  info: '💬',
};

const LIFETIME_MS: Record<StoryNotice['kind'], number> = {
  objective: 3200,
  level: 4800,
  page: 5200,
  rank: 5600,
  lock: 3600,
  info: 4200,
};

function NoticeItem({ notice }: { notice: StoryNotice }) {
  const dismiss = useWorkshopStore((s) => s.dismissStoryNotice);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(notice.id), LIFETIME_MS[notice.kind]);
    return () => clearTimeout(timer);
  }, [dismiss, notice.id, notice.kind]);

  const strong = notice.kind === 'level' || notice.kind === 'rank' || notice.kind === 'page';
  return (
    <button
      type="button"
      onClick={() => dismiss(notice.id)}
      className={`story-notice-in pointer-events-auto w-full text-left flex items-start gap-3 rounded-2xl px-4 py-2.5 shadow-xl border ${
        strong
          ? 'bg-gradient-to-r from-[#1C1626] to-[#3B2A4A] border-orange-400/50 text-white'
          : 'bg-[#FFFDF9] border-orange-200 text-[#1E1726]'
      }`}
    >
      <span className="text-lg leading-none mt-0.5" aria-hidden="true">
        {ICON[notice.kind]}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-black leading-snug">{notice.title}</span>
        {notice.body && (
          <span
            className={`block text-[11.5px] font-semibold leading-snug mt-0.5 ${
              strong ? 'text-orange-100/90' : 'text-stone-600'
            }`}
          >
            {notice.body}
          </span>
        )}
      </span>
    </button>
  );
}

/** Short-lived story notices (objective done, level clear, page found, shelf locked). */
export function StoryNotices() {
  const notices = useWorkshopStore((s) => s.storyNotices);
  if (notices.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 -translate-x-1/2 top-[76px] z-[55] w-[min(92vw,380px)] flex flex-col gap-2"
    >
      {notices.map((n) => (
        <NoticeItem key={n.id} notice={n} />
      ))}
    </div>
  );
}
