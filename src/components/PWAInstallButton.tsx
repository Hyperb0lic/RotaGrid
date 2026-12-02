import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, Copy, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'inline' | 'card';
}

export function PWAInstallButton({ variant = 'inline' }: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isSamsungBrowser,
    inIframe,
    install,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showGuide]);

  // Suppress button when running inside Capacitor native app or an installed standalone PWA
  if (Capacitor.isNativePlatform() || isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard may be restricted in some environments
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full min-h-[44px] px-4 rounded-xl border border-[#D8DEE8] dark:border-[#243244] bg-white dark:bg-[#121923] text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-[#17202D] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Smartphone
            className="w-4 h-4 text-[#0F5C4D] dark:text-[#2DD4BF] shrink-0"
            aria-hidden="true"
          />
          <span>
            {isInstallable ? 'Install RotaGrid App' : 'Add to phone home screen'}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F5C4D] dark:text-[#2DD4BF] hover:text-[#0B4539] dark:hover:text-[#5EEAD4] transition-colors whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Install app</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[3px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[85dvh] overflow-y-auto bg-white dark:bg-[#121923] rounded-t-3xl sm:rounded-2xl border border-[#E2E7F0] dark:border-[#243244] shadow-xl p-5 sm:p-6 pb-sheet-safe sm:pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-10 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden"
              aria-hidden="true"
            />

            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#EAEFF5] dark:border-[#1C2634]">
              <div className="flex items-center gap-3">
                <img
                  src="./pwa-192x192.png"
                  alt="RotaGrid app icon"
                  className="w-11 h-11 rounded-xl shrink-0"
                />
                <div>
                  <h2
                    id="pwa-install-guide-title"
                    className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white"
                  >
                    Install RotaGrid
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Launch full-screen &amp; view cached shifts offline
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1B2635] transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {inIframe && (
                <div className="rounded-xl bg-[#E6F4F0] dark:bg-[#0D322C] border border-[#B9E2D7] dark:border-[#19544A] px-3.5 py-2.5 text-xs text-[#0A4A3E] dark:text-[#7CE8D8]">
                  You&apos;re viewing inside an embedded preview. Copy the app link below and open it directly in your phone browser to install.
                </div>
              )}

              {isIOS ? (
                <ol className="space-y-2 list-decimal list-inside">
                  <li>
                    Tap the{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold inline-flex items-center gap-1">
                      Share <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                    </strong>{' '}
                    button in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and tap{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Add to Home Screen
                    </strong>
                    .
                  </li>
                  <li>
                    Tap{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Add
                    </strong>{' '}
                    in the top-right corner.
                  </li>
                </ol>
              ) : isSamsungBrowser ? (
                <ol className="space-y-2 list-decimal list-inside">
                  <li>
                    Open this app directly in{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Samsung Internet
                    </strong>{' '}
                    (not inside a preview frame).
                  </li>
                  <li>
                    Tap the{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Install icon (↓)
                    </strong>{' '}
                    in the address bar, or tap{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Menu (☰) → Add page to → Home screen
                    </strong>
                    .
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2 list-decimal list-inside">
                  <li>
                    Open this app directly in{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Chrome, Samsung Internet, or Safari
                    </strong>
                    .
                  </li>
                  <li>
                    Tap the browser menu (<strong className="text-slate-900 dark:text-white">⋮</strong> or <strong className="text-slate-900 dark:text-white">☰</strong>) and choose{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Install app
                    </strong>{' '}
                    or{' '}
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      Add to Home screen
                    </strong>
                    .
                  </li>
                </ol>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#0F5C4D] dark:bg-[#0D9488] text-white text-xs sm:text-sm font-medium hover:bg-[#0B4539] dark:hover:bg-[#0F766E] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Link copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      Copy app link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#D8DEE8] dark:border-[#243244] bg-white dark:bg-[#17202D] text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-[#1E2A3A] transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
