import { ArrowRight, Store, Trash2 } from 'lucide-react';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { useWorkshopStore } from '../../store/useWorkshopStore';

export function BottomTrayBar() {
  const drops = useWorkshopStore((s) => s.drops);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const liveEvaluation = useWorkshopStore((s) => s.liveEvaluation);

  if (activeZone === 'bench') return null;

  return (
    <div className="pointer-events-none fixed bottom-3 left-0 right-0 z-30 flex flex-col items-center gap-2 px-3">
      {activeZone === 'roam' && (
        <div className="pointer-events-auto rounded-full bg-studio-ink/75 text-white/95 px-3.5 py-1 text-[11px] font-semibold backdrop-blur-md">
          💡 Dùng WASD / chạm sàn để đi dạo • Bấm vào Kệ Tinh Dầu hoặc Bot để tương tác
        </div>
      )}

      <div className="pointer-events-auto glass-card rounded-3xl px-3.5 py-2.5 flex flex-wrap items-center justify-center gap-3 max-w-3xl">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold text-studio-ink">Khay Tinh Dầu:</span>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3].map((slotIdx) => {
              const drop = drops[slotIdx];
              const note = drop ? SCENT_NOTE_MAP[drop.noteId] : null;
              if (!note || !drop) {
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    onClick={() => goToZone('shelf')}
                    title="Thêm tinh dầu từ kệ"
                    className="w-10 h-10 rounded-2xl border-2 border-dashed border-stone-300 bg-white/50 text-stone-400 text-xs font-bold hover:border-pink-400 hover:text-pink-500 transition"
                  >
                    +
                  </button>
                );
              }
              return (
                <div
                  key={note.id}
                  className="group relative flex items-center gap-1.5 rounded-2xl bg-white px-2.5 py-1.5 border border-stone-200 shadow-sm"
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: note.colorHex }}
                  />
                  <span className="text-xs font-bold text-studio-ink whitespace-nowrap">
                    {note.emoji} {note.nameVi}
                  </span>
                  <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-extrabold text-studio-muted">
                    {drop.drops}g
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleNoteOnTray(note.id)}
                    aria-label={`Bỏ ${note.nameVi}`}
                    className="ml-0.5 text-stone-400 hover:text-rose-500 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {drops.length > 0 && (
            <span className="hidden sm:inline-block rounded-full bg-pink-50 border border-pink-200 px-2.5 py-1 text-[11px] font-bold text-pink-700">
              Hòa quyện: {liveEvaluation.harmonyScore}/100
            </span>
          )}

          {activeZone !== 'shelf' && (
            <button
              type="button"
              onClick={() => goToZone('shelf')}
              className="flex items-center gap-1.5 rounded-full bg-white border border-stone-200 px-3.5 py-2 text-xs font-extrabold text-studio-ink hover:bg-stone-50 transition shadow-sm"
            >
              <Store className="w-3.5 h-3.5 text-emerald-500" />
              Chọn Trên Kệ
            </button>
          )}

          <button
            type="button"
            onClick={() => goToZone('bench')}
            className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-4 py-2 text-xs font-extrabold text-white shadow-md hover:brightness-105 transition"
          >
            Pha Bình Tán Hương
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
