import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { usePageTitle } from '../hooks/usePageTitle';
import { RiverIllustration } from '../components/RiverIllustration';
import { linkClass, primaryButton, secondaryButton } from '../components/ui';
import type { Campaign, Programme, Resource } from '../types';

const rand = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 });

interface HomeData {
  resources: Resource[] | null;
  programmes: Programme[] | null;
  campaign: Campaign | null | undefined;
}

export function HomePage() {
  usePageTitle();
  const [data, setData] = useState<HomeData>({ resources: null, programmes: null, campaign: undefined });

  // Each tile loads on its own, so one failing request does not blank the page.
  useEffect(() => {
    api.resources().then((r) => setData((d) => ({ ...d, resources: r.data }))).catch(() => setData((d) => ({ ...d, resources: [] })));
    api.programmes().then((r) => setData((d) => ({ ...d, programmes: r.data }))).catch(() => setData((d) => ({ ...d, programmes: [] })));
    api.campaigns().then((r) => setData((d) => ({ ...d, campaign: r.data[0] ?? null }))).catch(() => setData((d) => ({ ...d, campaign: null })));
  }, []);

  const { resources, programmes, campaign } = data;
  const progress = campaign ? Math.min((Number(campaign.current_amount) / Number(campaign.goal_amount)) * 100, 100) : 0;

  return (
    <div className="space-y-16">
      {/* ------------------------------------------------------------ hero */}
      <section className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full bg-sun-soft px-3 py-1 text-sm font-semibold text-sun-ink">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-sun" />
            Your neighbourhood hub
          </p>
          <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-ink md:text-6xl">
            A place for everyone in <em className="text-brand-ink">Riverside</em>.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-muted">
            Join youth and skills programmes, book a room or equipment for your group, and help keep food parcels moving to
            families who need them.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className={`${primaryButton} px-6 py-3`} to="/facilities">
              Book a space
            </Link>
            <Link className={`${secondaryButton} px-6 py-3 text-base`} to="/donate">
              Support the food drive
            </Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-lift md:aspect-[5/4]">
          <RiverIllustration />
        </div>
      </section>

      {/* ------------------------------------------------------------ bento */}
      <section aria-labelledby="offer-heading">
        <h2 id="offer-heading" className="font-display text-3xl font-semibold tracking-tight">
          What's on at Riverside
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-6">
          {/* Spaces */}
          <article className="rounded-3xl border border-line bg-surface p-6 shadow-card md:col-span-3 md:row-span-2">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-ink">Rooms & equipment</p>
            <h3 className="mt-2 font-display text-2xl font-semibold">Spaces for your group</h3>
            <p className="mt-2 text-ink-muted">See live availability, then request a time. Staff confirm every booking.</p>
            <ul className="mt-5 divide-y divide-line">
              {resources === null &&
                [0, 1, 2].map((i) => (
                  <li key={i} aria-hidden="true" className="py-3">
                    <div className="h-4 w-2/3 animate-shimmer rounded-full bg-[linear-gradient(90deg,var(--surface-muted)_25%,var(--line)_50%,var(--surface-muted)_75%)] bg-[length:200%_100%]" />
                  </li>
                ))}
              {resources?.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link to={`/facilities/${r.id}`} className="group flex items-center justify-between gap-3 rounded-xl py-3">
                    <span>
                      <span className="font-semibold text-ink group-hover:text-brand-ink">{r.name}</span>
                      <span className="block text-sm text-ink-muted">
                        {r.type === 'room' ? `Room · up to ${r.capacity} people` : `Equipment · ${r.capacity} available`}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-ink-muted transition-transform group-hover:translate-x-1 group-hover:text-brand-ink">
                      →
                    </span>
                  </Link>
                </li>
              ))}
              {resources?.length === 0 && <li className="py-3 text-ink-muted">Facilities will be listed here soon.</li>}
            </ul>
            <Link to="/facilities" className={`mt-4 inline-block ${linkClass}`}>
              All facilities
            </Link>
          </article>

          {/* Campaign */}
          <article className="relative overflow-hidden rounded-3xl bg-brand p-6 text-on-brand shadow-card md:col-span-3 dark:border dark:border-line dark:bg-brand-soft dark:text-ink">
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-sun opacity-25 dark:opacity-15" />
            <p className="text-sm font-semibold uppercase tracking-[0.14em] opacity-80">Campaign</p>
            {campaign === undefined && <p className="mt-2">Loading the current campaign…</p>}
            {campaign === null && <p className="mt-2 font-display text-2xl font-semibold">Donations open soon.</p>}
            {campaign && (
              <>
                <h3 className="mt-2 font-display text-2xl font-semibold">{campaign.title}</h3>
                <div
                  className="mt-5 h-3 overflow-hidden rounded-full bg-on-brand/20 dark:bg-ink/15"
                  role="progressbar"
                  aria-label={`${campaign.title} progress`}
                  aria-valuenow={Math.round(progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full rounded-full bg-sun transition-[width] duration-700" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-3 text-sm">
                  <strong className="text-base">{rand.format(Number(campaign.current_amount))}</strong> raised of{' '}
                  {rand.format(Number(campaign.goal_amount))}
                </p>
                <Link to="/donate" className="mt-4 inline-flex rounded-full bg-on-brand px-4 py-2 text-sm font-semibold text-brand transition hover:opacity-90 dark:bg-brand dark:text-on-brand">
                  Donate now
                </Link>
              </>
            )}
          </article>

          {/* Membership */}
          <article className="relative overflow-hidden rounded-3xl border border-line bg-sun-soft p-6 shadow-card md:col-span-3 dark:bg-surface">
            <div aria-hidden="true" className="absolute -bottom-16 -right-12 hidden h-44 w-44 rounded-full bg-sun opacity-10 blur-2xl dark:block" />
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-sun-ink">Membership</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-ink">Free for your first year</h3>
            <p className="mt-2 text-ink-muted">
              Members book facilities online and get updates about their bookings. Ask staff about Standard and Family tiers.
            </p>
            <Link to="/signup" className={`mt-4 inline-block ${linkClass}`}>
              Become a member
            </Link>
          </article>
        </div>
      </section>

      {/* ------------------------------------------------------------ programmes */}
      <section aria-labelledby="programmes-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="programmes-heading" className="font-display text-3xl font-semibold tracking-tight">
            Programmes
          </h2>
          <p className="text-ink-muted">Drop in or ask at the front desk to join.</p>
        </div>
        {programmes === null && <p className="mt-6 text-ink-muted">Loading programmes…</p>}
        {programmes?.length === 0 && <p className="mt-6 text-ink-muted">New programmes will be announced here.</p>}
        {programmes && programmes.length > 0 && (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {programmes.map((p, index) => (
              <li
                key={p.id}
                className="group flex animate-rise flex-col overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-card transition hover:-translate-y-1 hover:shadow-lift"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                {p.image_url ? (
                  <img src={p.image_url} alt="" loading="lazy" className="-mx-6 -mt-6 mb-0 aspect-[16/10] w-[calc(100%+3rem)] max-w-none object-cover" />
                ) : (
                  <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft font-display text-lg font-semibold text-brand-ink">
                    {p.title.charAt(0)}
                  </span>
                )}
                <h3 className="mt-4 font-display text-xl font-semibold">{p.title}</h3>
                {p.schedule && <p className="mt-1 text-sm font-semibold text-brand-ink">{p.schedule}</p>}
                {p.description && <p className="mt-2 text-sm text-ink-muted">{p.description}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
