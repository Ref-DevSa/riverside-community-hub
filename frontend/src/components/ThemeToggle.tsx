import { useTheme } from '../hooks/useTheme';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const midnight = theme === 'midnight';

  return (
    <button
      type="button"
      aria-pressed={midnight}
      aria-label="Midnight theme"
      title={midnight ? 'Switch to the light theme' : 'Switch to the midnight theme'}
      onClick={() => setTheme(midnight ? 'light' : 'midnight')}
      className="group relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
    >
      {/* Sun and moon swap with a short rotate/fade. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`absolute h-5 w-5 transition-all duration-300 ${midnight ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`absolute h-5 w-5 transition-all duration-300 ${midnight ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}
