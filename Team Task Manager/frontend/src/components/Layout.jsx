import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconDashboard, IconLogout, IconProjects, IconTasks } from './Icons';

export default function Layout() {
  const { user, logout } = useAuth();
  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="logo-icon">
            <IconTasks />
          </div>
          Team<span>Task</span>
        </div>
        <nav>
          <NavLink to="/" end>
            <IconDashboard />
            Dashboard
          </NavLink>
          <NavLink to="/projects">
            <IconProjects />
            Projects
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{initial}</div>
            <div>
              <div className="name">{user?.name}</div>
              <div className="email">{user?.email}</div>
            </div>
          </div>
          <button type="button" className="nav-link" onClick={logout}>
            <IconLogout />
            Sign out
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
