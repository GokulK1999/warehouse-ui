import { useAuth } from './auth';
import Login from './Login';

export default function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Login />;

  return (
    <>
      <header className="topbar">
        <strong>Warehouse</strong>
        <span className="spacer" />
        <span data-testid="current-user">{user.username}</span>
        <span className="badge">{user.role}</span>
        <button onClick={logout}>Sign out</button>
      </header>
      <main className="page">
        <p>Signed in. The warehouse map comes in the next part.</p>
      </main>
    </>
  );
}