import { Compass, FlaskConical, Sparkles, Store } from 'lucide-react';
import { StationZone, useWorkshopStore } from '../../store/useWorkshopStore';

const STATION_ITEMS: { id: StationZone; label: string; icon: JSX.Element }[] = [
  { id: 'roam', label: 'Toàn Phòng', icon: <Compass className="w-4 h-4" /> },
  { id: 'shelf', label: 'Kệ Tinh Dầu', icon: <Store className="w-4 h-4" /> },
  { id: 'bench', label: 'Bàn Pha Chế', icon: <FlaskConical className="w-4 h-4" /> },
  { id: 'showcase', label: 'Bàn Trưng Bày', icon: <Sparkles className="w-4 h-4" /> },
];

export function RightStationRail() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);

  return (
    <nav
      aria-label="Chọn khu vực trong phòng workshop"
      className="pointer-events-auto fixed right-2.5 sm:right-4 top-[40%] sm:top-1/2 -translate-y-1/2 z-30 neo-pill rounded-full p-1 sm:p-1.5 flex flex-col items-center gap-1 sm:gap-1.5"
    >
      {STATION_ITEMS.map((item) => {
        const isActive = activeZone === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => goToZone(item.id)}
            aria-label={item.label}
            className={`group relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition ${
              isActive
                ? 'bg-gradient-to-br from-[#FB923C] to-[#F97316] text-white shadow-sm'
                : 'text-studio-ink hover:bg-orange-50'
            }`}
          >
            {item.icon}
            <span className="pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-studio-ink/95 text-white px-3 py-1 text-[11px] font-bold shadow-md opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
