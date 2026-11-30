import { useState, type FormEvent } from 'react';
import { ApiError } from './api';
import { useAuth } from './auth';

// A decorative 5x5 preview of the warehouse floor (index 0 is A1).
const OCCUPIED = new Set([1, 3, 6, 7, 11, 12, 14, 17, 19, 22]);
const PREVIEW = Array.from({ length: 25 }, (_, i) =>
  i === 0 ? 'transfer' : OCCUPIED.has(i) ? 'occupied' : 'free');

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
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
    <main className="auth">
      <section className="auth-hero" aria-hidden="true">
        <h2>Every pallet. Every location. Live.</h2>
        <p>Load, unload and audit your warehouse floor from one place, with changes showing up for everyone within seconds.</p>
        <div className="mini-grid">
          {PREVIEW.map((state, i) => (
            <span key={i} className={`mini ${state}`} style={{ animationDelay: `${i * 45}ms` }} />
          ))}
        </div>
        <ul className="hero-points">
          <li>Role-based access for admins, auditors and technicians</li>
          <li>Seven-day occupancy history for audits</li>
          <li>Safe loading: no double-booked locations</li>
        </ul>
      </section>

      <section className="auth-panel">
        <div className="auth-box">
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
            <div className="input-wrap">
              <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className="reveal" aria-pressed={show}
                onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
            </div>

            {error && <p role="alert" className="error">{error}</p>}
            <button type="submit" className="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            {busy && <p className="hint">The server may take up to a minute to wake up if it has been idle.</p>}
          </form>
        </div>
      </section>
    </main>
  );
}