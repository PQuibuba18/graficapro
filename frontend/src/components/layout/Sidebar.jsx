import { NavLink, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import './Sidebar.css';

const navItems = [
  { to: '/',           icon: '⊞',  label: 'Dashboard',   exact: true },
  { to: '/pedidos',    icon: '📋',  label: 'Pedidos' },
  { to: '/clientes',   icon: '👥',  label: 'Clientes' },
  { to: '/producao',   icon: '🖨️',  label: 'Produção' },
  { to: '/financeiro', icon: '💰',  label: 'Financeiro' },
  { to: '/estoque',    icon: '📦',  label: 'Estoque' },
  { to: '/produtos',   icon: '🏷️',  label: 'Produtos' },
  { to: '/relatorios', icon: '📊',  label: 'Relatórios' },
  { to: '/usuarios',   icon: '👤',  label: 'Usuários',   roles: ['admin'] },
];

export default function Sidebar({ open, onClose }) {
  const location = useLocation();
  const { user, logout, hasRole } = useAuthStore();

  const roleLabel = {
    admin: 'Administrador',
    atendente: 'Atendente',
    producao: 'Produção',
    financeiro: 'Financeiro',
    designer: 'Designer',
  };

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">GP</div>
          <div>
            <div className="brand-name">GraficaPro</div>
            <div className="brand-sub">Manager</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">MENU</div>
          {navItems.map((item) => {
            if (item.roles && !hasRole(...item.roles)) return null;
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
                {isActive && <span className="nav-indicator" />}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/perfil" className="user-block" onClick={onClose}>
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{roleLabel[user?.role] || user?.role}</div>
            </div>
          </NavLink>
          <button className="logout-btn" onClick={logout} title="Sair">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </aside>
    </>
  );
}
