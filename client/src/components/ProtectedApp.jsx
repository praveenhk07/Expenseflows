import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  ['/', 'Overview'],
  ['/khata', 'Khatabook'],
  ['/passbook', 'Passbook'],
  ['/analytics', 'Analytics'],
  ['/accounts', 'Accounts']
];

export default function ProtectedApp() {
  const { user, loading, signOut } = useAuth();
  if (loading) return <div className="loading-screen">Opening your ledger…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">K</span><span>khataflow<small>PERSONAL FINANCE</small></span></div>
        <nav>{links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}</nav>
        <div className="sidebar-bottom"><span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span><div className="user-name">{user.name}<small>{user.email}</small></div><button className="icon-button" onClick={signOut} aria-label="Sign out">↗</button></div>
      </aside>
      <main className="main-content"><Outlet /></main>
    </div>
  );
}
