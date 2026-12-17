import { createContext, useContext, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, Bell, Inbox, LayoutDashboard, ListChecks, Menu, Tag, UserCircle2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/constants';
import { initials } from '../utils/format';
import NotificationBell from './NotificationBell';

const LayoutContext = createContext({ openNav: () => {} });

const ADMIN_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/complaints', label: 'All complaints', icon: ListChecks },
  { to: '/users', label: 'User accounts', icon: Users },
  { to: '/categories', label: 'Categories and departments', icon: Tag },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];

const DEPT_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/complaints', label: 'Assigned complaints', icon: Inbox },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Close the mobile menu after moving to another page
  useEffect(() => setNavOpen(false), [location.pathname]);

  const items = isAdmin ? ADMIN_NAV : DEPT_NAV;
  const roleLine = isAdmin ? ROLE_LABELS.admin : user?.department?.name || 'Department';

  const signOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <LayoutContext.Provider value={{ openNav: () => setNavOpen(true) }}>
      <div className={`shell${navOpen ? ' nav-open' : ''}`}>
        <aside className="sidebar" aria-label="Sidebar">
          <NavLink to="/" className="brand" aria-label="UPTMCares home">
            <img src="/uptmcares-logo-white.png" alt="UPTMCares, Universiti Poly-Tech Malaysia" className="brand-logo" />
          </NavLink>
          <nav className="nav" aria-label="Main">
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
                <Icon size={20} strokeWidth={1.8} aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-foot">
            <NavLink to="/profile" className="me">
              <span className="avatar" aria-hidden>{initials(user?.name)}</span>
              <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span className="me-name">{user?.name}</span>
                <span className="me-role">{roleLine}</span>
              </span>
              <UserCircle2 size={18} style={{ marginLeft: 'auto' }} aria-hidden />
            </NavLink>
            <button type="button" className="signout" onClick={signOut}>Sign out</button>
          </div>
        </aside>
        {navOpen && <div className="nav-scrim" onClick={() => setNavOpen(false)} aria-hidden />}
        <div className="main">
          <Outlet />
        </div>
      </div>
    </LayoutContext.Provider>
  );
}

// The white bar at the top of every page: title, subtitle, page actions and the bell.
export function PageHeader({ title, sub, children }) {
  const { openNav } = useContext(LayoutContext);
  useEffect(() => {
    document.title = `${title} · UPTMCares`;
  }, [title]);

  return (
    <header className="topbar">
      <div className="row" style={{ gap: 12, flexWrap: 'nowrap', minWidth: 0 }}>
        <button type="button" className="icon-btn menu-btn" onClick={openNav} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div style={{ minWidth: 0 }}>
          <h1>{title}</h1>
          {sub && <div className="sub">{sub}</div>}
        </div>
      </div>
      <div className="topbar-actions">
        {children}
        <NotificationBell />
      </div>
    </header>
  );
}
