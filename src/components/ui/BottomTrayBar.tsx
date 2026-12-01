import {
  Armchair,
  ArrowRight,
  DoorOpen,
  Eye,
  FlaskConical,
  Sparkles,
  Store,
  Trash2,
} from 'lucide-react';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { STUDIO_STOOLS } from '../../state/motionBridge';
import { useWorkshopStore } from '../../store/useWorkshopStore';

const NEARBY_LABELS = {
  shelf: { label: 'Mở Kệ Tinh Dầu', icon: <Store className="w-3.5 h-3.5 text-emerald-400" /> },
  bench: { label: 'Ngồi Vào Bàn Pha Chế', icon: <FlaskConical className="w-3.5 h-3.5 text-pink-400" /> },
  showcase: { label: 'Xem Bàn Trưng Bày', icon: <Sparkles className="w-3.5 h-3.5 text-amber-300" /> },
};

export function BottomTrayBar() {
  const drops = useWorkshopStore((s) => s.drops);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const nearbyZone = useWorkshopStore((s) => s.nearbyZone);
  const seatedStoolId = useWorkshopStore((s) => s.seatedStoolId);
  const nearbyStoolId = useWorkshopStore((s) => s.nearbyStoolId);
  const nearbyBotId = useWorkshopStore((s) => s.nearbyBotId);
  const isNearExitDoor = useWorkshopStore((s) => s.isNearExitDoor);
  const bots = useWorkshopStore((s) => s.bots);

  const goToZone = useWorkshopStore((s) => s.goToZone);
  const sitOnStool = useWorkshopStore((s) => s.sitOnStool);
  const standUpFromStool = useWorkshopStore((s) => s.standUpFromStool);
  const openBotInspect = useWorkshopStore((s) => s.openBotInspect);
  const exitStudioToCourtyard = useWorkshopStore((s) => s.exitStudioToCourtyard);

  if (activeZone !== 'roam') return null;

  const nearbyMeta = nearbyZone ? NEARBY_LABELS[nearbyZone] : null;
  const nearbyStool = nearbyStoolId
    ? STUDIO_STOOLS.find((s) => s.id === nearbyStoolId) ?? null
    : null;
  const nearbyBot = nearbyBotId
    ? bots.find((b) => b.id === nearbyBotId) ?? null
    : null;

  const hasProximityActions = Boolean(
    seatedStoolId ||
      nearbyStool ||
      nearbyBot ||
      isNearExitDoor ||
      (nearbyZone && nearbyMeta)
  );

  return (
    <>
      {/* Contextual Proximity Action Pills (Sit on Stool, Inspect Nearby Bot, Enter Station) */}
      {hasProximityActions && (
        <div className="pointer-events-auto fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-2 max-w-[92vw]">
          {seatedStoolId ? (
            <button
              type="button"
              onClick={standUpFromStool}
              className="flex items-center gap-2 rounded-full bg-studio-ink/90 text-white px-4 py-2 text-xs font-extrabold shadow-lg border border-white/20 hover:bg-pink-600 transition"
            >
              <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-black">
                E
              </span>
              <Armchair className="w-3.5 h-3.5 text-pink-300" />
              <span>Đang ngồi chill • Đứng dậy</span>
            </button>
          ) : (
            nearbyStool && (
              <button
                type="button"
                onClick={() => sitOnStool(nearbyStool.id)}
                className="flex items-center gap-2 rounded-full bg-white/95 text-studio-ink px-4 py-2 text-xs font-extrabold shadow-lg border border-pink-200 hover:bg-pink-50 transition animate-float-slow"
              >
                <Armchair className="w-3.5 h-3.5 text-pink-500" />
                <span>Ngồi xuống {nearbyStool.label}</span>
              </button>
            )
          )}

          {nearbyBot && (
            <button
              type="button"
              onClick={() => openBotInspect(nearbyBot.id)}
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 text-white px-4 py-2 text-xs font-extrabold shadow-lg border border-white/30 hover:brightness-105 transition animate-float-slow"
            >
              <span className="rounded-md bg-white/25 px-1.5 py-0.5 text-[10px] font-black">
                F
              </span>
              <Eye className="w-3.5 h-3.5" />
              <span>Xem {nearbyBot.displayName} đang pha gì</span>
            </button>
          )}

          {!seatedStoolId && nearbyZone && nearbyMeta && (
            <button
              type="button"
              onClick={() => goToZone(nearbyZone)}
              className="flex items-center gap-2 rounded-full bg-studio-ink/90 text-white px-4 py-2 text-xs font-extrabold shadow-lg border border-white/20 hover:bg-pink-600 transition animate-float-slow"
            >
              <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-black">
                E
              </span>
              {nearbyMeta.icon}
              <span>{nearbyMeta.label}</span>
            </button>
          )}

          {!seatedStoolId && isNearExitDoor && (
            <button
              type="button"
              onClick={exitStudioToCourtyard}
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-2 text-xs font-extrabold shadow-lg border border-white/30 hover:brightness-105 transition animate-float-slow"
            >
              <span className="rounded-md bg-white/25 px-1.5 py-0.5 text-[10px] font-black">
                E
              </span>
              <DoorOpen className="w-3.5 h-3.5" />
              <span>Mở cửa ra sân vườn</span>
            </button>
          )}
        </div>
      )}

      {/* Compact Bottom-Right Oil Tray Dock */}
      <div className="pointer-events-auto fixed bottom-3 sm:bottom-4 right-3 sm:right-4 z-30 glass-card rounded-3xl px-3 py-2 flex items-center gap-2 max-w-[calc(100vw-24px)]">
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
                  className="w-8 h-8 rounded-2xl border-2 border-dashed border-stone-300 bg-white/60 text-stone-400 text-xs font-bold hover:border-pink-400 hover:text-pink-500 transition"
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
          className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-3.5 py-2 text-[11px] font-extrabold text-white shadow-md hover:brightness-105 transition whitespace-nowrap"
        >
          Pha Bình
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </>
  );
}
