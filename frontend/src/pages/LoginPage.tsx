import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  // Return to the page that sent the visitor here (e.g. a facility they wanted to book).
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!email || !password) return setError('Email and password are required.');

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setError(error.message);
    navigate(from, { replace: true });
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Member login</h1>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <label className="block">Email<input className="mt-1 w-full rounded-lg border p-3" type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="block">Password<input className="mt-1 w-full rounded-lg border p-3" type="password" value={password} onChange={e => setPassword(e.target.value)} /></label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white">Log in</button>
        <p className="text-sm">New here? <Link className="font-semibold underline" to="/signup">Create an account</Link></p>
      </form>
    </div>
  );
}
