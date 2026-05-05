import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../services/api';
import { Loader, StatusBadge, formatCurrency, formatDate } from '../components/common';

const COLORS = ['#4f46e5','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6','#ec4899'];

export default function ReportsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [overdue, setOverdue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('resumo');

  const fetchReport = async () => {
    setLoading(true);
    try {
      const [repRes, ovRes] = await Promise.all([
        api.get('/reports/summary', { params: { month, year } }),
        api.get('/reports/overdue'),
      ]);
      setData(repRes.data);
      setOverdue(ovRes.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchReport(); }, [month, year]);

  const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Relatórios</h1>
          <p className="page-subtitle">Análise de desempenho e métricas do negócio</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="form-control" style={{ width: 150 }} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {months.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select className="form-control" style={{ width: 100 }} value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[2023,2024,2025,2026].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: 4, width: 'fit-content' }}>
        {[['resumo','📊 Resumo'],['produtos','🏷️ Produtos'],['clientes','👥 Clientes'],['atrasados','⚠️ Atrasados']].map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: tab === t ? 'var(--primary)' : 'transparent', color: tab === t ? '#fff' : 'var(--text-secondary)', fontWeight: 600, fontSize: '0.875rem', transition: 'all 0.18s', whiteSpace: 'nowrap' }}>
            {label}
          </button>
        ))}
      </div>

      {loading ? <Loader /> : !data ? null : (
        <>
          {tab === 'resumo' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Financial Summary */}
              <div className="metric-grid">
                <div className="metric-card">
                  <div className="metric-icon" style={{ background: '#d1fae5', color: '#10b981' }}>💰</div>
                  <div className="metric-info">
                    <div className="metric-label">Receita do Mês</div>
                    <div className="metric-value" style={{ fontSize: '1.3rem', color: '#10b981' }}>{formatCurrency(data.financials.revenue)}</div>
                  </div>
                </div>
                <div className="metric-card">
                  <div className="metric-icon" style={{ background: '#fee2e2', color: '#ef4444' }}>💸</div>
                  <div className="metric-info">
                    <div className="metric-label">Despesas do Mês</div>
                    <div className="metric-value" style={{ fontSize: '1.3rem', color: '#ef4444' }}>{formatCurrency(data.financials.expenses)}</div>
                  </div>
                </div>
                <div className="metric-card">
                  <div className="metric-icon" style={{ background: data.financials.profit >= 0 ? '#d1fae5' : '#fee2e2', color: data.financials.profit >= 0 ? '#10b981' : '#ef4444' }}>📈</div>
                  <div className="metric-info">
                    <div className="metric-label">Lucro Estimado</div>
                    <div className="metric-value" style={{ fontSize: '1.3rem', color: data.financials.profit >= 0 ? '#10b981' : '#ef4444' }}>{formatCurrency(data.financials.profit)}</div>
                  </div>
                </div>
                <div className="metric-card">
                  <div className="metric-icon" style={{ background: '#dbeafe', color: '#3b82f6' }}>📋</div>
                  <div className="metric-info">
                    <div className="metric-label">Pedidos no Mês</div>
                    <div className="metric-value" style={{ fontSize: '1.3rem' }}>{data.orders.total}</div>
                    <div className="metric-sub">{formatCurrency(data.orders.totalValue)} em pedidos</div>
                  </div>
                </div>
              </div>

              {/* Orders by Status */}
              <div className="card">
                <div className="card-header"><span className="card-title">Pedidos por Status — {months[month-1]} {year}</span></div>
                <div className="card-body" style={{ padding: '16px' }}>
                  {data.orders.byStatus.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, alignItems: 'center' }}>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={data.orders.byStatus} margin={{ left: -20 }}>
                          <XAxis dataKey="status" tick={{ fontSize: 10 }} tickFormatter={(s) => s.replace(/_/g,' ')} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip labelFormatter={(s) => s.replace(/_/g,' ')} />
                          <Bar dataKey="count" fill="#4f46e5" radius={[4,4,0,0]} name="Pedidos" />
                        </BarChart>
                      </ResponsiveContainer>
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie data={data.orders.byStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80}>
                            {data.orders.byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip formatter={(v, n) => [v, n.replace(/_/g,' ')]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>Sem pedidos neste período</div>}
                </div>
              </div>
            </div>
          )}

          {tab === 'produtos' && (
            <div className="card">
              <div className="card-header"><span className="card-title">Produtos Mais Vendidos — {months[month-1]} {year}</span></div>
              {data.topProducts.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Sem dados de produtos neste período</div>
              ) : (
                <>
                  <div style={{ padding: '16px' }}>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={data.topProducts} margin={{ left: -20 }}>
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v, n) => [n === 'revenue' ? formatCurrency(v) : v, n === 'revenue' ? 'Receita' : 'Qtd']} />
                        <Bar dataKey="qty" fill="#4f46e5" radius={[4,4,0,0]} name="Quantidade" />
                        <Bar dataKey="revenue" fill="#10b981" radius={[4,4,0,0]} name="revenue" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>#</th><th>Produto</th><th>Categoria</th><th>Qtd. Vendida</th><th>Receita</th></tr></thead>
                      <tbody>
                        {data.topProducts.map((p, i) => (
                          <tr key={i}>
                            <td style={{ color: 'var(--text-muted)', fontWeight: 700 }}>#{i+1}</td>
                            <td><strong>{p.name}</strong></td>
                            <td><span className="badge badge-gray">{p.category}</span></td>
                            <td>{p.qty}</td>
                            <td><strong style={{ color: 'var(--success)' }}>{formatCurrency(p.revenue)}</strong></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'clientes' && (
            <div className="card">
              <div className="card-header"><span className="card-title">Top Clientes — {months[month-1]} {year}</span></div>
              {data.topClients.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Sem dados de clientes neste período</div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>#</th><th>Cliente</th><th>Pedidos</th><th>Total Gasto</th></tr></thead>
                    <tbody>
                      {data.topClients.map((c, i) => (
                        <tr key={c.id}>
                          <td>
                            <div style={{ width: 28, height: 28, background: i < 3 ? ['#f59e0b','#94a3b8','#b45309'][i] : 'var(--bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', color: i < 3 ? '#fff' : 'var(--text-muted)' }}>
                              {i+1}
                            </div>
                          </td>
                          <td><strong>{c.name}</strong></td>
                          <td><span className="badge badge-primary">{c.order_count} pedidos</span></td>
                          <td><strong style={{ color: 'var(--success)' }}>{formatCurrency(c.total_spent)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'atrasados' && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">Pedidos Atrasados</span>
                {overdue.length > 0 && <span className="badge badge-danger">{overdue.length} atrasados</span>}
              </div>
              {overdue.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>✅</div>
                  <p style={{ color: 'var(--text-muted)' }}>Nenhum pedido atrasado! Tudo em dia.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Nº Pedido</th><th>Cliente</th><th>Status</th><th>Prazo</th><th>Atraso</th><th>Contato</th></tr></thead>
                    <tbody>
                      {overdue.map((o) => {
                        const days = Math.floor((new Date() - new Date(o.dueDate)) / 86400000);
                        return (
                          <tr key={o.id} style={{ background: '#fff5f5' }}>
                            <td className="font-mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>{o.orderNumber}</td>
                            <td><strong>{o.client?.name}</strong></td>
                            <td><StatusBadge status={o.status} /></td>
                            <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{formatDate(o.dueDate)}</td>
                            <td><span className="badge badge-danger">{days} dia{days !== 1 ? 's' : ''}</span></td>
                            <td>
                              {o.client?.whatsapp && (
                                <a href={`https://wa.me/${o.client.whatsapp.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer" style={{ color: '#25d366', fontWeight: 600, fontSize: '0.85rem' }}>
                                  💬 WhatsApp
                                </a>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
