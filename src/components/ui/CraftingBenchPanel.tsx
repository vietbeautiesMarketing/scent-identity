import { Dices, Droplets, FlaskConical, Sparkles, Store, X } from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { WHEEL_SUBFAMILY_MAP } from '../../data/wheelConfig';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import {
  BotanicalAccent,
  CollarStyle,
  ReedCount,
  ReedStyle,
  VesselShape,
} from '../../types/fragrance';
import { FragranceWheelSVG } from './FragranceWheelSVG';

const VESSEL_OPTIONS: { id: VesselShape; label: string; desc: string }[] = [
  { id: 'apothecary', label: 'Trụ Pha Lê Cổ Hẹp', desc: 'Tối giản • Chống rơi vỡ' },
  { id: 'ribbed', label: 'Khía Pha Lê Hiện Đại', desc: 'Sắc nét • Nhẹ & siêu bền' },
  { id: 'cube', label: 'Vuông Công Thái Học', desc: 'Thanh lịch • Đồng bộ nội thất' },
  { id: 'ceramic', label: 'Gốm Mờ Cao Cấp', desc: 'Minimalist • Sang trọng' },
];

const COLLAR_OPTIONS: { id: CollarStyle; label: string; hex: string }[] = [
  { id: 'oak', label: 'Gỗ sồi', hex: '#D6B08C' },
  { id: 'champagne_gold', label: 'Vàng nhạt', hex: '#E8C987' },
  { id: 'matte_silver', label: 'Bạc nhám', hex: '#CBD5E1' },
  { id: 'pastel_clay', label: 'Hồng đất', hex: '#F3D5DE' },
];

const REED_STYLE_OPTIONS: { id: ReedStyle; label: string }[] = [
  { id: 'natural_rattan', label: 'Que mây tự nhiên' },
  { id: 'black_fiber', label: 'Que sợi đen' },
  { id: 'wavy_art', label: 'Que uốn nghệ thuật' },
];

const REED_COUNTS: { count: ReedCount; label: string; room: string }[] = [
  { count: 3, label: '3 Que', room: 'Bàn học (Dịu nhẹ)' },
  { count: 5, label: '5 Que', room: 'Phòng ngủ (Cân bằng)' },
  { count: 7, label: '7 Que', room: 'Phòng khách (Tỏa mạnh)' },
];

const ACCENT_OPTIONS: { id: BotanicalAccent; label: string }[] = [
  { id: 'eucalyptus', label: '🌿 Khuynh diệp' },
  { id: 'sola_flower', label: '🌼 Hoa Sola' },
  { id: 'dried_orange', label: '🍊 Cam khô' },
  { id: 'bunny_tail', label: '🌾 Đuôi thỏ' },
  { id: 'none', label: '✨ Tối giản' },
];

