import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import {
  VisitorAgeGroup,
  VisitorGender,
  ZODIAC_COLLECTION,
  ZodiacId,
} from '../../../data/zodiacCollection';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

const GENDER_OPTIONS: { id: VisitorGender; label: string }[] = [
  { id: 'female', label: 'Nữ' },
  { id: 'male', label: 'Nam' },
  { id: 'nonbinary', label: 'Tự do / Unisex' },
];

const AGE_OPTIONS: { id: VisitorAgeGroup; label: string }[] = [
  { id: 'under_20', label: 'Dưới 20' },
  { id: '20_28', label: '20 – 28' },
  { id: '29_38', label: '29 – 38' },
  { id: '39_plus', label: '39+' },
];

export function VisitorOnboardingModal() {
  const isOnboardingOpen = useWorkshopStore((s) => s.isOnboardingOpen);
  const closeOnboarding = useWorkshopStore((s) => s.closeOnboarding);
  const completeStep1CheckIn = useWorkshopStore((s) => s.completeStep1CheckIn);
  const playerName = useWorkshopStore((s) => s.playerName);
  const visitorProfile = useWorkshopStore((s) => s.visitorProfile);

  const [name, setName] = useState(playerName);
  const [gender, setGender] = useState<VisitorGender>('female');
  const [ageGroup, setAgeGroup] = useState<VisitorAgeGroup>('20_28');
  const [zodiacId, setZodiacId] = useState<ZodiacId | 'auto'>('auto');

  useEffect(() => {
    if (!isOnboardingOpen) return;
    setName(visitorProfile?.name ?? playerName);
    setGender(visitorProfile?.gender ?? 'female');
    setAgeGroup(visitorProfile?.ageGroup ?? '20_28');
    setZodiacId(visitorProfile?.zodiacId ?? 'auto');
  }, [isOnboardingOpen, playerName, visitorProfile]);

  useEscapeClose(isOnboardingOpen, () => closeOnboarding(true));

  if (!isOnboardingOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Chào mừng tới Miyako Home Studio"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/45 p-3 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-orange-100">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] px-3 py-1 text-[10.5px] font-black uppercase tracking-wider text-white">
            <Sparkles className="w-3 h-3 text-[#FB923C]" />
            MIYAKO HOME STUDIO • CHECK-IN
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                closeOnboarding(true);
              }}
              className="rounded-full px-2.5 py-1 text-[11px] font-bold text-stone-500 hover:bg-stone-100 hover:text-[#1E1726] transition"
            >
              Bỏ qua
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                closeOnboarding(true);
              }}
              aria-label="Đóng bảng chào mừng"
              className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#1E1726]">
            Chào mừng bạn bước vào Studio!
          </h2>
          <p className="text-xs sm:text-[13px] text-stone-600 mt-1 leading-relaxed">
            Cho Miyako xin vài thông tin cơ bản nhé. Khi bạn khám phá 48 nốt hương và
            BST <b>12 Cung Hoàng Đạo</b>, hướng dẫn viên sẽ dần gợi mở dấu hương hợp gu riêng với bạn.
          </p>
        </div>

        <div>
          <label className="block text-[11px] font-extrabold uppercase tracking-wide text-stone-500 mb-1">
            Tên của bạn trong Studio
          </label>
          <input
            type="text"
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nhập tên hiển thị..."
            className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-[#1E1726] outline-none focus:border-orange-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <span className="block text-[11px] font-extrabold uppercase tracking-wide text-stone-500 mb-1.5">
              Giới tính
            </span>
            <div className="flex flex-wrap gap-1.5">
              {GENDER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setGender(opt.id);
                  }}
                  className={`rounded-2xl px-3 py-1.5 text-xs font-extrabold border transition whitespace-nowrap ${
                    gender === opt.id
                      ? 'bg-[#1C1626] text-white border-[#1C1626]'
                      : 'bg-white text-[#1E1726] border-stone-200 hover:border-orange-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-extrabold uppercase tracking-wide text-stone-500 mb-1.5">
              Độ tuổi
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {AGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setAgeGroup(opt.id);
                  }}
                  className={`rounded-2xl py-1.5 px-2.5 text-xs font-extrabold border transition ${
                    ageGroup === opt.id
                      ? 'bg-orange-50 border-orange-400 text-[#C2410C]'
                      : 'bg-white border-stone-200 text-[#1E1726] hover:border-orange-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-stone-500">
              Cung hoàng đạo (tùy chọn)
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setZodiacId('auto');
              }}
              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold border transition ${
                zodiacId === 'auto'
                  ? 'bg-[#F97316] text-white border-orange-500'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-orange-300'
              }`}
            >
              ✨ Để Miyako cảm nhận dần
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
            {ZODIAC_COLLECTION.map((z) => {
              const selected = zodiacId === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setZodiacId(z.id);
                  }}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left border transition ${
                    selected
                      ? 'bg-orange-50 border-orange-400 text-[#C2410C] shadow-sm'
                      : 'bg-white border-stone-200 text-[#1E1726] hover:border-orange-200'
                  }`}
                >
                  <span className="text-sm">{z.symbol}</span>
                  <span className="text-[11px] font-extrabold truncate">{z.nameVi}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={() =>
              completeStep1CheckIn({
                name,
                gender,
                ageGroup,
                zodiacId,
              })
            }
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md hover:brightness-105 transition"
          >
            Bước vào Studio
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
