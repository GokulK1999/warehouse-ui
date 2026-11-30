import { useEffect, useState, type ReactNode } from 'react';
import { useAuth, type Role } from './auth';
import Dashboard from './Dashboard';
import Login from './Login';
import ShuttlePage from './ShuttlePage';
import WarehouseMap from './WarehouseMap';
import UsersPage from './UsersPage';

interface RouteDef {
  key: string;
  label: string;
  roles: Role[] | null; // null = every logged-in role (admin always passes)
}

const ROUTES: RouteDef[] = [
  { key: 'map', label: 'Map', roles: null },
  { key: 'shuttle', label: 'Shuttle', roles: null },
  { key: 'dashboard', label: 'Dashboard', roles: ['auditor'] },
  { key: 'users', label: 'Users', roles: [] },
];

const currentKey = () => window.location.hash.replace(/^#\/?/, '') || 'map';

function useRouteKey() {
  const [key, setKey] = useState(currentKey);
  useEffect(() => {
    const onChange = () => setKey(currentKey());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return key;
}

const allowed = (route: RouteDef, role: Role) =>
  route.roles === null || role === 'admin' || route.roles.includes(role);

export default function App() {
  const { user, loading, logout } = useAuth();
  const routeKey = useRouteKey();

  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Login />;

  const canOperate = user.role === 'technician' || user.role === 'admin';
  const visible = ROUTES.filter((r) => allowed(r, user.role));
  const route = ROUTES.find((r) => r.key === routeKey);

  let content: ReactNode;
  if (!route) {
    content = <p className="notice">That page does not exist. <a href="#/map">Go to the map</a>.</p>;
  } else if (!allowed(route, user.role)) {
    content = (
      <p className="notice" role="alert" data-testid="no-access">
        Your role ({user.role}) does not have access to this page. <a href="#/map">Go to the map</a>.
      </p>
    );
  } else if (route.key === 'map') {
    content = <WarehouseMap canOperate={canOperate} />;
  } else if (route.key === 'shuttle') {
    content = <ShuttlePage />;
  } else if (route.key === 'users') {
    content = <UsersPage />;
  } else {
    content = <Dashboard />;
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand"><span className="brand-mark" aria-hidden="true">▦</span> Warehouse</div>
          <nav className="nav" aria-label="Main">
            {visible.map((r) => (
              <a key={r.key} href={`#/${r.key}`}
                aria-current={route?.key === r.key ? 'page' : undefined}
                data-testid={`nav-${r.key}`}>
                {r.label}
              </a>
            ))}
          </nav>
          <span className="spacer" />
          <div className="user-chip">
            <span className="user-name" data-testid="current-user">{user.username}</span>
            <span className={`badge role-${user.role}`}>{user.role}</span>
          </div>
          <button className="secondary" onClick={logout}>Sign out</button>
        </div>
      </header>
      <main className="page">{content}</main>
    </>
  );
}