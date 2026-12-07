import { ArrowRight, Trash2 } from 'lucide-react';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { useMobileTouchMode } from './MobileTouchControls';

export function BottomTrayBar() {
  const drops = useWorkshopStore((s) => s.drops);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const isTouchMode = useMobileTouchMode();

  if (isTouchMode || activeZone !== 'roam') return null;

  return (
    <div className="pointer-events-auto flex fixed bottom-4 right-4 z-30 glass-card rounded-3xl px-3 py-2 items-center gap-2 max-w-[calc(100vw-24px)]">
      <div className="flex items-center gap-1.5">
        {[0, 1, 2].map((slotIdx) => {
          const drop = drops[slotIdx];
          const note = drop ? SCENT_NOTE_MAP[drop.noteId] : null;
          if (!note || !drop) {
            return (
              <button
                key={slotIdx}
                type="button"
                onClick={() => goToZone('shelf')}
                title="Thêm tinh dầu từ kệ"
                className="w-8 h-8 rounded-2xl border-2 border-dashed border-stone-300 bg-white/60 text-stone-400 text-xs font-bold hover:border-orange-400 hover:text-[#F97316] transition"
              >
                +
              </button>
            );
          }
          return (
            <div
              key={note.id}
              title={`${note.nameVi} (${drop.drops} giọt)`}
              className="group relative flex items-center gap-1 rounded-2xl bg-white px-2 py-1 border border-stone-200 shadow-sm"
            >
              <span className="text-sm">{note.emoji}</span>
              <span className="hidden xl:inline text-[11px] font-bold text-studio-ink max-w-[78px] truncate">
                {note.nameVi}
              </span>
              <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-studio-muted">
                {drop.drops}g
              </span>
              <button
                type="button"
                onClick={() => toggleNoteOnTray(note.id)}
                aria-label={`Bỏ ${note.nameVi}`}
                className="text-stone-400 hover:text-rose-500 transition"
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => goToZone('bench')}
        className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-3.5 py-2 text-[11px] font-extrabold text-white shadow-md hover:brightness-105 transition whitespace-nowrap"
      >
        Pha Bình
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
