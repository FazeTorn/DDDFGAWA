import { Link, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import { useSkull } from '../hooks/useSkull';
import { Home, FileText, Shield, Sun, Moon, LogOut, LogIn } from 'lucide-react';
import './Navbar.css';

export default function Navbar() {
  const { user, isLoggedIn, isAdmin, logout, adminLogout } = useUser();
  const { theme, toggleTheme } = useTheme();
  const skull = useSkull();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <img src={skull} alt="Dark" className="brand-icon" />
          <span className="brand-text">DarkFortune</span>
        </Link>

        <div className="navbar-links">
          <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
            <Home size={16} />
            <span>Home</span>
          </Link>
          <Link to="/logs" className={`nav-link ${isActive('/logs') ? 'active' : ''}`}>
            <FileText size={16} />
            <span>Logs</span>
          </Link>
          {isAdmin && (
            <Link to="/admin/panel" className={`nav-link nav-admin ${isActive('/admin/panel') ? 'active' : ''}`}>
              <Shield size={16} />
              <span>Admin</span>
            </Link>
          )}
        </div>

        <div className="navbar-actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {isLoggedIn && (
            <div className="user-badge">
              <span className="user-name">{user.tornName}</span>
              <button className="btn-ghost btn-sm" onClick={logout}>
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          )}

          {isAdmin && (
            <button className="btn-ghost btn-sm admin-badge" onClick={adminLogout}>
              <img src={skull} alt="Admin" className="admin-skull-icon" />
              <span>Admin</span>
            </button>
          )}

          {!isLoggedIn && !isAdmin && (
            <Link to="/login" className="btn-primary btn-sm">
              <LogIn size={14} />
              <span>Enter</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
