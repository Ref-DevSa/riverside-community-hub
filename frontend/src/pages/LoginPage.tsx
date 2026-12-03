import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { inputClass, primaryButton } from '../components/ui';
import { AuthShell } from '../components/AuthShell';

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
    <AuthShell title="Member login">
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="block">
          <span className="text-sm font-semibold">Email</span>
          <input className={`mt-1.5 ${inputClass}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Password</span>
          <input
            className={`mt-1.5 ${inputClass}`}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger-ink">
            {error}
          </p>
        )}
        {unverified && (
          <div className="text-sm">
            <button type="button" onClick={resend} className="font-semibold underline">
              Resend verification email
            </button>
            <p aria-live="polite" className="mt-2 text-ink-muted">
              {resendMessage}
            </p>
          </div>
        )}
        <button type="submit" disabled={submitting} className={`${primaryButton} py-3 w-full`}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-sm">
          New here?{' '}
          <Link className="font-semibold underline" to="/signup">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
