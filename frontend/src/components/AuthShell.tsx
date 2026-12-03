import type { ReactNode } from 'react';
import { RiverIllustration } from './RiverIllustration';
import { usePageTitle } from '../hooks/usePageTitle';

/** Split card for login and signup: river art beside the form on wide screens. */
export function AuthShell({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  usePageTitle(title);
  return (
    <div className="mx-auto grid max-w-5xl animate-rise overflow-hidden rounded-[2rem] border border-line bg-surface shadow-lift md:grid-cols-2">
      <div className="relative hidden min-h-[520px] md:block">
        <RiverIllustration />
        <p className="absolute inset-x-8 top-8 max-w-[15rem] font-display text-2xl font-semibold leading-snug text-white drop-shadow-sm">
          Book a room, join a programme and keep up with your community.
        </p>
      </div>
      <div className="p-7 sm:p-10">
        <h1 className="font-display text-4xl font-semibold tracking-tight">{title}</h1>
        {intro && <div className="mt-2 text-ink-muted">{intro}</div>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
