import { Gift, X } from 'lucide-react';
import { SPEAKER_META } from '../../../data/story/types';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { getDailyKey, getDailyNow } from '../../../engine/dailyOrder';
import { canGiftToday, NPC_TASTES } from '../../../engine/friendship';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { HeartRow } from './HeartRow';

/** Pick one of your own recent diffusers to give to an NPC. */
export function GiftPickerModal() {
  const npc = useWorkshopStore((s) => s.giftNpc);
  const close = useWorkshopStore((s) => s.closeGiftPicker);
  const give = useWorkshopStore((s) => s.giveGift);
  const creations = useWorkshopStore((s) => s.myCreations);
  const friends = useWorkshopStore((s) => s.friendsProgress);
  useEscapeClose(npc !== null, close);

  if (!npc) return null;
  const meta = SPEAKER_META[npc];
  const items = creations.filter((c) => !friends.giftedIds.includes(c.id));
  const allowed = canGiftToday(friends, npc, getDailyKey(getDailyNow()));

  return (
    <div
      role="dialog"
      aria-label={`Tặng bình hương cho ${meta.nameVi}`}
      onClick={close}
      className="pointer-events-auto fixed inset-0 z-[58] flex items-center justify-center bg-[#1C1626]/45 p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[85dvh] overflow-y-auto rounded-[26px] bg-[#FFFDF9] border-2 border-orange-200 shadow-2xl"
      >
        <header className="sticky top-0 z-10 bg-[#1C1626] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-black leading-tight truncate">
              {meta.emoji} Tặng {meta.nameVi}
            </h2>
            <HeartRow npc={npc} />
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng bảng tặng quà"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-4 space-y-2.5 text-studio-ink">
          <p className="text-[12.5px] font-semibold text-stone-700">
            <b>Gu của {meta.nameVi}:</b> {NPC_TASTES[npc].hintVi}
          </p>
          {!allowed ? (
            <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-[12.5px] font-bold text-amber-900">
              Hôm nay bạn đã tặng {meta.nameVi} rồi. Mai quay lại nhé!
            </p>
          ) : items.length === 0 ? (
            <p className="rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2.5 text-[12.5px] font-bold text-stone-700">
              Bạn chưa có bình nào để tặng. Pha một bình ở Bàn Pha Chế rồi quay lại nhé.
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => give(c.id)}
                    className="w-full text-left rounded-2xl border border-stone-200 bg-white hover:border-orange-300 hover:bg-orange-50/70 px-3.5 py-2.5 flex items-center justify-between gap-3 transition"
                  >
                    <span className="min-w-0">
                      <span className="block text-[13px] font-black truncate">{c.name}</span>
                      <span className="block text-[11px] font-semibold text-studio-muted truncate">
                        {c.drops
                          .map((d) => `${SCENT_NOTE_MAP[d.noteId]?.emoji ?? ''} ${SCENT_NOTE_MAP[d.noteId]?.nameVi ?? ''}`)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#F97316] text-white px-2.5 py-1 text-[11px] font-black">
                      <Gift className="w-3 h-3" /> Tặng
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] font-semibold text-studio-muted">
            Mỗi ngày tặng mỗi người 1 bình. Bình tặng rồi vẫn còn trên Bàn Trưng Bày.
          </p>
        </div>
      </div>
    </div>
  );
}
