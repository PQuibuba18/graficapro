import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import './Topbar.css';

const routeTitles = {
  '/': 'Dashboard',
  '/clientes': 'Clientes',
  '/produtos': 'Produtos',
  '/pedidos': 'Pedidos',
  '/producao': 'Produção',
  '/financeiro': 'Financeiro',
  '/estoque': 'Estoque',
  '/relatorios': 'Relatórios',
  '/usuarios': 'Usuários',
  '/perfil': 'Perfil',
};

export default function Topbar({ onMenuToggle }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);

  const title = routeTitles[location.pathname] ||
    (location.pathname.startsWith('/pedidos/') ? 'Detalhes do Pedido' : 'GraficaPro');

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.data || []);
      setUnread(data.unreadCount || 0);
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/all/read');
      setUnread(0);
      setNotifications((n) => n.map((item) => ({ ...item, read: true })));
    } catch {}
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="menu-toggle" onClick={onMenuToggle} aria-label="Menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <h1 className="topbar-title">{title}</h1>
      </div>

      <div className="topbar-right">
        <button className="topbar-btn new-order-btn" onClick={() => navigate('/pedidos?new=1')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span>Novo Pedido</span>
        </button>

        <div className="notif-wrap">
          <button className="topbar-icon-btn" onClick={() => setShowNotifs(!showNotifs)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>
            </svg>
            {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
          </button>

          {showNotifs && (
            <>
              <div className="notif-backdrop" onClick={() => setShowNotifs(false)} />
              <div className="notif-panel">
                <div className="notif-header">
                  <span>Notificações</span>
                  {unread > 0 && <button className="mark-read-btn" onClick={markAllRead}>Marcar todas como lidas</button>}
                </div>
                <div className="notif-list">
                  {notifications.length === 0 ? (
                    <div className="notif-empty">Nenhuma notificação</div>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <div key={n.id} className={`notif-item ${!n.read ? 'unread' : ''} type-${n.type}`}>
                        <div className="notif-dot" />
                        <div className="notif-content">
                          <div className="notif-title">{n.title}</div>
                          <div className="notif-msg">{n.message}</div>
                          <div className="notif-time">{new Date(n.createdAt).toLocaleString('pt-BR')}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
