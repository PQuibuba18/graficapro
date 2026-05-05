import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../services/api';
import { Loader, StatusBadge, formatCurrency, formatDate, isOverdue } from '../components/common';
import './DashboardPage.css';

const COLORS = ['#4f46e5','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6','#ec4899'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboard = async () => {
    try {
      const { data: d } = await api.get('/dashboard/metrics');
      setData(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader />;

  const m = data?.metrics || {};
  const charts = data?.charts || {};

  const metrics = [
    { label: 'Pedidos Hoje',      value: m.ordersToday,      icon: '📋', color: '#4f46e5', bg: '#eef2ff', sub: 'novos pedidos' },
    { label: 'Pendentes',         value: m.ordersPending,    icon: '⏳', color: '#f59e0b', bg: '#fef3c7', sub: 'aguardando ação' },
    { label: 'Em Produção',       value: m.ordersInProduction,icon:'🖨️', color: '#3b82f6', bg: '#dbeafe', sub: 'em andamento' },
    { label: 'Entregues',         value: m.ordersDelivered,  icon: '✅', color: '#10b981', bg: '#d1fae5', sub: 'concluídos total' },
    { label: 'Faturamento Mensal',value: formatCurrency(m.monthlyRevenue), icon: '💰', color: '#10b981', bg: '#d1fae5', sub: 'este mês' },
    { label: 'Clientes',          value: m.clientsCount,     icon: '👥', color: '#8b5cf6', bg: '#ede9fe', sub: 'cadastrados' },
    { label: 'Atrasados',         value: m.overdueOrders,    icon: '🔴', color: '#ef4444', bg: '#fee2e2', sub: 'pedidos vencidos', alert: m.overdueOrders > 0 },
    { label: 'Estoque Baixo',     value: m.lowStockCount,    icon: '📦', color: '#f59e0b', bg: '#fef3c7', sub: 'itens críticos', alert: m.lowStockCount > 0 },
  ];

  return (
    <div className="dashboard">
      {/* Metrics */}
      <div className="metric-grid">
        {metrics.map((metric) => (
          <div key={metric.label} className={`metric-card ${metric.alert ? 'metric-alert' : ''}`}>
            <div className="metric-icon" style={{ background: metric.bg, color: metric.color }}>
              {metric.icon}
            </div>
            <div className="metric-info">
              <div className="metric-label">{metric.label}</div>
              <div className="metric-value" style={{ color: metric.alert ? '#ef4444' : undefined }}>
                {metric.value ?? 0}
              </div>
              <div className="metric-sub">{metric.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="dashboard-charts">
        {/* Revenue Area */}
        <div className="card chart-card chart-main">
          <div className="card-header">
            <span className="card-title">Faturamento do Mês</span>
            <span className="chart-total">{formatCurrency(m.monthlyRevenue)}</span>
          </div>
          <div className="card-body" style={{ padding: '16px 16px 8px' }}>
            {charts.dailyRevenue?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={charts.dailyRevenue} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => new Date(d).getDate()} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v) => formatCurrency(v)} labelFormatter={(d) => formatDate(d)} />
                  <Area type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={2.5} fill="url(#revGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-empty">Sem dados de faturamento neste mês</div>
            )}
          </div>
        </div>

        {/* Orders by Status Pie */}
        <div className="card chart-card chart-side">
          <div className="card-header"><span className="card-title">Pedidos por Status</span></div>
          <div className="card-body" style={{ padding: '16px' }}>
            {charts.ordersByStatus?.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={charts.ordersByStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                      {charts.ordersByStatus.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n.replace(/_/g,' ')]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pie-legend">
                  {charts.ordersByStatus.map((s, i) => (
                    <div key={s.status} className="pie-legend-item">
                      <span className="pie-dot" style={{ background: COLORS[i % COLORS.length] }} />
                      <span>{s.status.replace(/_/g,' ')}</span>
                      <strong>{s.count}</strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="chart-empty">Sem pedidos</div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="dashboard-bottom">
        {/* Recent Orders */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Pedidos Recentes</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/pedidos')}>Ver todos →</button>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Nº Pedido</th>
                  <th>Cliente</th>
                  <th>Status</th>
                  <th>Entrega</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentOrders || []).length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>Nenhum pedido</td></tr>
                ) : (
                  data.recentOrders.map((order) => (
                    <tr key={order.id} className="clickable-row" onClick={() => navigate(`/pedidos/${order.id}`)}>
                      <td><span className="font-mono" style={{ fontSize: '0.85rem' }}>{order.orderNumber}</span></td>
                      <td>{order.client?.name}</td>
                      <td><StatusBadge status={order.status} /></td>
                      <td>
                        <span style={{ color: isOverdue(order.dueDate, order.status) ? 'var(--danger)' : undefined }}>
                          {formatDate(order.dueDate)}
                        </span>
                      </td>
                      <td><strong>{formatCurrency(order.totalAmount)}</strong></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Products */}
        <div className="card">
          <div className="card-header"><span className="card-title">Produtos Mais Vendidos</span></div>
          <div className="card-body" style={{ padding: '16px' }}>
            {charts.topProducts?.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={charts.topProducts} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="totalQty" fill="#4f46e5" radius={[4,4,0,0]} name="Qtd vendida" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-empty">Sem dados de produtos</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
