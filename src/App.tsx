import { useAuth } from './auth';
import Login from './Login';
import WarehouseMap from './WarehouseMap';

export default function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Login />;

  const canOperate = user.role === 'technician' || user.role === 'admin';

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand"><span className="brand-mark" aria-hidden="true">▦</span> Warehouse</div>
          <span className="spacer" />
          <div className="user-chip">
            <span className="user-name" data-testid="current-user">{user.username}</span>
            <span className={`badge role-${user.role}`}>{user.role}</span>
          </div>
          <button className="secondary" onClick={logout}>Sign out</button>
        </div>
      </header>
      
      <main className="page">
        <WarehouseMap canOperate={canOperate} />
      </main>
    </>
  );
}