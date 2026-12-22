import { useEffect, useState } from 'react';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { isPlaceholderName, MAX_PLAYER_NAME_LENGTH } from '../../../utils/chatSafety';

/** Edits a draft and saves on Enter or when leaving the field, not on every key. */
export function PlayerNameField() {
  const playerName = useWorkshopStore((s) => s.playerName);
  const renamePlayer = useWorkshopStore((s) => s.renamePlayer);
  const [draft, setDraft] = useState(playerName);
  useEffect(() => setDraft(playerName), [playerName]);

  return (
    <input
      type="text"
      maxLength={MAX_PLAYER_NAME_LENGTH}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (isPlaceholderName(draft)) setDraft(playerName);
        else if (draft !== playerName) void renamePlayer(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur();
      }}
      aria-label="Tên nhân vật"
      placeholder="Tên của bạn..."
      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-studio-ink focus:outline-none focus:ring-2 focus:ring-orange-300"
    />
  );
}
