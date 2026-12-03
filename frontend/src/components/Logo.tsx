/** Riverside mark: a sun rising over the river. Decorative; the name is text. */
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="9" className="fill-brand" />
      <circle cx="21.5" cy="10.5" r="4.5" className="fill-sun" />
      <path d="M4 18.5c3.2-2.6 6.6-2.6 10 0s6.8 2.6 10 0 5.4-1.6 6-1.2" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-on-brand" />
      <path d="M4 24.5c3.2-2.6 6.6-2.6 10 0s6.8 2.6 10 0 5.4-1.6 6-1.2" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-brand-soft" />
    </svg>
  );
}
