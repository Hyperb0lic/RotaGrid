import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.25rem+var(--safe-bottom))] sm:bottom-4 left-3 right-3 sm:left-auto sm:right-4 z-40 sm:max-w-sm rounded-xl bg-[#FCF2E3] dark:bg-[#33220E] border border-[#EED3AC] dark:border-[#593B17] text-[#7C460B] dark:text-[#F8C97E] px-3.5 py-2.5 text-xs font-medium shadow-lg flex items-center gap-2"
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Offline mode — showing your saved rota</span>
    </div>
  );
}
