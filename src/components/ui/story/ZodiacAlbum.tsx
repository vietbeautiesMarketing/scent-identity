import { ExternalLink, Lock, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { ZODIAC_COLLECTION, ZODIAC_PRODUCT_MAP, type ZodiacId } from '../../../data/zodiacCollection';
import { ALBUM_MILESTONES, ALBUM_SIZE, countAlbumCards, countAlbumStars } from '../../../engine/zodiacAlbum';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { trackEvent } from '../../../utils/analytics';
import { buildOfficialCheckoutUrl } from '../../../utils/checkoutUrl';

function Stars({ n }: { n: number }) {
  return (
    <span className="text-amber-500 text-[12px] leading-none" aria-label={`${n} trên 3 sao`}>
      {'★'.repeat(n)}
      <span className="text-stone-300">{'★'.repeat(3 - n)}</span>
    </span>
  );
}

function Detail({ id }: { id: ZodiacId }) {
  const card = useWorkshopStore((s) => s.albumProgress.cards[id]);
  const inStudio = useWorkshopStore((s) => s.sceneArea === 'interior');
  const setOpen = useWorkshopStore((s) => s.setStoryJournalOpen);
  const applyZodiacPreset = useWorkshopStore((s) => s.applyZodiacPreset);
  const z = ZODIAC_PRODUCT_MAP[id];
  const notes = z.studioDrops.map((d) => SCENT_NOTE_MAP[d.noteId]).filter(Boolean);

  return (
    <article className="rounded-2xl border p-3.5 space-y-2" style={{ backgroundColor: z.pastelHex, borderColor: z.accentHex }}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-[14px] font-black text-[#1E1726]">
          {z.symbol} {z.nameVi} <span className="text-[11px] font-bold text-stone-600">· {z.dateRangeVi}</span>
        </h4>
        {card && <Stars n={card.stars} />}
      </div>
      {card ? (
        <>
          <p className="text-[12px] font-semibold text-[#1E1726]/85 leading-relaxed">{z.storyVi}</p>
          <p className="text-[11.5px] font-bold text-[#1E1726]/85">
            Độ hợp cao nhất: {card.bestPct}%.{' '}
            {card.stars < 3 && 'Dùng đủ 3 nốt chuẩn và rót đúng tỷ lệ để đạt 3 sao.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!inStudio}
              onClick={() => {
                setOpen(false);
                applyZodiacPreset(id, 'bench');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] text-white px-3.5 py-2 text-[11.5px] font-black disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {inStudio ? 'Pha lại' : 'Vào Studio để pha lại'}
            </button>
            <a
              href={buildOfficialCheckoutUrl({ campaign: 'zodiac_album', content: id, baseUrl: z.sourceUrl })}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('outbound_checkout_click', { campaign: 'zodiac_album', zodiac: id })}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-stone-200 px-3.5 py-2 text-[11.5px] font-black text-[#C2410C]"
            >
              Xem sản phẩm <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </>
      ) : (
        <p className="text-[12px] font-semibold text-[#1E1726]/85 leading-relaxed">
          Chưa mở. Gợi ý: một bình {z.styleKeywordsVi.join(', ')}, có {notes[0]?.emoji} <b>{notes[0]?.nameVi}</b> và{' '}
          {notes.length - 1} nốt khác hợp với nguyên tố {z.elementVi}.
        </p>
      )}
    </article>
  );
}

/** "12 Cung" tab of the journal: one card per zodiac sign, opened by crafting. */
export function ZodiacAlbum() {
  const album = useWorkshopStore((s) => s.albumProgress);
  const [selected, setSelected] = useState<ZodiacId | null>(null);
  const count = countAlbumCards(album);

  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <p className="text-[12.5px] font-semibold text-stone-600 leading-relaxed">
          Mỗi bình bạn pha sẽ hợp với một cung. Pha đúng cung mới để mở thẻ, pha càng sát càng nhiều sao.
        </p>
        <p className="text-[12.5px] font-black text-[#1E1726]">
          {count}/{ALBUM_SIZE} thẻ · {countAlbumStars(album)}/{ALBUM_SIZE * 3} sao
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          {ALBUM_MILESTONES.map((m) => (
            <li
              key={m.cards}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold ${
                count >= m.cards ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-stone-200 bg-white text-stone-600'
              }`}
            >
              {count >= m.cards ? '✅' : m.emoji} {m.cards} thẻ: {m.labelVi}
            </li>
          ))}
        </ul>
      </section>

      {selected && <Detail id={selected} />}

      <section className="grid grid-cols-3 sm:grid-cols-4 gap-2" aria-label="Thẻ 12 cung">
        {ZODIAC_COLLECTION.map((z) => {
          const card = album.cards[z.id];
          return (
            <button
              key={z.id}
              type="button"
              aria-pressed={selected === z.id}
              onClick={() => {
                soundEngine.playUiClick();
                setSelected(selected === z.id ? null : z.id);
              }}
              className={`rounded-2xl border-2 px-2 py-3 flex flex-col items-center gap-1 transition ${
                selected === z.id ? 'ring-2 ring-orange-400' : ''
              } ${card ? 'hover:brightness-105' : 'bg-stone-100 border-stone-200 hover:bg-stone-50'}`}
              style={card ? { backgroundColor: z.pastelHex, borderColor: z.accentHex } : undefined}
            >
              <span className={`text-2xl leading-none ${card ? '' : 'opacity-35 grayscale'}`} aria-hidden="true">
                {z.symbol}
              </span>
              <span className={`text-[12px] font-black ${card ? 'text-[#1E1726]' : 'text-stone-500'}`}>{z.nameVi}</span>
              {card ? <Stars n={card.stars} /> : <Lock className="w-3 h-3 text-stone-400" aria-label="Chưa mở" />}
            </button>
          );
        })}
      </section>
    </div>
  );
}
