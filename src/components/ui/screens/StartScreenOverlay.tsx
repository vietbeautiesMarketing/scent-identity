import { Play, User } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { MAX_PLAYER_NAME_LENGTH, sanitizePlayerName } from '../../../utils/chatSafety';
import { isAccountFeatureEnabled } from '../../../services/account/AccountClient';

const PLAYER_NAME_STORAGE_KEY = 'miyako_player_name';

function loadSavedPlayerName(): string {
  try {
    return window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function StartScreenOverlay() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const setPlayerProfile = useWorkshopStore((s) => s.setPlayerProfile);
  const account = useWorkshopStore((s) => s.account);
  const setAccountPanelOpen = useWorkshopStore((s) => s.setAccountPanelOpen);
  const accountEnabled = isAccountFeatureEnabled();
  const startGame = useWorkshopStore((s) => s.startGame);

  const [nameInput, setNameInput] = useState<string>(() => loadSavedPlayerName());
  const [nameError, setNameError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Signing in from the title screen fills an empty name with the account's name.
  useEffect(() => {
    if (account?.displayName) setNameInput((cur) => (cur.trim() ? cur : account.displayName));
  }, [account]);

  const handlePlay = useCallback(
    (e?: FormEvent) => {
      e?.preventDefault();
      if (!nameInput.trim()) {
        setNameError(true);
        soundEngine.playUiClick();
        inputRef.current?.focus();
        return;
      }
      const finalName = sanitizePlayerName(nameInput);
      try {
        window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, finalName);
      } catch {
        // Ignore storage quota errors
      }
      setPlayerProfile(finalName, playerOutfitHex, playerAccessory);
      soundEngine.unlockAndStart();
      soundEngine.playUiClick();
      startGame();
    },
    [nameInput, playerOutfitHex, playerAccessory, setPlayerProfile, startGame]
  );

  if (gamePhase !== 'title') return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto backdrop-blur-[3px] bg-gradient-to-b from-[#FFF8F0]/80 via-[#FFF1E0]/58 to-[#FDE4C8]/45 select-none pointer-events-auto">
      {/* Subtle sunlit radial center glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(255,248,240,0.78) 0%, rgba(255,237,213,0.28) 42%, rgba(255,248,240,0) 75%)',
        }}
      />

      <div className="relative w-full min-h-full px-6 py-8 flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center gap-2.5 rounded-full bg-[#1E1726] px-5 py-2 shadow-md border border-orange-300/30">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FB923C] shadow-[0_0_8px_#FB923C]" />
          <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] text-white">
            MIYAKO HOME • SCENT STUDIO
          </span>
        </div>

        <h1 className="mt-8 sm:mt-10 font-black uppercase tracking-normal leading-none whitespace-nowrap text-[clamp(44px,6.5vw,96px)] relative inline-block">
          <span
            aria-hidden="true"
            className="absolute inset-0 text-[#FFFDF9] translate-y-[4px]"
            style={{
              WebkitTextStroke: '10px #FFFDF9',
              filter: 'drop-shadow(0 8px 20px rgba(249,115,22,0.22))',
            }}
          >
            MIYAKO HOME
          </span>
          <span className="relative bg-gradient-to-b from-[#FB923C] via-[#F97316] to-[#EA580C] bg-clip-text text-transparent">
            MIYAKO HOME
          </span>
        </h1>

        <form
          onSubmit={handlePlay}
          noValidate
          className="mt-9 sm:mt-12 w-full max-w-[320px] space-y-3"
        >
          <div className="space-y-1.5 text-left">
            <div className="relative">
              <User className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#EA580C]" />
              <input
                ref={inputRef}
                type="text"
                required
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (nameError && e.target.value.trim()) {
                    setNameError(false);
                  }
                }}
                placeholder="Nhập tên nhân vật của bạn..."
                maxLength={MAX_PLAYER_NAME_LENGTH}
                aria-label="Tên nhân vật của bạn"
                aria-invalid={nameError}
                className={`select-text w-full rounded-2xl bg-white/90 backdrop-blur-md border-2 pl-10 pr-4 py-3 text-sm font-bold text-studio-ink placeholder:text-stone-400 shadow-md focus:outline-none focus:ring-4 transition ${
                  nameError
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200/70'
                    : 'border-orange-200/90 focus:border-[#F97316] focus:ring-orange-200/60'
                }`}
              />
            </div>
            {nameError && (
              <p className="px-2 text-xs font-extrabold text-rose-600">
                Vui lòng nhập tên nhân vật trước khi vào game ✨
              </p>
            )}
          </div>

          <button
            type="submit"
            className={`group relative w-full overflow-hidden flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-[#FB923C] to-[#F97316] px-8 py-4 text-xl font-black uppercase tracking-wider text-white border border-orange-300/70 shadow-[0_6px_0_#C2410C,0_16px_32px_rgba(249,115,22,0.38)] hover:brightness-105 active:translate-y-1 active:shadow-[0_2px_0_#C2410C,0_8px_18px_rgba(249,115,22,0.32)] transition-all ${
              !nameInput.trim() ? 'opacity-75' : ''
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-1 h-2.5 rounded-full bg-white/30"
            />
            <Play className="w-6 h-6 fill-white transition-transform group-hover:scale-110" />
            Play
          </button>
          {accountEnabled && (
            <button
              type="button"
              onClick={() => setAccountPanelOpen(true)}
              className="w-full text-center text-[12px] font-extrabold text-[#C2410C] hover:underline"
            >
              {account ? `☁️ Đã đăng nhập: ${account.displayName || 'tài khoản Google'}` : 'Đã có tài khoản? Đăng nhập Google'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
