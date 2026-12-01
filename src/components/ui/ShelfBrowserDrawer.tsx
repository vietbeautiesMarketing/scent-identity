import { ArrowRight, Check, Plus, X } from 'lucide-react';
import { SCENT_NOTES } from '../../data/scentNotes';
import { MAIN_FAMILIES, WHEEL_SUBFAMILY_MAP } from '../../data/wheelConfig';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { PyramidLayer } from '../../types/fragrance';
import { FragranceWheelSVG } from './FragranceWheelSVG';

const LAYER_LABELS: Record<PyramidLayer, { label: string; badge: string }> = {
  top: { label: 'Tầng Đầu (Top)', badge: 'bg-amber-100 text-amber-800' },
  heart: { label: 'Tầng Giữa (Heart)', badge: 'bg-pink-100 text-pink-800' },
  base: { label: 'Tầng Cuối (Base)', badge: 'bg-violet-100 text-violet-800' },
};

export function ShelfBrowserDrawer() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const drops = useWorkshopStore((s) => s.drops);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const selectedFamilyFilter = useWorkshopStore((s) => s.selectedFamilyFilter);
  const setFamilyFilter = useWorkshopStore((s) => s.setFamilyFilter);
  const selectedSubfamilyFilter = useWorkshopStore((s) => s.selectedSubfamilyFilter);
  const setSubfamilyFilter = useWorkshopStore((s) => s.setSubfamilyFilter);
  const selectedLayerFilter = useWorkshopStore((s) => s.selectedLayerFilter);
  const setLayerFilter = useWorkshopStore((s) => s.setLayerFilter);
  const setHoveredNoteId = useWorkshopStore((s) => s.setHoveredNoteId);

  if (activeZone !== 'shelf') return null;

  const selectedIds = new Set(drops.map((d) => d.noteId));
  const filteredNotes = SCENT_NOTES.filter((note) => {
    if (selectedFamilyFilter !== 'all' && note.family !== selectedFamilyFilter) return false;
    if (selectedSubfamilyFilter && note.subfamily !== selectedSubfamilyFilter) return false;
    if (selectedLayerFilter !== 'all' && note.layer !== selectedLayerFilter) return false;
    return true;
  });

  const activeSubMeta = selectedSubfamilyFilter
    ? WHEEL_SUBFAMILY_MAP[selectedSubfamilyFilter]
    : null;

  return (
    <aside className="pointer-events-auto fixed top-[72px] bottom-4 right-[68px] sm:right-[74px] z-20 w-[335px] sm:w-[380px] max-w-[calc(100vw-84px)] glass-card rounded-3xl p-4 flex flex-col gap-3 overflow-hidden">
      <div className="miyako-banner rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div>
          <h2 className="miyako-title text-xs sm:text-[13px]">
            THƯ VIỆN TINH DẦU MIYAKO
          </h2>
          <p className="miyako-subtitle text-[9.5px] mt-0.5">
            TINH TUÝ TỰ NHIÊN • ĐÃ CHỌN {drops.length}/4 LỌ
          </p>
        </div>
        <button
          type="button"
          onClick={() => goToZone('roam')}
          aria-label="Đóng Kệ Tinh Dầu"
          className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-white/80 hover:bg-white/25 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive SVG Fragrance Wheel */}
      <div className="flex items-center gap-3 rounded-2xl bg-studio-cream/90 p-2.5 border border-stone-200/70">
        <FragranceWheelSVG
          drops={drops}
          selectedSubfamily={selectedSubfamilyFilter}
          onSelectSubfamily={setSubfamilyFilter}
          size={140}
        />
        <div className="flex-1 text-[11px] leading-relaxed">
          {activeSubMeta ? (
            <>
              <span
                className="inline-block rounded-full px-2 py-0.5 font-extrabold text-studio-ink mb-1"
                style={{ backgroundColor: activeSubMeta.pastelHex }}
              >
                {activeSubMeta.labelVi}
              </span>
              <p className="text-studio-muted">{activeSubMeta.descriptionVi}</p>
              <button
                type="button"
                onClick={() => setSubfamilyFilter(null)}
                className="mt-1 text-pink-600 font-bold underline"
              >
                Hiện tất cả 12 nhánh
              </button>
            </>
          ) : (
            <>
              <p className="font-extrabold text-studio-ink mb-1">Mẹo Vòng Tròn Hương</p>
              <p className="text-studio-muted">
                Chạm cánh màu để lọc nhánh. Chọn các nốt <b>liền kề</b> để êm dịu, hoặc <b>tam giác 120°</b> để đa tầng!
              </p>
            </>
          )}
        </div>
      </div>

      {/* Family & Pyramid Filters */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFamilyFilter('all')}
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
            selectedFamilyFilter === 'all' && !selectedSubfamilyFilter
              ? 'bg-studio-ink text-white'
              : 'bg-white text-studio-muted border border-stone-200'
          }`}
        >
          Tất cả
        </button>
        {MAIN_FAMILIES.map((fam) => (
          <button
            key={fam.id}
            type="button"
            onClick={() => setFamilyFilter(fam.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              selectedFamilyFilter === fam.id
                ? 'bg-studio-ink text-white'
                : 'bg-white text-studio-ink border border-stone-200'
            }`}
          >
            {fam.emoji} {fam.labelVi}
          </button>
        ))}
      </div>

      <div className="flex gap-1.5">
        {(['all', 'top', 'heart', 'base'] as const).map((layer) => (
          <button
            key={layer}
            type="button"
            onClick={() => setLayerFilter(layer)}
            className={`flex-1 rounded-xl py-1 text-[10px] font-extrabold transition ${
              selectedLayerFilter === layer
                ? 'bg-pink-500 text-white'
                : 'bg-white/80 text-studio-muted border border-stone-200'
            }`}
          >
            {layer === 'all'
              ? 'Mọi tầng'
              : layer === 'top'
              ? 'Đầu (Top)'
              : layer === 'heart'
              ? 'Giữa (Heart)'
              : 'Cuối (Base)'}
          </button>
        ))}
      </div>

      {/* Oil Cards List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2">
        {filteredNotes.map((note) => {
          const isSelected = selectedIds.has(note.id);
          const layerInfo = LAYER_LABELS[note.layer];
          const subMeta = WHEEL_SUBFAMILY_MAP[note.subfamily];

          return (
            <button
              key={note.id}
              type="button"
              onMouseEnter={() => setHoveredNoteId(note.id)}
              onMouseLeave={() => setHoveredNoteId(null)}
              onClick={() => toggleNoteOnTray(note.id)}
              className={`w-full text-left rounded-2xl p-2.5 border transition flex items-start gap-2.5 ${
                isSelected
                  ? 'bg-pink-50/90 border-pink-400 shadow-sm'
                  : 'bg-white/85 border-stone-200/80 hover:border-pink-300'
              }`}
            >
              <div
                className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-lg shadow-inner"
                style={{ backgroundColor: subMeta.pastelHex }}
              >
                {note.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-extrabold text-studio-ink truncate">
                    {note.nameVi}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${layerInfo.badge}`}
                  >
                    {note.layer.toUpperCase()}
                  </span>
                </div>
                <p className="text-[10px] font-semibold text-pink-600">
                  {subMeta.labelVi} • {note.keywordsVi.join(' · ')}
                </p>
                <p className="text-[11px] text-studio-muted line-clamp-2 mt-0.5">
                  {note.descriptionVi}
                </p>
              </div>
              <div
                className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center mt-1 ${
                  isSelected
                    ? 'bg-pink-500 text-white'
                    : 'bg-stone-100 text-studio-ink'
                }`}
              >
                {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Direct Action Footer */}
      <div className="pt-2 border-t border-stone-200/70">
        <button
          type="button"
          onClick={() => goToZone('bench')}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 to-violet-500 text-white py-2.5 text-xs font-extrabold shadow-md hover:brightness-105 transition"
        >
          Tiếp: Về Bàn Pha Chế ({drops.length}/4 lọ)
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
