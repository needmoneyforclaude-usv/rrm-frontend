import {useEffect, useState} from 'react';
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
} from 'react-router-dom';
import {clearToken, getToken} from '../api/client.js';
import {useCurrentUser} from '../hooks/useCurrentUser.js';
import NotificationsPanel from './NotificationsPanel.jsx';

const ROLE_LABELS = {
  ADMIN: 'Administrator',
  LEAD: 'Team Lead',
  MEMBER: 'Membru',
};

function initials(name) {
  return name.split(' ').filter(Boolean).slice(0, 2)
      .map((part) => part[0].toUpperCase()).join('');
}

export default function Layout() {
  const {user, loading} = useCurrentUser();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  if (!getToken()) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    clearToken();
    window.location.assign('/login');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="container topbar-inner">
          <button type="button" className="menu-button"
            aria-label="Meniu" aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}>
            &#9776;
          </button>
          <span className="app-title">Research Resource Manager</span>
          <div className="topbar-right">
            {user && <NotificationsPanel />}
            {user && (
              <Link to="/profile" className="avatar" title={
                `${user.name} (${ROLE_LABELS[user.role] || user.role})`}>
                {initials(user.name)}
              </Link>
            )}
          </div>
        </div>
      </header>
      <div className="container app-body">
        <aside className={menuOpen ? 'sidebar sidebar-open' : 'sidebar'}>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" end>Dashboard</NavLink>
          )}
          <NavLink to="/" end>Catalog resurse</NavLink>
          {user?.team_id && (
            <NavLink to="/reservations">Rezervarile echipei</NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin/requests">Cereri rezervare</NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin/calendar">Calendar rezervari</NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin/reservations">Toate rezervarile</NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin/maintenance">Gestionare resurse</NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin/users">Utilizatori</NavLink>
          )}
          <NavLink to="/profile">Profilul meu</NavLink>
          <button type="button" className="sidebar-link"
            onClick={handleLogout}>
            Deconectare
          </button>
          {user && (
            <div className="sidebar-user">
              <strong>{user.name}</strong>
              <span className="muted">{ROLE_LABELS[user.role]}</span>
            </div>
          )}
        </aside>
        <main className="content">
          <Outlet context={{user, loading}} />
        </main>
      </div>
    </div>
  );
}
