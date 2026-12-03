import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { inputClass, primaryButton } from '../components/ui';
import { AuthShell } from '../components/AuthShell';
import { authErrorMessage } from '../lib/authErrors';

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

    if (error) return setError(authErrorMessage(error));
    if (data.session) navigate('/dashboard');
    else setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <div className="mx-auto max-w-md animate-rise rounded-3xl border border-line bg-surface p-8 shadow-lift" role="status">
        <h1 className="font-display text-3xl font-semibold">Check your email</h1>
        <p className="mt-3 text-ink-muted">
          We sent a verification link to <strong>{sentTo}</strong>. Open it to activate your membership, then log in.
        </p>
        <p className="mt-4 text-sm text-ink-muted">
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
    <AuthShell title="Become a member" intro="Membership starts on the Free tier and runs for 12 months. Staff can upgrade you to Standard or Family.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="block">
          <span className="text-sm font-semibold">Full name</span>
          <input className={`mt-1.5 ${inputClass}`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} required />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Email</span>
          <input className={`mt-1.5 ${inputClass}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Phone (optional)</span>
          <input className={`mt-1.5 ${inputClass}`} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" maxLength={30} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Password</span>
          <input
            className={`mt-1.5 ${inputClass}`}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            aria-describedby="password-hint"
            required
          />
          <span id="password-hint" className="mt-1 block text-sm text-ink-muted">
            At least 8 characters.
          </span>
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger-ink">
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting} className={`${primaryButton} py-3 w-full`}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-sm">
          Already a member?{' '}
          <Link className="font-semibold underline" to="/login">
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
