import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Campaign } from '../types';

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

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Support the food-parcel drive</h1>
      {campaign && (
        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">{campaign.title}</h2>
          <p className="mt-2 text-slate-600">Goal: R{Number(campaign.goal_amount).toLocaleString()}</p>
          <div className="mt-5 h-4 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-emerald-600" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-sm">{progress.toFixed(0)}% of the goal</p>
        </section>
      )}

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <label className="block">Donation amount (ZAR)
          <input className="mt-1 w-full rounded-lg border p-3" type="number" min="1" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />
        </label>
        <label className="flex gap-3"><input type="checkbox" checked={pledge} onChange={e => setPledge(e.target.checked)} /> Adopt a food parcel as a recurring pledge intent</label>
        {error && <p className="text-red-600">{error}</p>}
        {message && <p className="text-emerald-700">{message}</p>}
        <button className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white">Record donation</button>
      </form>
    </div>
  );
}
