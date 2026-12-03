import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { errorMessage } from '../lib/format';
import type { Profile } from '../types';

const PHONE_PATTERN = /^[+0-9 ()-]{7,30}$/;

/** Members edit their own contact details. Tier, expiry and email are admin-managed. */
export function ProfileForm({ profile, onSaved }: { profile: Profile; onSaved: (profile: Profile) => void }) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    if (fullName.trim().length < 2) return setError('Please enter your full name.');
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) return setError('Enter a valid phone number, e.g. 082 123 4567.');
    setError('');
    setSaving(true);
    try {
      const result = await api.updateProfile({ fullName: fullName.trim(), phone: phone.trim() || null });
      onSaved(result.data);
      setMessage('Your details have been saved.');
    } catch (e) {
      setError(errorMessage(e, 'Could not save your details'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="profile-heading" className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 id="profile-heading" className="text-xl font-bold">
        My details
      </h2>
      <form onSubmit={submit} noValidate className="mt-4 grid gap-4 md:grid-cols-3">
        <label className="block">
          <span className="font-medium">Full name</span>
          <input
            className="mt-1 w-full rounded-lg border p-3"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            maxLength={120}
            required
          />
        </label>
        <label className="block">
          <span className="font-medium">Phone (optional)</span>
          <input
            className="mt-1 w-full rounded-lg border p-3"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            maxLength={30}
          />
        </label>
        <div className="block">
          <span className="font-medium">Email</span>
          <p className="mt-1 rounded-lg border bg-slate-50 p-3 text-slate-700">{profile.contact_email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 md:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save details'}
          </button>
          <div aria-live="polite">
            {message && <p className="text-emerald-800">{message}</p>}
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
