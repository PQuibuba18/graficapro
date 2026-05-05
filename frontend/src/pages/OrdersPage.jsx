import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import { Loader, EmptyState, StatusBadge, formatCurrency, formatDate, isOverdue } from '../components/common';

const STATUSES = ['recebido','aguardando_pagamento','em_design','em_producao','finalizado','entregue','cancelado'];
const LIMIT = 15;

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 1, unitPrice: 0, totalPrice: 0 }]);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm();

  useEffect(() => {
    if (searchParams.get('new') === '1') { openCreate(); }
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders', { params: { search, status: statusFilter, page, limit: LIMIT } });
      setOrders(data.data);
      setTotal(data.total);
      setPages(data.pages);
    } catch { toast.error('Erro ao buscar pedidos'); }
    finally { setLoading(false); }
  }, [search, statusFilter, page]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const openCreate = async () => {
    reset({ deliveryType: 'retirada', signalAmount: 0 });
    setOrderItems([{ productId: '', quantity: 1, unitPrice: 0, totalPrice: 0, material: '', finishing: '', width: '', height: '' }]);
    const [cl, pr] = await Promise.all([
      api.get('/clients', { params: { limit: 200, active: true } }),
      api.get('/products', { params: { active: true } }),
    ]);
    setClients(cl.data.data);
    setProducts(pr.data.data);
    setModal(true);
  };

  const handleItemChange = (idx, field, value) => {
    const items = [...orderItems];
    items[idx][field] = value;
    if (field === 'productId') {
      const prod = products.find((p) => p.id === value);
      if (prod) { items[idx].unitPrice = Number(prod.basePrice); }
    }
    if (field === 'quantity' || field === 'unitPrice') {
      items[idx].totalPrice = (parseFloat(items[idx].quantity) || 0) * (parseFloat(items[idx].unitPrice) || 0);
    }
    setOrderItems(items);
    const total = items.reduce((s, i) => s + (parseFloat(i.totalPrice) || 0), 0);
    setValue('totalAmount', total.toFixed(2));
  };

  const addItem = () => setOrderItems([...orderItems, { productId: '', quantity: 1, unitPrice: 0, totalPrice: 0 }]);
  const removeItem = (idx) => {
    if (orderItems.length === 1) return;
    const items = orderItems.filter((_, i) => i !== idx);
    setOrderItems(items);
    setValue('totalAmount', items.reduce((s, i) => s + (parseFloat(i.totalPrice) || 0), 0).toFixed(2));
  };

  const onSubmit = async (data) => {
    if (orderItems.some((i) => !i.productId)) return toast.error('Selecione todos os produtos');
    setSaving(true);
    try {
      const dueDate = data.dueDate || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
      await api.post('/orders', {
        ...data,
        items: orderItems,
        dueDate,
        totalAmount: orderItems.reduce((s, i) => s + parseFloat(i.totalPrice || 0), 0),
      });
      toast.success('Pedido criado com sucesso!');
      setModal(false);
      fetchOrders();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erro ao criar pedido');
    } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pedidos</h1>
          <p className="page-subtitle">{total} pedidos no total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Novo Pedido
        </button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-input-wrap">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input className="form-control" placeholder="Buscar por nº pedido ou cliente..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="form-control" style={{ width: 200 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">Todos os status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
        </select>
      </div>

      <div className="card">
        {loading ? <Loader /> : orders.length === 0 ? (
          <EmptyState icon="📋" message="Nenhum pedido encontrado" action={<button className="btn btn-primary" onClick={openCreate}>Criar primeiro pedido</button>} />
        ) : (
          <>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nº Pedido</th>
                    <th>Cliente</th>
                    <th>Itens</th>
                    <th>Status</th>
                    <th>Entrega</th>
                    <th>Total</th>
                    <th>Pago</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="clickable-row" onClick={() => navigate(`/pedidos/${o.id}`)}>
                      <td>
                        <span className="font-mono" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--primary)' }}>{o.orderNumber}</span>
                      </td>
                      <td><div style={{ fontWeight: 600 }}>{o.client?.name}</div></td>
                      <td>{o.items?.length || 0} item(s)</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td>
                        <span style={{ color: isOverdue(o.dueDate, o.status) ? 'var(--danger)' : 'inherit', fontWeight: isOverdue(o.dueDate, o.status) ? 700 : 400 }}>
                          {isOverdue(o.dueDate, o.status) && '⚠️ '}{formatDate(o.dueDate)}
                        </span>
                      </td>
                      <td><strong>{formatCurrency(o.totalAmount)}</strong></td>
                      <td>
                        <span style={{ color: Number(o.paidAmount) >= Number(o.totalAmount) ? 'var(--success)' : 'var(--warning)' }}>
                          {formatCurrency(o.paidAmount)}
                        </span>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/pedidos/${o.id}`)}>Ver →</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pages={pages} total={total} limit={LIMIT} onPage={setPage} />
          </>
        )}
      </div>

      {/* New Order Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Novo Pedido" size="xl"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSubmit(onSubmit)} disabled={saving}>
              {saving ? 'Criando...' : 'Criar Pedido'}
            </button>
          </>
        }
      >
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Cliente *</label>
            <select className={`form-control ${errors.clientId ? 'is-invalid' : ''}`} {...register('clientId', { required: true })}>
              <option value="">Selecionar cliente</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Data de Entrega *</label>
            <input type="date" className={`form-control ${errors.dueDate ? 'is-invalid' : ''}`} {...register('dueDate', { required: true })} min={new Date().toISOString().split('T')[0]} />
          </div>
        </div>

        {/* Items */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <label className="form-label" style={{ margin: 0 }}>ITENS DO PEDIDO</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>+ Adicionar item</button>
          </div>
          {orderItems.map((item, idx) => (
            <div key={idx} style={{ background: 'var(--bg)', borderRadius: 10, padding: 16, marginBottom: 10, border: '1px solid var(--border)' }}>
              <div className="form-row cols-2" style={{ marginBottom: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Produto *</label>
                  <select className="form-control" value={item.productId} onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}>
                    <option value="">Selecionar produto</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatCurrency(p.basePrice)}</option>)}
                  </select>
                </div>
                <div className="form-row" style={{ gridTemplateColumns: '80px 1fr 1fr', margin: 0 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Qtd</label>
                    <input type="number" className="form-control" min={1} value={item.quantity} onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Preço Unit.</label>
                    <input type="number" step="0.01" className="form-control" value={item.unitPrice} onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Total</label>
                    <input className="form-control" readOnly value={formatCurrency(item.totalPrice)} style={{ background: 'var(--bg-card)', fontWeight: 600 }} />
                  </div>
                </div>
              </div>
              <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr 80px 80px', gap: 10 }}>
                <input className="form-control" placeholder="Material" value={item.material || ''} onChange={(e) => handleItemChange(idx, 'material', e.target.value)} />
                <input className="form-control" placeholder="Acabamento" value={item.finishing || ''} onChange={(e) => handleItemChange(idx, 'finishing', e.target.value)} />
                <input type="number" className="form-control" placeholder="Larg." value={item.width || ''} onChange={(e) => handleItemChange(idx, 'width', e.target.value)} />
                <input type="number" className="form-control" placeholder="Alt." value={item.height || ''} onChange={(e) => handleItemChange(idx, 'height', e.target.value)} />
              </div>
              {orderItems.length > 1 && (
                <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)', marginTop: 8 }} onClick={() => removeItem(idx)}>Remover item</button>
              )}
            </div>
          ))}
        </div>

        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Tipo de Entrega</label>
            <select className="form-control" {...register('deliveryType')}>
              <option value="retirada">Retirada na loja</option>
              <option value="entrega">Entrega no endereço</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Taxa de Entrega (AOA)</label>
            <input type="number" step="0.01" className="form-control" {...register('deliveryFee')} placeholder="0.00" />
          </div>
        </div>

        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Total do Pedido (AOA)</label>
            <input type="number" step="0.01" className="form-control" {...register('totalAmount')} readOnly style={{ background: 'var(--bg)', fontWeight: 700, fontSize: '1.05rem' }} />
          </div>
          <div className="form-group">
            <label className="form-label">Sinal / Adiantamento (AOA)</label>
            <input type="number" step="0.01" className="form-control" {...register('signalAmount')} placeholder="0.00" />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Observações</label>
          <textarea className="form-control" rows={2} {...register('notes')} placeholder="Informações adicionais sobre o pedido..." />
        </div>
      </Modal>
    </div>
  );
}
