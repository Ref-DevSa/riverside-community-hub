import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import type { Campaign } from '../types';
import { inputClass, PageHeader, primaryButton } from '../components/ui';

const rand = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 });

export function DonatePage() {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [amount, setAmount] = useState('');
  const [pledge, setPledge] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function loadCampaign() {
    return api.campaigns().then(({ data }) => setCampaign(data[0] ?? null)).catch(e => setError(e.message));
  }

  useEffect(() => { loadCampaign(); }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setError('');

    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) return setError('Enter a donation amount greater than zero.');
    if (!campaign) return setError('There is no active campaign.');

    try {
      await api.donation({ amount: value, campaignId: campaign.id, recurringPledge: pledge });
      setMessage('Thank you. Your donation has been recorded.');
      setAmount('');
      await loadCampaign();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Donation failed');
    }
  }

  const progress = campaign ? Math.min((Number(campaign.current_amount) / Number(campaign.goal_amount)) * 100, 100) : 0;

  const presets = [50, 100, 250, 500];

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Give" title="Support the food-parcel drive">
        <p>Every donation goes to the current Riverside campaign. You can give as a guest or while logged in.</p>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <section aria-labelledby="campaign-heading" className="relative overflow-hidden rounded-3xl bg-brand p-7 text-on-brand shadow-card dark:border dark:border-line dark:bg-brand-soft dark:text-ink">
          <div aria-hidden="true" className="absolute -right-14 -top-14 h-48 w-48 rounded-full bg-sun opacity-25 dark:opacity-15" />
          <p className="text-sm font-semibold uppercase tracking-[0.14em] opacity-80">Current campaign</p>
          {!campaign && !error && <p className="mt-3">Loading the campaign…</p>}
          {campaign && (
            <>
              <h2 id="campaign-heading" className="mt-2 font-display text-3xl font-semibold">{campaign.title}</h2>
              <p className="mt-6 font-display text-4xl font-semibold">{rand.format(Number(campaign.current_amount))}</p>
              <p className="text-sm opacity-80">raised of {rand.format(Number(campaign.goal_amount))} goal</p>
              <div
                className="mt-5 h-3 overflow-hidden rounded-full bg-on-brand/20 dark:bg-ink/15"
                role="progressbar"
                aria-label="Campaign progress"
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="h-full rounded-full bg-sun transition-[width] duration-700" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-sm">{progress.toFixed(0)}% of the goal</p>
            </>
          )}
        </section>

        <form onSubmit={submit} className="space-y-5 rounded-3xl border border-line bg-surface p-7 shadow-card">
          <h2 className="font-display text-2xl font-semibold">Make a donation</h2>
          <fieldset>
            <legend className="text-sm font-semibold">Quick amounts</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {presets.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={amount === String(value)}
                  onClick={() => setAmount(String(value))}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    amount === String(value) ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line-strong text-ink hover:bg-surface-muted'
                  }`}
                >
                  R{value}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-semibold">
            Donation amount (ZAR)
            <input className={`mt-1.5 ${inputClass}`} type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="flex items-start gap-3 rounded-2xl bg-surface-muted p-4 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4" checked={pledge} onChange={(e) => setPledge(e.target.checked)} />
            <span>
              <span className="font-semibold">Adopt a food parcel</span>
              <span className="block text-ink-muted">Save this donation as a recurring monthly pledge intent.</span>
            </span>
          </label>
          {error && <p role="alert" className="text-danger-ink">{error}</p>}
          {message && <p role="status" className="animate-pop rounded-2xl bg-success-soft p-3 text-success-ink">{message}</p>}
          <button className={`${primaryButton} w-full py-3`}>Record donation</button>
        </form>
      </div>
    </div>
  );
}
