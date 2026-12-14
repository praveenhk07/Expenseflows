import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ register = false }) {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(register ? '/auth/register' : '/auth/login', form);
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand"><span className="brand-mark">K</span> khataflow</div>
      <form className="auth-card" onSubmit={submit}>
        <div className="eyebrow">YOUR MONEY, IN ONE PLACE</div>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p>Keep your wallets, spending, and people you trust in sync.</p>
        {error && <div className="notice notice-error">{error}</div>}
        {register && <label>Your name<input required maxLength="100" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input required type="password" minLength={register ? 8 : 1} autoComplete={register ? 'new-password' : 'current-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <button className="button button-primary button-wide" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
        <div className="auth-switch">{register ? 'Already have an account?' : 'New to Khataflow?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></div>
      </form>
      <span className="auth-footer">PRIVATE BY DESIGN · MADE FOR EVERYDAY MONEY</span>
    </div>
  );
}
