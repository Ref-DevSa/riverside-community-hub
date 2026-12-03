import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [unverified, setUnverified] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  // Return to the page that sent the visitor here (e.g. a facility they wanted to book).
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setUnverified(false);
    setResendMessage('');
    if (!email || !password) return setError('Email and password are required.');

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setSubmitting(false);

    if (error) {
      // Supabase refuses login until the signup email has been verified.
      if (error.code === 'email_not_confirmed') {
        setUnverified(true);
        return setError('Please verify your email address first. Use the link we emailed you when you signed up.');
      }
      return setError(error.code === 'invalid_credentials' ? 'Incorrect email or password.' : error.message);
    }
    navigate(from, { replace: true });
  }

  async function resend() {
    setResendMessage('');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/login` }
    });
    setResendMessage(error ? error.message : `A new verification link has been sent to ${email.trim()}.`);
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Member login</h1>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <label className="block">
          <span className="font-medium">Email</span>
          <input className="mt-1 w-full rounded-lg border p-3" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="block">
          <span className="font-medium">Password</span>
          <input
            className="mt-1 w-full rounded-lg border p-3"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {unverified && (
          <div className="text-sm">
            <button type="button" onClick={resend} className="font-semibold underline">
              Resend verification email
            </button>
            <p aria-live="polite" className="mt-2 text-slate-700">
              {resendMessage}
            </p>
          </div>
        )}
        <button type="submit" disabled={submitting} className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-sm">
          New here?{' '}
          <Link className="font-semibold underline" to="/signup">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}
