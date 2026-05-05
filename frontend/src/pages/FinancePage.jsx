import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import { Loader, formatCurrency, formatDate } from '../components/common';

const EXPENSE_CATEGORIES = ['material','energia','salario','aluguel','manutencao','outros'];

export default function FinancePage() {
  const [tab, setTab] = useState('receitas');
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [pTotal, setPTotal] = useState(0);
  const [eTotal, setETotal] = useState(0);
  const [pPages, setPPages] = useState(1);
  const [ePages, setEPages] = useState(1);
  const [pPage, setPPage] = useState(1);
  const [ePage, setEPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [expenseModal, setExpenseModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pRes, eRes] = await Promise.all([
        api.get('/payments', { params: { page: pPage, limit: 15 } }),
        api.get('/expenses', { params: { page: ePage, limit: 15 } }),
      ]);
      setPayments(pRes.data.data);
      setPTotal(pRes.data.totalAmount);
      setPPages(pRes.data.pages);
      setExpenses(eRes.data.data);
      setETotal(eRes.data.totalAmount);
      setEPages(eRes.data.pages);
    } catch { toast.error('Erro ao carregar financeiro'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [pPage, ePage]);

  const handleExpense = async (data) => {
    setSaving(true);
    try {
      await api.post('/expenses', { ...data, amount: parseFloat(data.amount) });
      toast.success('Despesa registrada!');
      setExpenseModal(false);
      reset();
      fetchData();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro'); }
    finally { setSaving(false); }
  };

  const profit = pTotal - eTotal;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Financeiro</h1>
          <p className="page-subtitle">Receitas, despesas e lucro estimado</p>
        </div>
        <button className="btn btn-danger" onClick={() => { setExpenseModal(true); reset(); }}>+ Registrar Despesa</button>
      </div>

      {/* Summary cards */}
      <div className="metric-grid" style={{ marginBottom: 24 }}>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: '#d1fae5', color: '#10b981' }}>💰</div>
          <div className="metric-info">
            <div className="metric-label">Total Receitas</div>
            <div className="metric-value" style={{ color: '#10b981', fontSize: '1.3rem' }}>{formatCurrency(pTotal)}</div>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: '#fee2e2', color: '#ef4444' }}>💸</div>
          <div className="metric-info">
            <div className="metric-label">Total Despesas</div>
            <div className="metric-value" style={{ color: '#ef4444', fontSize: '1.3rem' }}>{formatCurrency(eTotal)}</div>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: profit >= 0 ? '#d1fae5' : '#fee2e2', color: profit >= 0 ? '#10b981' : '#ef4444' }}>📊</div>
          <div className="metric-info">
            <div className="metric-label">Lucro Estimado</div>
            <div className="metric-value" style={{ color: profit >= 0 ? '#10b981' : '#ef4444', fontSize: '1.3rem' }}>{formatCurrency(profit)}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 16, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: 4, width: 'fit-content' }}>
        {['receitas','despesas'].map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 24px', borderRadius: 8, border: 'none', background: tab === t ? 'var(--primary)' : 'transparent', color: tab === t ? '#fff' : 'var(--text-secondary)', fontWeight: 600, fontSize: '0.9rem', transition: 'all 0.18s' }}>
            {t === 'receitas' ? '💰 Receitas' : '💸 Despesas'}
          </button>
        ))}
      </div>

      {loading ? <Loader /> : (
        <div className="card">
          {tab === 'receitas' ? (
            <>
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Pedido</th><th>Valor</th><th>Forma</th><th>Tipo</th><th>Data</th><th>Registrado por</th></tr></thead>
                  <tbody>
                    {payments.length === 0 ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Nenhum pagamento</td></tr> :
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="font-mono" style={{ fontSize: '0.85rem' }}>{p.order?.orderNumber}</td>
                        <td><strong style={{ color: 'var(--success)' }}>{formatCurrency(p.amount)}</strong></td>
                        <td>{p.method?.replace(/_/g,' ')}</td>
                        <td>{p.isSignal ? <span className="badge badge-warning">Sinal</span> : <span className="badge badge-success">Pagamento</span>}</td>
                        <td>{formatDate(p.paidAt)}</td>
                        <td>{p.user?.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={pPage} pages={pPages} total={payments.length} limit={15} onPage={setPPage} />
            </>
          ) : (
            <>
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Data</th><th>Registrado por</th></tr></thead>
                  <tbody>
                    {expenses.length === 0 ? <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Nenhuma despesa</td></tr> :
                    expenses.map((e) => (
                      <tr key={e.id}>
                        <td>{e.description}</td>
                        <td><span className="badge badge-gray">{e.category}</span></td>
                        <td><strong style={{ color: 'var(--danger)' }}>{formatCurrency(e.amount)}</strong></td>
                        <td>{formatDate(e.date)}</td>
                        <td>{e.user?.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={ePage} pages={ePages} total={expenses.length} limit={15} onPage={setEPage} />
            </>
          )}
        </div>
      )}

      <Modal open={expenseModal} onClose={() => setExpenseModal(false)} title="Registrar Despesa" size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setExpenseModal(false)}>Cancelar</button>
            <button className="btn btn-danger" onClick={handleSubmit(handleExpense)} disabled={saving}>{saving ? 'Registrando...' : 'Registrar'}</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Descrição *</label>
          <input className="form-control" {...register('description', { required: true })} placeholder="Ex: Compra de papel couchê" />
        </div>
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Categoria</label>
            <select className="form-control" {...register('category')}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Valor (AOA) *</label>
            <input type="number" step="0.01" className="form-control" {...register('amount', { required: true })} placeholder="0.00" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Data</label>
          <input type="date" className="form-control" {...register('date')} defaultValue={new Date().toISOString().split('T')[0]} />
        </div>
        <div className="form-group">
          <label className="form-label">Observações</label>
          <textarea className="form-control" rows={2} {...register('notes')} />
        </div>
      </Modal>
    </div>
  );
}
