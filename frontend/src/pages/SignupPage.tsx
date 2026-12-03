import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const PHONE_PATTERN = /^[+0-9 ()-]{7,30}$/;

export function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email address.');
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) return setError('Enter a valid phone number, e.g. 082 123 4567.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');

    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim(), phone: phone.trim() || undefined },
        // The verification link brings the member back to the login page.
        emailRedirectTo: `${window.location.origin}/login`
      }
    });
    setSubmitting(false);

    if (error) return setError(error.message);
    if (data.session) navigate('/dashboard');
    else setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <div className="mx-auto max-w-md rounded-xl bg-white p-6 shadow-sm" role="status">
        <h1 className="text-2xl font-bold">Check your email</h1>
        <p className="mt-3 text-slate-700">
          We sent a verification link to <strong>{sentTo}</strong>. Open it to activate your membership, then log in.
        </p>
        <p className="mt-4 text-sm text-slate-600">
          No email after a few minutes? Check your spam folder, or{' '}
          <Link to="/login" className="font-semibold underline">
            resend it from the login page
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Become a member</h1>
      <p className="mt-2 text-slate-600">Membership starts on the Free tier and runs for 12 months. Staff can upgrade you to Standard or Family.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <label className="block">
          <span className="font-medium">Full name</span>
          <input className="mt-1 w-full rounded-lg border p-3" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} required />
        </label>
        <label className="block">
          <span className="font-medium">Email</span>
          <input className="mt-1 w-full rounded-lg border p-3" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="block">
          <span className="font-medium">Phone (optional)</span>
          <input className="mt-1 w-full rounded-lg border p-3" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" maxLength={30} />
        </label>
        <label className="block">
          <span className="font-medium">Password</span>
          <input
            className="mt-1 w-full rounded-lg border p-3"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            aria-describedby="password-hint"
            required
          />
          <span id="password-hint" className="mt-1 block text-sm text-slate-600">
            At least 8 characters.
          </span>
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting} className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-sm">
          Already a member?{' '}
          <Link className="font-semibold underline" to="/login">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