export function CraftingBenchPanel() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const drops = useWorkshopStore((s) => s.drops);
  const setNoteDrops = useWorkshopStore((s) => s.setNoteDrops);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const design = useWorkshopStore((s) => s.design);
  const updateDesign = useWorkshopStore((s) => s.updateDesign);
  const randomizeDiffuserName = useWorkshopStore((s) => s.randomizeDiffuserName);
  const liveEvaluation = useWorkshopStore((s) => s.liveEvaluation);
  const completeDiffuserCreation = useWorkshopStore((s) => s.completeDiffuserCreation);

  const [tab, setTab] = useState<'blend' | 'vessel' | 'finish'>('blend');
  const [showBlotterReport, setShowBlotterReport] = useState(false);

  if (activeZone !== 'bench') return null;

  const topNotes = drops
    .map((d) => SCENT_NOTE_MAP[d.noteId])
    .filter((n) => n && n.layer === 'top')
    .map((n) => n!.nameVi);
  const heartNotes = drops
    .map((d) => SCENT_NOTE_MAP[d.noteId])
    .filter((n) => n && n.layer === 'heart')
    .map((n) => n!.nameVi);
  const baseNotes = drops
    .map((d) => SCENT_NOTE_MAP[d.noteId])
    .filter((n) => n && n.layer === 'base')
    .map((n) => n!.nameVi);

  const marketingSpaceText =
    design.reedCount === 3
      ? 'Góc Bàn / Phòng Họp Nhỏ (Dịu nhẹ tinh tế)'
      : design.reedCount === 7
      ? 'Sảnh Lớn / Lounge Cao Cấp (Tỏa hương rộng)'
      : 'Boutique / Phòng Khách Sạn (Cân bằng chuẩn)';

  return (
    <aside className="pointer-events-auto fixed top-[72px] bottom-4 right-[68px] sm:right-[74px] z-20 w-[340px] sm:w-[400px] max-w-[calc(100vw-84px)] glass-card rounded-3xl p-4 flex flex-col gap-3 overflow-hidden">
      {/* Miyako Home Header */}
      <div className="miyako-banner rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div>
          <h2 className="miyako-title text-xs sm:text-[13px]">
            QUY TRÌNH TEST HƯƠNG
          </h2>
          <p className="miyako-subtitle text-[9px] mt-0.5">
            ĐỘC BẢN - CHUYÊN SÂU • BÀN ĐIỀU CHẾ
          </p>
        </div>
        <button
          type="button"
          onClick={() => goToZone('roam')}
          aria-label="Đóng Bàn Điều Chế"
          className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-white/80 hover:bg-white/25 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 3 Studio Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-stone-100/90 p-1">
        {[
          { id: 'blend' as const, label: '1. Phối Hương' },
          { id: 'vessel' as const, label: '2. Bình & Que' },
          { id: 'finish' as const, label: '3. Nhãn & Hoàn Tất' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
              tab === item.id
                ? 'bg-white text-studio-ink shadow-sm'
                : 'text-studio-muted hover:text-studio-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-3">
        {tab === 'blend' && (
          <>
            {/* Live Harmony & Fragrance Wheel Summary */}
            <div className="rounded-2xl bg-studio-cream/90 p-3 border border-stone-200/70 flex items-center gap-3">
              <FragranceWheelSVG drops={drops} size={130} interactive={false} />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-pink-600">
                    Độ Hòa Quyện
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-studio-ink shadow-sm">
                    {liveEvaluation.harmonyScore}/100
                  </span>
                </div>
                <p className="text-xs font-extrabold text-studio-ink leading-snug">
                  {liveEvaluation.harmonyLabelVi}
                </p>
                <p className="text-[10.5px] text-studio-muted leading-snug">
                  {liveEvaluation.harmonyDescVi}
                </p>
              </div>
            </div>

            {/* Top - Heart - Base Pyramid Bar */}
            <div className="rounded-2xl bg-white/85 p-3 border border-stone-200/80 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-studio-ink">Tháp Hương Khuếch Tán (3 Tầng)</span>
                <span className="text-violet-600">{liveEvaluation.pyramidScore}/100</span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-stone-100">
                <div
                  className="bg-amber-300 transition-all"
                  style={{ width: `${liveEvaluation.topPct}%` }}
                  title={`Top ${liveEvaluation.topPct}%`}
                />
                <div
                  className="bg-pink-400 transition-all"
                  style={{ width: `${liveEvaluation.heartPct}%` }}
                  title={`Heart ${liveEvaluation.heartPct}%`}
                />
                <div
                  className="bg-violet-400 transition-all"
                  style={{ width: `${liveEvaluation.basePct}%` }}
                  title={`Base ${liveEvaluation.basePct}%`}
                />
              </div>
              <div className="flex justify-between text-[10px] font-bold text-studio-muted">
                <span>Đầu: {liveEvaluation.topPct}%</span>
                <span>Giữa: {liveEvaluation.heartPct}%</span>
                <span>Cuối: {liveEvaluation.basePct}%</span>
              </div>
              <p className="rounded-xl bg-amber-50/90 px-2.5 py-1.5 text-[10.5px] font-medium text-amber-900 border border-amber-200/60">
                💡 {liveEvaluation.perfumerTipVi}
              </p>
            </div>

            {/* Interactive Miyako Home Blotter Strip Scent Test */}
            <div className="space-y-2">
              <button
                type="button"
                disabled={drops.length === 0}
                onClick={() => {
                  soundEngine.playSniffChime();
                  setShowBlotterReport((prev) => !prev || drops.length > 0);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#1C1626] hover:bg-[#2A2138] disabled:opacity-45 text-white border border-orange-400/40 px-3.5 py-2 text-xs font-extrabold shadow-sm transition"
              >
                <FlaskConical className="w-3.5 h-3.5 text-[#FB923C]" />
                <span className="text-[#FB923C]">TEST HƯƠNG QUE GIẤY BLOTTER</span>
              </button>

              {showBlotterReport && drops.length > 0 && (
                <div className="miyako-banner rounded-2xl p-3 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="miyako-title text-[10px]">
                      KẾT QUẢ TEST QUE GIẤY BLOTTER
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowBlotterReport(false)}
                      className="text-[10px] text-white/60 hover:text-white"
                    >
                      Ẩn
                    </button>
                  </div>
                  <p className="text-white/95">
                    <span className="text-[#FB923C] font-bold">• Hương Đầu (15s):</span>{' '}
                    {topNotes.length > 0 ? topNotes.join(', ') : 'Chuyển nhanh sang nốt giữa'}
                  </p>
                  <p className="text-white/95">
                    <span className="text-[#FB923C] font-bold">• Hương Giữa (10p):</span>{' '}
                    {heartNotes.length > 0 ? heartNotes.join(', ') : 'Đang mở lớp nền'}
                  </p>
                  <p className="text-white/95">
                    <span className="text-[#FB923C] font-bold">• Hương Cuối (Lưu):</span>{' '}
                    {baseNotes.length > 0 ? baseNotes.join(', ') : 'Nên bổ sung nốt nền giữ mùi'}
                  </p>
                  <p className="pt-1 border-t border-white/15 text-[10.5px] text-white/90">
                    🏢 <span className="font-bold text-[#FB923C]">Scent Marketing:</span>{' '}
                    {marketingSpaceText}
                  </p>
                </div>
              )}
            </div>

            {/* Drop Sliders per Oil */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-studio-ink">
                  Tỉ lệ giọt tinh dầu ({liveEvaluation.totalDrops} giọt)
                </span>
                <button
                  type="button"
                  onClick={() => goToZone('shelf')}
                  className="flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:underline"
                >
                  <Store className="w-3 h-3" /> Đổi hương trên kệ
                </button>
              </div>

              {drops.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-stone-200 p-4 text-center">
                  <p className="text-xs font-bold text-studio-muted mb-2">
                    Khay chưa có lọ tinh dầu nào
                  </p>
                  <button
                    type="button"
                    onClick={() => goToZone('shelf')}
                    className="rounded-full bg-pink-500 text-white px-4 py-1.5 text-xs font-bold"
                  >
                    Đến Kệ Tinh Dầu
                  </button>
                </div>
              ) : (
                drops.map((d) => {
                  const note = SCENT_NOTE_MAP[d.noteId];
                  if (!note) return null;
                  const sub = WHEEL_SUBFAMILY_MAP[note.subfamily];
                  return (
                    <div
                      key={d.noteId}
                      className="rounded-2xl bg-white/90 p-2.5 border border-stone-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: note.colorHex }}
                          />
                          <span className="text-xs font-extrabold text-studio-ink">
                            {note.emoji} {note.nameVi}
                          </span>
                          <span className="text-[10px] font-bold text-studio-muted">
                            ({sub.labelVi} · {note.layer})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleNoteOnTray(note.id)}
                          className="text-[10px] font-bold text-rose-500 hover:underline"
                        >
                          Bỏ
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <Droplets className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        <div className="flex-1 flex gap-1">
                          {[1, 2, 3, 4, 5, 6].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setNoteDrops(d.noteId, val)}
                              className={`flex-1 rounded-lg py-1 text-[11px] font-extrabold transition ${
                                d.drops === val
                                  ? 'bg-studio-ink text-white shadow-sm'
                                  : 'bg-stone-100 text-studio-muted hover:bg-pink-100'
                              }`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {tab === 'vessel' && (
          <div className="space-y-3">
            <div className="miyako-banner rounded-2xl px-3 py-2 text-[10.5px] space-y-0.5">
              <p className="miyako-title text-[10px]">VẬT LIỆU PHA LÊ CẢI TIẾN MIYAKO HOME</p>
              <p className="text-white/90 font-medium">
                Trong suốt sắc nét tựa pha lê cao cấp • Siêu bền, nhẹ & chống rơi vỡ
              </p>
            </div>
            <div className="rounded-xl bg-violet-50/80 border border-violet-200/70 px-3 py-1.5 text-[10.5px] font-semibold text-violet-900">
              💡 Kéo chuột trực tiếp lên bình 3D bên trái để xoay ngắm đường nét công thái học!
            </div>
            {/* Vessel Shape */}
            <div>
              <p className="text-xs font-extrabold text-studio-ink mb-1.5">Dáng bình tán hương</p>
              <div className="grid grid-cols-2 gap-2">
                {VESSEL_OPTIONS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => updateDesign({ vesselShape: v.id })}
                    className={`rounded-2xl p-2.5 text-left border transition ${
                      design.vesselShape === v.id
                        ? 'bg-pink-50 border-pink-400 shadow-sm'
                        : 'bg-white/85 border-stone-200 hover:border-pink-200'
                    }`}
                  >
                    <p className="text-xs font-extrabold text-studio-ink">{v.label}</p>
                    <p className="text-[10px] text-studio-muted">{v.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Collar Finish */}
            <div>
              <p className="text-xs font-extrabold text-studio-ink mb-1.5">Vòng cổ bình</p>
              <div className="grid grid-cols-4 gap-1.5">
                {COLLAR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => updateDesign({ collarStyle: c.id })}
                    className={`rounded-xl p-2 border flex flex-col items-center gap-1 transition ${
                      design.collarStyle === c.id
                        ? 'bg-pink-50 border-pink-400'
                        : 'bg-white/85 border-stone-200'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-stone-300"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="text-[10px] font-bold text-studio-ink text-center leading-tight">
                      {c.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Reed Style & Reed Count */}
            <div>
              <p className="text-xs font-extrabold text-studio-ink mb-1.5">Loại que khuếch tán</p>
              <div className="grid grid-cols-3 gap-1.5">
                {REED_STYLE_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => updateDesign({ reedStyle: r.id })}
                    className={`rounded-xl px-2 py-2 text-[10.5px] font-bold border transition ${
                      design.reedStyle === r.id
                        ? 'bg-studio-ink text-white border-studio-ink'
                        : 'bg-white/85 text-studio-ink border-stone-200'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold text-studio-ink mb-1.5">
                Số lượng que (Độ tỏa hương phòng)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {REED_COUNTS.map((rc) => (
                  <button
                    key={rc.count}
                    type="button"
                    onClick={() => updateDesign({ reedCount: rc.count })}
                    className={`rounded-2xl p-2 border text-center transition ${
                      design.reedCount === rc.count
                        ? 'bg-violet-50 border-violet-400 shadow-sm'
                        : 'bg-white/85 border-stone-200'
                    }`}
                  >
                    <p className="text-xs font-extrabold text-studio-ink">{rc.label}</p>
                    <p className="text-[9.5px] text-studio-muted leading-tight mt-0.5">{rc.room}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Botanical Accent */}
            <div>
              <p className="text-xs font-extrabold text-studio-ink mb-1.5">Nhánh hoa & Decor cắm kèm</p>
              <div className="flex flex-wrap gap-1.5">
                {ACCENT_OPTIONS.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => updateDesign({ botanicalAccent: acc.id })}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold border transition ${
                      design.botanicalAccent === acc.id
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                        : 'bg-white/85 border-stone-200 text-studio-ink'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'finish' && (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-3.5 border border-white/80 shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${liveEvaluation.archetype.gradientFrom}55, ${liveEvaluation.archetype.gradientTo}55)`,
              }}
            >
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-studio-muted">
                Dự đoán Scent Identity
              </p>
              <p className="text-sm font-extrabold text-studio-ink mt-0.5">
                {liveEvaluation.archetype.badgeEmoji} {liveEvaluation.archetype.titleVi}
              </p>
              <p className="text-[11px] text-studio-ink/80 mt-1">
                Phù hợp: {liveEvaluation.recommendedRoomVi}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-extrabold text-studio-ink">
                  Đặt tên cho bình tán hương
                </label>
                <button
                  type="button"
                  onClick={randomizeDiffuserName}
                  className="flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:underline"
                >
                  <Dices className="w-3.5 h-3.5" /> Gợi ý tên Gen Z
                </button>
              </div>
              <input
                type="text"
                maxLength={36}
                value={design.customName}
                onChange={(e) => updateDesign({ customName: e.target.value })}
                placeholder={liveEvaluation.archetype.titleVi}
                className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-studio-ink focus:outline-none focus:ring-2 focus:ring-pink-300"
              />
            </div>

            <div>
              <label className="text-xs font-extrabold text-studio-ink block mb-1">
                Thông điệp ngắn trên nhãn bình
              </label>
              <input
                type="text"
                maxLength={48}
                value={design.tagline}
                onChange={(e) => updateDesign({ tagline: e.target.value })}
                placeholder="Hand-blended in Scent Identity Studio"
                className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-studio-muted focus:outline-none focus:ring-2 focus:ring-pink-300"
              />
            </div>
          </div>
        )}
      </div>

      {/* Footer Primary Action */}
      <div className="pt-2 border-t border-stone-200/70 flex items-center gap-2">
        {tab !== 'finish' ? (
          <button
            type="button"
            onClick={() => setTab(tab === 'blend' ? 'vessel' : 'finish')}
            className="w-full rounded-2xl bg-studio-ink text-white py-2.5 text-xs font-extrabold hover:bg-studio-ink/90 transition"
          >
            {tab === 'blend' ? 'Tiếp: Chọn Bình & Que →' : 'Tiếp: Dán Nhãn Bình →'}
          </button>
        ) : (
          <button
            type="button"
            onClick={completeDiffuserCreation}
            disabled={drops.length === 0}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-400 to-violet-500 text-white py-3 text-xs font-extrabold shadow-md hover:brightness-105 disabled:opacity-50 transition"
          >
            <Sparkles className="w-4 h-4" />
            Cắm Que & Giải Mã Scent Identity
          </button>
        )}
      </div>
    </aside>
  );
}
