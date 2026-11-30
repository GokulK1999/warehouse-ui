import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from './api';
import { useAuth } from './auth';
import Dialog from './Dialog';
import type { ManagedUser } from './types';

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : 'Never';

type Modal =
  | { kind: 'none' }
  | { kind: 'create' }
  | { kind: 'password'; user: ManagedUser };

function CreateDialog({ onClose, onDone }: { onClose: () => void; onDone: (m: string) => void }) {
  const [form, setForm] = useState({ username: '', password: '', role: 'technician' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError('');
    setBusy(true);
    try {
      const u = await api<ManagedUser>('/api/users/', { method: 'POST', body: form });
      onDone(`User ${u.username} created as ${u.role}.`);
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fieldErrors); setFormError(err.message); }
      else setFormError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title="Create user" onClose={onClose}>
      <form onSubmit={submit}>
        <label htmlFor="new-username">Username</label>
        <input id="new-username" value={form.username} autoComplete="off" required maxLength={150}
          aria-invalid={errors.username ? true : undefined}
          onChange={(e) => setForm({ ...form, username: e.target.value })} />
        {errors.username && <p className="field-error">{errors.username}</p>}

        <label htmlFor="new-password">Password</label>
        <input id="new-password" type="password" value={form.password} autoComplete="new-password" required
          aria-invalid={errors.password ? true : undefined}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <p className="hint">12 to 128 characters, no spaces.</p>
        {errors.password && <p className="field-error">{errors.password}</p>}

        <label htmlFor="new-role">Role</label>
        <select id="new-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="technician">Technician</option>
          <option value="auditor">Auditor</option>
        </select>
        {errors.role && <p className="field-error">{errors.role}</p>}

        {formError && <p role="alert" className="error">{formError}</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create user'}</button>
        </div>
      </form>
    </Dialog>
  );
}

function PasswordDialog({ user, onClose, onDone }: {
  user: ManagedUser; onClose: () => void; onDone: (m: string) => void;
}) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api(`/api/users/${user.id}/password/`, { method: 'POST', body: { password } });
      onDone(`Password reset for ${user.username}. They have been signed out everywhere.`);
    } catch (err) {
      setError(err instanceof ApiError ? (err.fieldErrors.password || err.message) : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Reset password: ${user.username}`} onClose={onClose}>
      <form onSubmit={submit}>
        <label htmlFor="reset-password">New password</label>
        <input id="reset-password" type="password" value={password} autoComplete="new-password" required
          onChange={(e) => setPassword(e.target.value)} />
        <p className="hint">12 to 128 characters, no spaces.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Reset password'}</button>
        </div>
      </form>
    </Dialog>
  );
}

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<ManagedUser[] | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState<Modal>({ kind: 'none' });
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setUsers(await api<ManagedUser[]>('/api/users/'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load users.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function patch(u: ManagedUser, body: Partial<Pick<ManagedUser, 'role' | 'is_active'>>, okMsg: string) {
    setBusyId(u.id);
    setError('');
    try {
      await api(`/api/users/${u.id}/`, { method: 'PATCH', body });
      setMessage(okMsg);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusyId(null);
    }
  }

  function done(msg: string) {
    setModal({ kind: 'none' });
    setMessage(msg);
    load();
  }

  if (!users) {
    return error ? <p role="alert" className="error">{error}</p> : <p className="center">Loading users…</p>;
  }

  return (
    <section>
      <div className="map-head">
        <h1>User administration</h1>
        <button type="button" onClick={() => setModal({ kind: 'create' })}>Create user</button>
      </div>

      {message && (
        <p role="status" className="success" data-testid="status-message">
          {message} <button type="button" className="link" onClick={() => setMessage('')}>Dismiss</button>
        </p>
      )}
      {error && <p role="alert" className="error">{error}</p>}

      <div className="card section">
        <div className="table-wrap">
          <table data-testid="users-table">
            <thead>
              <tr><th>Username</th><th>Role</th><th>Status</th><th>Last login</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const protectedRow = u.role === 'admin' || u.id === me?.id;
                return (
                  <tr key={u.id} data-testid={`user-row-${u.username}`}>
                    <td><strong>{u.username}</strong>{u.id === me?.id ? ' (you)' : ''}</td>
                    <td>
                      {protectedRow ? (
                        <span className={`badge role-${u.role}`}>{u.role}</span>
                      ) : (
                        <select aria-label={`Role for ${u.username}`} value={u.role}
                          disabled={busyId === u.id}
                          onChange={(e) => patch(u, { role: e.target.value as ManagedUser['role'] },
                            `${u.username} is now ${e.target.value}.`)}>
                          <option value="technician">Technician</option>
                          <option value="auditor">Auditor</option>
                        </select>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? 'status-idle' : 'status-offline'}`}>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>{fmt(u.last_login)}</td>
                    <td>
                      {protectedRow ? (
                        <span className="hint">Protected</span>
                      ) : (
                        <div className="row-actions">
                          <button type="button" className="secondary" disabled={busyId === u.id}
                            onClick={() => setModal({ kind: 'password', user: u })}>Reset password</button>
                          <button type="button" className={u.is_active ? 'danger' : ''} disabled={busyId === u.id}
                            onClick={() => patch(u, { is_active: !u.is_active },
                              `${u.username} ${u.is_active ? 'deactivated' : 'reactivated'}.`)}>
                            {u.is_active ? 'Deactivate' : 'Reactivate'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="hint">
          Admin accounts and your own account cannot be changed here. Deactivating a user ends their access
          immediately.
        </p>
      </div>

      {modal.kind === 'create' && <CreateDialog onClose={() => setModal({ kind: 'none' })} onDone={done} />}
      {modal.kind === 'password' && (
        <PasswordDialog user={modal.user} onClose={() => setModal({ kind: 'none' })} onDone={done} />
      )}
    </section>
  );
}