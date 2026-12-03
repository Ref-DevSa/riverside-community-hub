import { useId, useState } from 'react';

// Single series, so no legend: the title names it. The bar colour is the
// --chart-series token, validated separately for the light and midnight surfaces.

interface Row {
  name: string;
  count: number;
}

/** Whole-number ticks (bookings are counts) with a 1, 2 or 5 step. */
function axisTicks(max: number) {
  if (max <= 0) return [0, 1];
  const rough = Math.max(max / 4, 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? magnitude * 10;
  const top = Math.max(Math.ceil(max / step) * step, step);
  const ticks: number[] = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return ticks;
}

const plural = (n: number) => `${n} booking${n === 1 ? '' : 's'}`;

export function BookingsByResourceChart({ title, total, rows }: { title: string; total: number; rows: Row[] }) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [active, setActive] = useState<number | null>(null);
  const headingId = useId();

  const max = Math.max(0, ...rows.map((r) => r.count));
  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1];
  const maxIndex = rows.findIndex((r) => r.count === max && max > 0);

  return (
    <section aria-labelledby={headingId} className="rounded-3xl border border-line bg-surface p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="font-display text-2xl font-semibold">
            {title}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">Pending and approved bookings · {plural(total)} in total</p>
        </div>
        <div role="group" aria-label="Display as" className="flex rounded-full border border-line-strong p-0.5 text-sm">
          {(['chart', 'table'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={`rounded-full px-3 py-1 font-semibold capitalize ${
                view === option ? 'bg-brand text-on-brand' : 'text-ink-muted hover:bg-surface-muted'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-ink-muted">No active rooms or equipment yet.</p>
      ) : view === 'table' ? (
        <table className="mt-6 w-full max-w-lg text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th scope="col" className="py-2 font-semibold">Room or equipment</th>
              <th scope="col" className="py-2 text-right font-semibold">Bookings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.name}>
                <th scope="row" className="py-2 font-normal">{row.name}</th>
                <td className="py-2 text-right tabular-nums">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="mt-6 grid grid-cols-[minmax(7rem,max-content)_1fr] gap-x-4 text-sm">
          {rows.map((row, index) => {
            const width = top > 0 ? (row.count / top) * 100 : 0;
            return (
              <div key={row.name} className="contents">
                <div className="flex h-10 items-center text-ink">{row.name}</div>
                <div
                  className="relative mr-10 h-10"
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                >
                  {/* Gridlines: recessive, 1px, behind the bars. */}
                  {index === 0 &&
                    ticks.map((t) => (
                      <span
                        key={t}
                        aria-hidden="true"
                        className="pointer-events-none absolute w-px bg-line"
                        style={{ left: `${(t / top) * 100}%`, top: 0, height: `${rows.length * 2.5}rem` }}
                      />
                    ))}
                  {/* Hit target covers the whole row, bigger than the bar itself. */}
                  <button
                    type="button"
                    aria-label={`${row.name}: ${plural(row.count)}`}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    className="absolute inset-0 flex items-center rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span
                      className="block h-6 rounded-r bg-chart-series transition-[width] duration-500"
                      style={{ width: `${width}%`, minWidth: row.count > 0 ? 4 : 0 }}
                    />
                    {index === maxIndex && (
                      <span className="ml-2 font-semibold tabular-nums text-ink">{row.count}</span>
                    )}
                  </button>
                  {active === index && (
                    <div
                      role="tooltip"
                      className="pointer-events-none absolute top-8 z-10 animate-pop whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-canvas shadow-lift"
                      style={{ left: `max(0px, min(calc(${width}% - 4rem), calc(100% - 10rem)))` }}
                    >
                      {row.name}: {plural(row.count)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div aria-hidden="true" />
          <div aria-hidden="true" className="relative mr-10 mt-1 h-5 border-t border-line-strong text-xs text-ink-muted">
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute top-1 -translate-x-1/2 tabular-nums"
                style={{ left: `${(t / top) * 100}%` }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
