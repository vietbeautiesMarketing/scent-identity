import { useEffect, useRef, useState } from 'react';
import { Cloud, CloudOff, Copy, LogOut, MonitorX, Trash2, X } from 'lucide-react';
import { isAccountFeatureEnabled, readGoogleClientId } from '../../../services/account/AccountClient';
import { renderGoogleButton } from '../../../services/account/googleIdentity';
import { copyText, isInAppBrowser } from '../../../utils/clipboard';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import type { SyncStatus } from '../../../store/accountSlice';

const SYNC_LABEL_VI: Record<SyncStatus, string> = {
  idle: 'Sẵn sàng đồng bộ',
  syncing: 'Đang lưu lên đám mây…',
  saved: 'Đã lưu lên đám mây',
  offline: 'Chưa lưu được (mất kết nối) — sẽ thử lại',
};

/** Official Google button; reads the opt-in box through a ref because GSI keeps its first callback. */
function GoogleButton({ optInRef }: { optInRef: React.MutableRefObject<boolean> }) {
  const el = useRef<HTMLDivElement>(null);
  const signIn = useWorkshopStore((s) => s.signInWithGoogle);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!el.current) return;
    let cancelled = false;
    renderGoogleButton(el.current, readGoogleClientId(), (credential) => {
      void signIn(credential, optInRef.current);
    }).catch(() => {
      if (!cancelled) setLoadError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [signIn, optInRef]);

  return (
    <div className="flex flex-col items-center gap-1">
      <div ref={el} className="min-h-[44px] w-full flex justify-center" />
      {loadError && (
        <p className="text-[11px] font-bold text-rose-600">Không tải được nút Google. Kiểm tra kết nối rồi mở lại.</p>
      )}
    </div>
  );
}

/** Google blocks sign-in inside Zalo, Messenger and TikTok, so point to a real browser instead. */
function InAppBrowserNotice() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-[12px] font-semibold text-amber-900 space-y-2">
      <p>
        Google không cho đăng nhập ngay trong Zalo, Messenger hay TikTok. Hãy sao chép link rồi mở bằng <b>Chrome</b>{' '}
        hoặc <b>Safari</b>.
      </p>
      <button
        type="button"
        onClick={async () => setCopied(await copyText(window.location.origin))}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] text-white px-3.5 py-2 text-[12px] font-black"
      >
        <Copy className="w-3.5 h-3.5" /> {copied ? 'Đã sao chép!' : 'Sao chép link game'}
      </button>
    </div>
  );
}

function OptInBox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2 rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2 text-[11.5px] font-semibold text-stone-700 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 accent-[#F97316]"
      />
      <span>
        Nhận ưu đãi và tin mới từ Miyako qua email (không bắt buộc, hủy bất cứ lúc nào). Email chỉ được lưu khi bạn tích ô này.
      </span>
    </label>
  );
}

export function AccountPanel() {
  const isOpen = useWorkshopStore((s) => s.isAccountPanelOpen);
  const setOpen = useWorkshopStore((s) => s.setAccountPanelOpen);
  const account = useWorkshopStore((s) => s.account);
  const syncStatus = useWorkshopStore((s) => s.syncStatus);
  const error = useWorkshopStore((s) => s.accountError);
  const signOut = useWorkshopStore((s) => s.signOut);
  const signOutAndWipe = useWorkshopStore((s) => s.signOutAndWipe);
  const turnOffMarketing = useWorkshopStore((s) => s.turnOffMarketing);
  const deleteAccount = useWorkshopStore((s) => s.deleteAccount);

  const [optIn, setOptIn] = useState(false);
  const optInRef = useRef(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    optInRef.current = optIn;
  }, [optIn]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmDelete(false);
      setOptIn(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setOpen]);

  if (!isOpen || !isAccountFeatureEnabled()) return null;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Tài khoản và lưu tiến trình"
      onClick={() => setOpen(false)}
      className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-[#1C1626]/45 p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-[26px] bg-[#FFFDF9] border-2 border-orange-200 shadow-2xl"
      >
        <header className="sticky top-0 z-10 bg-[#1C1626] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-orange-300">Tài khoản</p>
            <h2 className="text-lg font-black leading-tight truncate">
              {account ? `Xin chào, ${account.displayName || 'bạn'}` : 'Lưu tiến trình lên đám mây'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng bảng tài khoản"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-4 space-y-3 text-studio-ink">
          {!account ? (
            <>
              <p className="text-[12.5px] font-semibold text-stone-700 leading-relaxed">
                Bạn vẫn chơi đầy đủ mà không cần đăng nhập. Đăng nhập Google để <b>không mất tiến trình</b> khi xóa
                dữ liệu trình duyệt hay đổi máy: cấp, chuỗi đơn hàng ngày, sổ 12 Cung, tình bạn và cốt truyện được lưu lên
                đám mây.
              </p>
              {isInAppBrowser(navigator.userAgent) ? (
                <InAppBrowserNotice />
              ) : (
                <>
                  <OptInBox checked={optIn} onChange={setOptIn} />
                  <GoogleButton optInRef={optInRef} />
                </>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12px] font-bold text-emerald-800">
                {syncStatus === 'offline' ? <CloudOff className="w-4 h-4" /> : <Cloud className="w-4 h-4" />}
                <span>{SYNC_LABEL_VI[syncStatus]}</span>
              </div>

              {account.marketingOptIn ? (
                <div className="rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2 text-[11.5px] font-semibold text-stone-700 flex items-center justify-between gap-2">
                  <span>Đang nhận ưu đãi từ Miyako qua email.</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(turnOffMarketing)}
                    className="shrink-0 rounded-full border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-black hover:border-orange-300 disabled:opacity-60"
                  >
                    Hủy nhận
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <OptInBox checked={optIn} onChange={setOptIn} />
                  {optIn && (
                    <>
                      <p className="text-[11px] font-semibold text-studio-muted">
                        Xác nhận lại bằng Google để lưu email của bạn:
                      </p>
                      <GoogleButton optInRef={optInRef} />
                    </>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(signOut)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] text-white px-3.5 py-2 text-[12px] font-black disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" /> Đăng xuất
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(signOutAndWipe)}
                  title="Dành cho máy dùng chung. Tiến trình vẫn còn trên đám mây."
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-[12px] font-black hover:border-orange-300 disabled:opacity-60"
                >
                  <MonitorX className="w-3.5 h-3.5" /> Đăng xuất và xóa khỏi máy này
                </button>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 text-rose-700 px-3.5 py-2 text-[12px] font-black hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa tài khoản
                  </button>
                ) : (
                  <div className="w-full rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11.5px] font-semibold text-rose-800 space-y-2">
                    <p>
                      Xóa vĩnh viễn tài khoản, bản lưu trên đám mây và email (nếu có). Không thể hoàn tác. Tiến trình
                      trên máy này vẫn giữ.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            if (await deleteAccount()) setConfirmDelete(false);
                          })
                        }
                        className="rounded-full bg-rose-600 text-white px-3 py-1.5 text-[11.5px] font-black disabled:opacity-60"
                      >
                        Xóa vĩnh viễn
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-[11.5px] font-black"
                      >
                        Giữ lại
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {error && <p className="text-[11.5px] font-bold text-rose-600">{error}</p>}

          <p className="text-[10.5px] font-semibold text-studio-muted">
            Xem{' '}
            <a href="/privacy.html" target="_blank" rel="noreferrer" className="underline text-[#C2410C]">
              Chính sách quyền riêng tư
            </a>{' '}
            để biết Miyako lưu những gì.
          </p>
        </div>
      </div>
    </div>
  );
}
