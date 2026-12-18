import { ChevronDown, MessageCircle, Send, Sparkles } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { useMobileTouchMode } from './MobileTouchControls';

export function WorkshopChatPanel({
  channel = 'studio',
}: {
  channel?: 'studio' | 'garden';
}) {
  const isGarden = channel === 'garden';
  const studioMessages = useWorkshopStore((s) => s.chatMessages);
  const gardenMessages = useWorkshopStore((s) => s.gardenChatMessages);
  const isStudioChatOpen = useWorkshopStore((s) => s.isChatOpen);
  const isGardenChatOpen = useWorkshopStore((s) => s.isGardenChatOpen);
  const unreadStudioCount = useWorkshopStore((s) => s.unreadChatCount);
  const unreadGardenCount = useWorkshopStore((s) => s.unreadGardenChatCount);
  const toggleStudioChat = useWorkshopStore((s) => s.toggleChatOpen);
  const toggleGardenChat = useWorkshopStore((s) => s.toggleGardenChatOpen);
  const sendStudioChat = useWorkshopStore((s) => s.sendPlayerChat);
  const sendGardenChat = useWorkshopStore((s) => s.sendGardenChat);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const studioBots = useWorkshopStore((s) => s.bots);
  const gardenBots = useWorkshopStore((s) => s.gardenBots);

  const chatMessages = isGarden ? gardenMessages : studioMessages;
  const isChatOpen = isGarden ? isGardenChatOpen : isStudioChatOpen;
  const unreadChatCount = isGarden ? unreadGardenCount : unreadStudioCount;
  const toggleChatOpen = isGarden ? toggleGardenChat : toggleStudioChat;
  const sendChat = isGarden ? sendGardenChat : sendStudioChat;
  const participantCount = (isGarden ? gardenBots.length : studioBots.length) + 1;

  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isChatOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages.length, isChatOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendChat(draft);
    setDraft('');
  };

  const latestMsg = chatMessages[chatMessages.length - 1] ?? null;
  const isTouchMode = useMobileTouchMode();

  if (!isChatOpen) {
    return (
      <div
        className={`pointer-events-auto fixed ${
          isTouchMode
            ? `z-20 ${
                isGarden
                  ? 'left-4 right-[128px] top-[max(0.875rem,env(safe-area-inset-top))]'
                  : 'left-[112px] right-4 top-[66px] safe-top'
              }`
            : 'left-4 bottom-4 z-30'
        }`}
      >
        <button
          type="button"
          onClick={toggleChatOpen}
          aria-label={isGarden ? 'Mở Chat Khu Vườn' : 'Mở Chat Phòng Workshop'}
          className={`neo-pill flex items-center gap-2 rounded-full text-xs font-extrabold text-studio-ink hover:bg-white shadow-pill overflow-hidden ${
            isTouchMode ? 'w-full h-10 px-3' : 'w-auto px-3.5 py-2'
          }`}
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <MessageCircle className="w-4 h-4 text-[#F97316] shrink-0" />

          {isTouchMode ? (
            <span
              key={latestMsg?.id ?? 'empty'}
              className="flex-1 min-w-0 text-left truncate text-[11.5px] font-bold text-studio-ink animate-chat-ticker"
            >
              {latestMsg ? (
                <>
                  <span className="font-black text-[#C2410C]">{latestMsg.senderName}: </span>
                  <span className="text-studio-ink/90">{latestMsg.text}</span>
                </>
              ) : isGarden ? (
                'Chat Khu Vườn'
              ) : (
                'Chat Phòng Workshop'
              )}
            </span>
          ) : (
            <span className="whitespace-nowrap">
              {isGarden ? 'Chat Khu Vườn' : 'Chat Phòng Workshop'}
            </span>
          )}

          {unreadChatCount > 0 && (
            <span className="shrink-0 rounded-full bg-[#F97316] text-white px-2 py-0.5 text-[10px] leading-none">
              {unreadChatCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={() => {
        if (isTouchMode) {
          toggleChatOpen();
        }
      }}
      className={
        isTouchMode
          ? 'pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/45 backdrop-blur-[2px] p-4'
          : 'pointer-events-none fixed left-4 bottom-4 z-30 block'
      }
    >
      <section
        onClick={(e) => e.stopPropagation()}
        aria-label={isGarden ? 'Khung chat khu vườn' : 'Khung chat phòng workshop'}
        className={`pointer-events-auto flex flex-col rounded-3xl bg-white/95 border border-stone-200/80 overflow-hidden ${
          isTouchMode
            ? 'w-full max-w-[360px] h-[60dvh] max-h-[460px] shadow-2xl'
            : 'w-[310px] max-h-[320px] shadow-soft'
        }`}
      >
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-stone-200/60 bg-white/50">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-extrabold text-studio-ink">
            {isGarden ? 'Garden Chat' : 'Workshop Chat'}
          </span>
          <span className="rounded-full bg-stone-100/90 px-2 py-0.5 text-[10px] font-bold text-studio-muted">
            {isGarden ? `${participantCount} ở vườn` : `${participantCount} online`}
          </span>
        </div>
        <button
          type="button"
          onClick={toggleChatOpen}
          aria-label="Thu gọn khung chat"
          className="w-6 h-6 rounded-full hover:bg-stone-200/70 flex items-center justify-center text-studio-muted hover:text-studio-ink transition"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Chat Feed */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-2 space-y-2 text-[11.5px]"
      >
        {chatMessages.map((msg) => {
          if (msg.senderKind === 'system') {
            return (
              <div
                key={msg.id}
                className="rounded-2xl bg-amber-50/90 border border-amber-200/70 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 leading-snug"
              >
                <span className="font-extrabold">{msg.senderName}: </span>
                {msg.text}
              </div>
            );
          }

          const isLocal = msg.senderKind === 'local';
          return (
            <div key={msg.id} className="flex flex-col gap-1">
              <div
                className={`rounded-2xl px-2.5 py-1.5 leading-snug border ${
                  isLocal
                    ? 'bg-orange-50/90 border-orange-200/80 text-studio-ink'
                    : 'bg-white/85 border-stone-200/70 text-studio-ink'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: msg.avatarColorHex ?? '#F9A8D4' }}
                  />
                  <span className="text-[10.5px] font-extrabold text-studio-ink">
                    {msg.senderName}
                  </span>
                </div>
                <p className="text-[11.5px] text-studio-ink/90 break-words">{msg.text}</p>
                {msg.linkedDiffuserId && (
                  <button
                    type="button"
                    onClick={() => openShowcaseInspect(msg.linkedDiffuserId!)}
                    className="mt-1 inline-flex items-center gap-1 rounded-full bg-orange-100/90 hover:bg-orange-200 text-[#C2410C] px-2 py-0.5 text-[10px] font-extrabold transition"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    Xem bình: {msg.linkedDiffuserName ?? 'Tác phẩm mới'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Chat Input */}
      <div className="px-2.5 py-2 border-t border-stone-200/60 bg-white/60">
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            maxLength={90}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={isGarden ? 'Nhắn với mọi người ở vườn...' : 'Nhắn với mọi người...'}
            className="flex-1 min-w-0 rounded-full border border-stone-200 bg-white/95 px-3 py-1.5 text-[11.5px] font-semibold text-studio-ink placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-300"
          />
          <button
            type="submit"
            aria-label="Gửi tin nhắn"
            disabled={!draft.trim()}
            className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FB923C] to-[#F97316] text-white flex items-center justify-center shrink-0 hover:brightness-105 disabled:from-orange-200 disabled:to-orange-200 disabled:text-white/95 transition"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
      </section>
    </div>
  );
}
