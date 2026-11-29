import { useState, type FormEvent } from 'react';
import { ApiError } from './api';
import { useAuth } from './auth';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="login-brand">
        <div className="brand-mark" aria-hidden="true">▦</div>
        <h1>Warehouse Management</h1>
        <p>Sign in to continue</p>
      </div>
      <form onSubmit={onSubmit} className="card">
        <label htmlFor="username">Username</label>
        <input id="username" autoComplete="username" value={username}
          onChange={(e) => setUsername(e.target.value)} required />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} required />
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {busy && <p className="hint">The server may take up to a minute to wake up if it has been idle.</p>}
      </form>
    </main>
  );
}