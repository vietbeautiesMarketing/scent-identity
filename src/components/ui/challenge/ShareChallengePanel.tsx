import { Copy, Download, Loader2, Swords, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildChallengeUrl } from '../../../engine/shareChallenge';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import type { CraftedDiffuser } from '../../../types/fragrance';
import { trackEvent } from '../../../utils/analytics';
import { copyText } from '../../../utils/clipboard';
import { downloadIdentityCard, renderIdentityCardFile } from '../../../utils/exportIdentityCard';

function shareText(d: CraftedDiffuser): string {
  return d.challengeId && typeof d.challengeScore === 'number'
    ? `Mình pha "${d.design.customName}" được ${d.challengeScore} điểm. Bạn làm cùng đơn này thử xem có hơn không?`
    : `Mình vừa pha bình "${d.design.customName}". Đố bạn đoán được công thức!`;
}

/** Opens the phone's share sheet with the card and link, or shows them here when there is none. */
export function ShareChallengeButton({ diffuser }: { diffuser: CraftedDiffuser }) {
  const [busy, setBusy] = useState(false);
  const [fallback, setFallback] = useState<File | null | undefined>(undefined);
  const url = buildChallengeUrl(window.location.origin + window.location.pathname, diffuser);
  const text = shareText(diffuser);
  const kind = diffuser.challengeId ? 'order' : 'guess';

  const onClick = async () => {
    setBusy(true);
    try {
      const file = await renderIdentityCardFile(diffuser, { hideFormula: kind === 'guess' });
      const data: ShareData = { title: 'Miyako Home Scent Studio', text, url };
      const withFile: ShareData = file ? { ...data, files: [file] } : data;
      const canShareFile = Boolean(file && navigator.canShare?.(withFile));
      // Desktop share sheets are awkward and often missing; the panel below serves them better.
      if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
        try {
          await navigator.share(canShareFile ? withFile : data);
          trackEvent('share_card', { kind, method: 'share_sheet' });
          return;
        } catch (e) {
          if ((e as Error)?.name === 'AbortError') return;
        }
      }
      setFallback(file);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={busy}
        className="flex items-center gap-1.5 rounded-full bg-[#1C1626] text-white px-4 py-2.5 text-xs font-extrabold hover:bg-[#F97316] transition disabled:opacity-60"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
        Thách bạn bè
      </button>
      {fallback !== undefined && (
        <SharePanel
          diffuser={diffuser}
          file={fallback}
          url={url}
          text={text}
          kind={kind}
          onClose={() => setFallback(undefined)}
        />
      )}
    </>
  );
}

function SharePanel({
  diffuser,
  file,
  url,
  text,
  kind,
  onClose,
}: {
  diffuser: CraftedDiffuser;
  file: File | null;
  url: string;
  text: string;
  kind: 'order' | 'guess';
  onClose: () => void;
}) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  useEscapeClose(true, onClose);
  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div
      role="dialog"
      aria-label="Thách bạn bè"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-[#1C1626]/60 p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] max-h-[92dvh] overflow-y-auto rounded-[26px] bg-[#FFFDF9] border-2 border-orange-200 shadow-2xl p-4 space-y-3 text-studio-ink"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black leading-tight">Thách bạn bè</h2>
            <p className="text-[12px] font-semibold text-stone-600 mt-0.5">
              {kind === 'order'
                ? 'Gửi link này: bạn bè nhận cùng đơn và cố vượt điểm của bạn.'
                : 'Gửi link này: bạn bè chỉ thấy gợi ý và phải đoán công thức của bạn.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng thách bạn bè"
            className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {preview && (
          <img src={preview} alt="Thẻ mùi hương" className="mx-auto max-h-[46dvh] rounded-2xl border border-stone-200" />
        )}
        <p className="rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2 text-[12px] font-semibold">{text}</p>
        <input
          readOnly
          value={url}
          aria-label="Link thách đấu"
          onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-stone-600"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyText(`${text} ${url}`);
              setCopied(ok);
              if (ok) trackEvent('share_card', { kind, method: 'copy_link' });
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-4 py-2.5 text-xs font-black"
          >
            <Copy className="w-4 h-4" />
            {copied ? 'Đã sao chép!' : 'Sao chép link'}
          </button>
          <button
            type="button"
            onClick={() => downloadIdentityCard(diffuser, { hideFormula: kind === 'guess' })}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-extrabold"
          >
            <Download className="w-4 h-4" /> Tải ảnh
          </button>
        </div>
        {copied === false && (
          <p className="text-[11.5px] font-bold text-rose-600">Chưa sao chép được. Hãy giữ vào ô link để chép tay.</p>
        )}
      </div>
    </div>
  );
}
