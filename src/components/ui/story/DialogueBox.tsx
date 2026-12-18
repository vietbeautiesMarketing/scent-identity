import { ArrowLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export interface DialogueBoxChoice {
  label: string;
  highlight?: boolean;
  external?: boolean;
}

export interface DialogueBoxSpeaker {
  name: string;
  emoji: string;
  accentHex: string;
  subtitle?: string;
}

interface DialogueBoxProps {
  ariaLabel: string;
  speaker: DialogueBoxSpeaker;
  text: string;
  /** Changes whenever a new line starts, which restarts the typewriter. */
  lineKey: string;
  choices?: DialogueBoxChoice[];
  onChoose?: (index: number) => void;
  /** Called on click / Space / Enter when the line has no choices. */
  onAdvance?: () => void;
  onClose: () => void;
  onBack?: () => void;
  /** Small caption above the text, e.g. the current level. */
  caption?: ReactNode;
}

const CHARS_PER_SECOND = 70;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

/**
 * Visual-novel style dialogue panel along the bottom of the screen. The 3D scene stays visible
 * above it (the camera frames the NPC), so no second WebGL canvas is needed for a portrait.
 *
 * The typewriter writes into a DOM node from requestAnimationFrame instead of setting React
 * state per character; the full text is laid out underneath (invisible) so the box never
 * changes height while a line is typing.
 */
export const DialogueBox = memo(function DialogueBox({
  ariaLabel,
  speaker,
  text,
  lineKey,
  choices,
  onChoose,
  onAdvance,
  onClose,
  onBack,
  caption,
}: DialogueBoxProps) {
  const typedRef = useRef<HTMLSpanElement>(null);
  const finishRef = useRef<() => void>(() => {});
  const [isTyping, setIsTyping] = useState(true);
  const hasChoices = Boolean(choices && choices.length > 0);

  useEffect(() => {
    const el = typedRef.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = text;
      setIsTyping(false);
      finishRef.current = () => {};
      return;
    }
    setIsTyping(true);
    el.textContent = '';
    let raf = 0;
    let shown = 0;
    const start = performance.now();
    const finish = () => {
      cancelAnimationFrame(raf);
      el.textContent = text;
      shown = text.length;
      setIsTyping(false);
    };
    finishRef.current = finish;
    const tick = (now: number) => {
      const next = Math.min(text.length, Math.floor(((now - start) / 1000) * CHARS_PER_SECOND));
      if (next !== shown) {
        shown = next;
        el.textContent = text.slice(0, next);
      }
      if (next >= text.length) {
        setIsTyping(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // lineKey restarts the line even when two lines share the same text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, lineKey]);

  const proceed = useCallback(() => {
    if (isTyping) {
      finishRef.current();
      return;
    }
    if (!hasChoices) onAdvance?.();
  }, [hasChoices, isTyping, onAdvance]);

  const choose = useCallback(
    (index: number) => {
      if (isTyping) {
        finishRef.current();
        return;
      }
      if (choices && index >= 0 && index < choices.length) onChoose?.(index);
    },
    [choices, isTyping, onChoose]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        // Keep the game from jumping and stop a focused button from double-firing.
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        proceed();
        return;
      }
      const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit && hasChoices) {
        e.preventDefault();
        choose(Number(digit[2]) - 1);
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [choose, hasChoices, onClose, proceed]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="pointer-events-auto fixed inset-0 z-50 flex items-end justify-center"
    >
      {/* Soft scrim: darkens the bottom so the text reads, keeps the scene visible above. */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#1C1626]/55 via-[#1C1626]/10 to-transparent"
        onClick={proceed}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-[860px] px-3 sm:px-5 pb-[max(14px,env(safe-area-inset-bottom))]">
        {/* Speaker tag */}
        <div className="relative z-10 ml-3 sm:ml-6 -mb-4 inline-flex items-center gap-2.5 rounded-full bg-[#1C1626] pl-1.5 pr-4 py-1.5 shadow-lg border border-white/10">
          <span
            className="w-9 h-9 rounded-full flex items-center justify-center text-lg shadow-inner"
            style={{ backgroundColor: speaker.accentHex }}
            aria-hidden="true"
          >
            {speaker.emoji}
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[13px] font-black text-white tracking-wide">{speaker.name}</span>
            {speaker.subtitle && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-200/90">
                {speaker.subtitle}
              </span>
            )}
          </span>
        </div>

        <div
          className="rounded-[26px] bg-[#FFFDF9] border-2 shadow-2xl overflow-hidden"
          style={{ borderColor: `${speaker.accentHex}66` }}
        >
          <div className="flex items-center justify-end gap-1.5 px-4 pt-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 rounded-full bg-orange-50 hover:bg-orange-100 text-[#C2410C] px-2.5 py-1 text-[11px] font-extrabold transition"
              >
                <ArrowLeft className="w-3 h-3" />
                Menu
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hội thoại (Esc)"
              className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className="px-5 sm:px-7 pb-4 pt-1 cursor-pointer select-none"
            onClick={proceed}
          >
            {caption && (
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C2410C]/80">
                {caption}
              </div>
            )}
            <p className="relative text-[15px] sm:text-base font-semibold text-[#1E1726] leading-relaxed">
              <span className="invisible" aria-hidden="true">
                {text}
              </span>
              <span ref={typedRef} className="absolute inset-0" aria-live="polite" />
            </p>
            {!hasChoices && (
              <div
                className={`mt-2 flex justify-end text-[11px] font-extrabold text-[#F97316] transition-opacity ${
                  isTyping ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <span className="inline-flex items-center gap-1 animate-pulse">
                  Chạm hoặc Space để tiếp
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            )}
          </div>

          {hasChoices && (
            <div
              className={`px-4 sm:px-6 pb-4 pt-3 border-t border-orange-100 grid grid-cols-1 gap-2 max-h-[42dvh] overflow-y-auto transition-opacity duration-200 ${
                isTyping ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
            >
              {choices!.map((choice, index) => (
                <button
                  key={`${lineKey}:${index}`}
                  type="button"
                  onClick={() => choose(index)}
                  className={`group flex items-center justify-between gap-2 text-left rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] font-extrabold border transition ${
                    choice.highlight
                      ? 'bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white border-orange-400 shadow-sm hover:brightness-105'
                      : 'bg-white hover:bg-orange-50/90 text-[#1E1726] border-stone-200/90 hover:border-orange-300'
                  }`}
                >
                  <span className="flex items-start gap-2.5 leading-snug">
                    {index < 9 && (
                      <span
                        className={`hidden sm:inline-flex shrink-0 w-5 h-5 rounded-md items-center justify-center text-[10px] font-black ${
                          choice.highlight ? 'bg-white/25 text-white' : 'bg-orange-100 text-[#C2410C]'
                        }`}
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                    )}
                    <span>{choice.label}</span>
                  </span>
                  {choice.external ? (
                    <ExternalLink
                      className={`w-4 h-4 shrink-0 ${choice.highlight ? 'text-white' : 'text-[#F97316]'}`}
                    />
                  ) : (
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                        choice.highlight ? 'text-white' : 'text-[#F97316]'
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
