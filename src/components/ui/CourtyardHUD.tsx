import { Armchair, DoorOpen, Footprints } from 'lucide-react';
import { GARDEN_SEATS, setCourtyardWalkTarget } from '../../state/motionBridge';
import { useWorkshopStore } from '../../store/useWorkshopStore';

export function CourtyardHUD() {
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const isNearStudioDoor = useWorkshopStore((s) => s.isNearStudioDoor);
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);
  const nearbyGardenSeatId = useWorkshopStore((s) => s.nearbyGardenSeatId);
  const enterStudioInterior = useWorkshopStore((s) => s.enterStudioInterior);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const standUpFromGardenSeat = useWorkshopStore((s) => s.standUpFromGardenSeat);

  const nearbySeat = nearbyGardenSeatId
    ? GARDEN_SEATS.find((s) => s.id === nearbyGardenSeatId) ?? null
    : null;

  return (
    <>
      {/* Bottom-Right Interactive Door, Garden Bench Sit/Stand, or Walk Guide */}
      <div className="pointer-events-auto fixed bottom-16 sm:bottom-4 right-3 sm:right-4 z-30 flex flex-wrap items-center justify-end gap-2 max-w-[min(520px,calc(100vw-24px))]">
        {seatedGardenSeatId ? (
          <button
            type="button"
            onClick={standUpFromGardenSeat}
            className="flex items-center gap-2 rounded-full bg-studio-ink/90 text-white px-4 py-2 text-xs font-extrabold shadow-lg border border-white/25 hover:bg-[#F97316] transition"
          >
            <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-black">
              E
            </span>
            <Armchair className="w-3.5 h-3.5 text-[#FB923C]" />
            <span>Đang ngồi chill ở vườn • Đứng dậy</span>
          </button>
        ) : isNearStudioDoor ? (
          <button
            type="button"
            disabled={isTransitioningArea}
            onClick={enterStudioInterior}
            className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-5 py-2.5 text-sm font-black shadow-xl border border-white/40 hover:brightness-105 disabled:opacity-60 transition animate-float-slow"
          >
            <span className="rounded-md bg-white/25 px-2 py-0.5 text-[11px] font-black">
              E
            </span>
            <DoorOpen className="w-4 h-4" />
            <span>Mở cửa vào Studio</span>
          </button>
        ) : (
          <>
            {nearbySeat ? (
              <button
                type="button"
                onClick={() => sitOnGardenSeat(nearbySeat.id)}
                className="flex items-center gap-2 rounded-full bg-white/95 text-studio-ink px-4 py-2 text-xs font-extrabold shadow-lg border border-orange-200 hover:bg-orange-50 transition animate-float-slow"
              >
                <span className="rounded-md bg-orange-100 text-[#C2410C] px-1.5 py-0.5 text-[10px] font-black">
                  E
                </span>
                <Armchair className="w-3.5 h-3.5 text-[#F97316]" />
                <span>Ngồi xuống {nearbySeat.label}</span>
              </button>
            ) : (
              <div className="hidden md:flex glass-card rounded-full px-4 py-2 items-center gap-2 text-xs font-bold text-studio-ink shadow-lg border border-white/80">
                <Footprints className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                <span>Dùng WASD di chuyển • Giữ Shift chạy nhanh • Space để nhảy</span>
              </div>
            )}
            <button
              type="button"
              disabled={isTransitioningArea}
              onClick={() => setCourtyardWalkTarget(0, 1.85)}
              className="flex items-center gap-1.5 rounded-full bg-studio-ink/90 text-white px-4 py-2 text-xs font-extrabold shadow-lg border border-white/25 hover:bg-[#F97316] disabled:opacity-60 transition"
            >
              <DoorOpen className="w-3.5 h-3.5" />
              <span>Đi tới cửa Studio</span>
            </button>
          </>
        )}
      </div>
    </>
  );
}
