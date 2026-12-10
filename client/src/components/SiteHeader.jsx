import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import { LogoutIcon, MenuIcon, XIcon } from './Icons';
import { getAgenda } from '../api/contacts';
import LogoMark from './LogoMark';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';

// Top navigation bar shown on every page of the website
export default function SiteHeader() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const [due, setDue] = useState(0);

  // Close the mobile menu whenever the page changes
  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  // Number on the Reminders link: overdue + due today + birthdays today
  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    const refresh = () => getAgenda().then((a) => !cancelled && setDue(a.counts.attention)).catch(() => {});
    refresh();
    window.addEventListener('contactly:agenda', refresh);
    return () => { cancelled = true; window.removeEventListener('contactly:agenda', refresh); };
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    toast('You have logged out');
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo">
          <LogoMark size={34} />
          Contactly
        </Link>

        <div className="header-tools">
          <ThemeToggle />
          <button
          className="menu-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <XIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>

        <div id="site-menu" className={`header-menu ${open ? 'open' : ''}`}>
          <nav className="main-nav" aria-label="Main">
            <NavLink to="/" end>Home</NavLink>
            {user ? (
              <>
                <NavLink to="/contacts">My contacts</NavLink>
                <NavLink to="/reminders" className={({ isActive }) => `nav-badge-link ${isActive ? 'active' : ''}`}>
                  Reminders
                  {due > 0 && <span className="nav-badge" aria-label={`${due} due`}>{due > 99 ? '99+' : due}</span>}
                </NavLink>
                <NavLink to="/insights">Insights</NavLink>
              </>
            ) : (
              <>
                <Link to={{ pathname: '/', hash: '#features' }}>Features</Link>
                <Link to={{ pathname: '/', hash: '#how-it-works' }}>How it works</Link>
              </>
            )}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <span className="header-user" title={user.email}>
                  <Avatar name={user.name} size="sm" />
                  {user.name.split(' ')[0]}
                </span>
                <button className="btn btn-sm" onClick={handleLogout}>
                  <LogoutIcon size={16} /> Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Sign up free</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
