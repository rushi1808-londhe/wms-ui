import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import icon from '../../assets/wms-icon.svg';
import logo from '../../assets/wms-logo.svg';
import { useAuth } from '../../features/auth/AuthContext';
import { UAM_TABS } from '../../features/uam/UamLayout';
import { GlobalLoader } from './GlobalLoader';
import { Icon, type IconName } from './icons';
import { ProfileMenu } from './ProfileMenu';

interface NavItem { to: string; label: string; icon: IconName; anyOf: string[] }

// design.md §11: Map, Shuttle, Dashboard, UAM (Users/Roles/Modules/Permissions as tabs), filtered by permission.
const NAV: NavItem[] = [
  { to: '/', label: 'Map', icon: 'map', anyOf: ['warehouse.view'] },
  { to: '/shuttle', label: 'Shuttle', icon: 'shuttle', anyOf: ['shuttle.view'] },
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard', anyOf: ['dashboard.view'] },
  { to: '/uam', label: 'UAM', icon: 'roles', anyOf: UAM_TABS.map((t) => t.permission) },
];

const COLLAPSED_KEY = 'wms.sidebar.collapsed';
const PHONE = '(max-width: 767px)';

/** Remembered per browser; storage can be unavailable (private mode), so failures just fall back. */
function initialCollapsed(): boolean {
  try {
    const saved = localStorage.getItem(COLLAPSED_KEY);
    if (saved !== null) return saved === '1';
  } catch { /* no storage: use the screen-size default */ }
  return window.innerWidth < 1200;
}

const fullLabel = (item: NavItem) => (item.to === '/uam' ? 'UAM – User Access Management' : item.label);

export function AppShell() {
  const { user, can, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setDrawerOpen(false), [location.pathname]);
  useEffect(() => {
    try { localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0'); } catch { /* ignore */ }
  }, [collapsed]);

  // One button: collapses the rail on desktop, opens the drawer on phones.
  const toggle = () => (window.matchMedia(PHONE).matches ? setDrawerOpen(true) : setCollapsed((c) => !c));
  const items = NAV.filter((item) => item.anyOf.some(can));

  return (
    <div className={`shell ${collapsed ? 'collapsed' : ''}`}>
      {drawerOpen && <div className="scrim" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}
      <aside id="sidebar" className={`sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-head">
          <img className="logo-full" src={logo} alt="WMS — Warehouse Management" />
          <img className="logo-icon" src={icon} alt="WMS" />
        </div>
        <nav className="nav">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} title={fullLabel(item)}
              aria-label={collapsed ? fullLabel(item) : undefined}>
              <Icon name={item.icon} /> <span className="nav-text">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="nav-item signout" onClick={logout} title="Sign out" aria-label="Sign out">
            <Icon name="logout" /> <span className="nav-text">Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <div className="topbar-start">
            <button type="button" className="btn btn-icon" onClick={toggle} aria-controls="sidebar"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed || drawerOpen}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              <Icon name="sidebar" />
            </button>
            <img className="topbar-logo" src={logo} alt="WMS" />
          </div>
          <div className="topbar-end">
            <GlobalLoader />
            {user && <ProfileMenu user={user} onSignOut={logout} />}
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
