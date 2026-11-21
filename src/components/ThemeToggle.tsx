import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="min-h-[36px] min-w-[36px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg border border-[#DCE2EC] dark:border-[#243142] bg-white dark:bg-[#17202D] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1E2A3A] transition-colors inline-flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C4D] dark:focus-visible:outline-[#2DD4BF]"
    >
      {isDark ? (
        <Sun className="w-4 h-4" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" aria-hidden="true" />
      )}
    </button>
  );
}

export function BrandMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="1.5"
        width="7"
        height="7"
        rx="2"
        className="fill-[#0F5C4D] dark:fill-[#2DD4BF]"
      />
      <rect
        x="11.5"
        y="1.5"
        width="7"
        height="7"
        rx="2"
        className="fill-[#0F5C4D]/25 dark:fill-[#2DD4BF]/30"
      />
      <rect
        x="1.5"
        y="11.5"
        width="7"
        height="7"
        rx="2"
        className="fill-[#0F5C4D]/25 dark:fill-[#2DD4BF]/30"
      />
      <rect
        x="11.5"
        y="11.5"
        width="7"
        height="7"
        rx="2"
        className="fill-[#0F5C4D]/65 dark:fill-[#2DD4BF]/70"
      />
    </svg>
  );
}
