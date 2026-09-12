import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!email.includes('@')) return setError('Please enter a valid email.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name.trim() } }
    });

    if (error) return setError(error.message);
    if (data.session) navigate('/dashboard');
    else setMessage('Account created. Check your email to verify your account.');
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Become a member</h1>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <label className="block">Full name<input className="mt-1 w-full rounded-lg border p-3" value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="block">Email<input className="mt-1 w-full rounded-lg border p-3" type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="block">Password<input className="mt-1 w-full rounded-lg border p-3" type="password" value={password} onChange={e => setPassword(e.target.value)} /></label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-emerald-700">{message}</p>}
        <button className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white">Create account</button>
        <p className="text-sm">Already a member? <Link className="font-semibold underline" to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
