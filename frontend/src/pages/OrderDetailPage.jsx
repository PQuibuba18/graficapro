import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/common/Modal';
import { Loader, StatusBadge, formatCurrency, formatDate, formatDateTime } from '../components/common';
import './OrderDetailPage.css';

const STATUSES = ['recebido','aguardando_pagamento','em_design','em_producao','finalizado','entregue','cancelado'];
const PAYMENT_METHODS = ['dinheiro','pix','cartao_credito','cartao_debito','transferencia','cheque'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentModal, setPaymentModal] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const fetchOrder = async () => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data);
    } catch { toast.error('Pedido não encontrado'); navigate('/pedidos'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrder(); }, [id]);

  const handleStatusChange = async (data) => {
    setSaving(true);
    try {
      await api.patch(`/orders/${id}/status`, data);
      toast.success('Status atualizado!');
      setStatusModal(false);
      fetchOrder();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro'); }
    finally { setSaving(false); }
  };

  const handlePayment = async (data) => {
    setSaving(true);
    try {
      await api.post('/payments', { ...data, orderId: id, amount: parseFloat(data.amount) });
      toast.success('Pagamento registrado!');
      setPaymentModal(false);
      reset();
      fetchOrder();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro'); }
    finally { setSaving(false); }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const form = new FormData();
    form.append('artFile', file);
    try {
      await api.post(`/orders/${id}/upload`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Arte enviada!');
      fetchOrder();
    } catch { toast.error('Erro ao enviar arte'); }
  };

  const downloadPDF = (type) => {
    window.open(`/api/orders/${id}/pdf?type=${type}`, '_blank');
  };

  if (loading) return <Loader />;
  if (!order) return null;

  const remaining = Number(order.totalAmount) - Number(order.paidAmount);
  const isPaid = remaining <= 0;

  return (
    <div className="order-detail">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/pedidos')}>← Voltar</button>
          <div>
            <h1 className="page-title" style={{ fontSize: '1.3rem' }}>Pedido <span className="font-mono" style={{ color: 'var(--primary)' }}>{order.orderNumber}</span></h1>
            <p className="page-subtitle">Criado em {formatDateTime(order.createdAt)} por {order.user?.name}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => downloadPDF('orcamento')}>📄 Orçamento PDF</button>
          <button className="btn btn-secondary btn-sm" onClick={() => downloadPDF('recibo')}>🧾 Recibo PDF</button>
          <button className="btn btn-primary btn-sm" onClick={() => { setStatusModal(true); reset({ status: order.status }); }}>Atualizar Status</button>
        </div>
      </div>

      <div className="order-grid">
        {/* Main info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Status + Overview */}
          <div className="card">
            <div className="card-body">
              <div className="order-overview">
                <div className="overview-item">
                  <span className="ov-label">Status</span>
                  <StatusBadge status={order.status} />
                </div>
                <div className="overview-item">
                  <span className="ov-label">Entrega</span>
                  <span className="ov-value">{formatDate(order.dueDate)}</span>
                </div>
                <div className="overview-item">
                  <span className="ov-label">Total</span>
                  <span className="ov-value" style={{ color: 'var(--primary)', fontWeight: 800 }}>{formatCurrency(order.totalAmount)}</span>
                </div>
                <div className="overview-item">
                  <span className="ov-label">Pago</span>
                  <span className="ov-value" style={{ color: isPaid ? 'var(--success)' : 'var(--warning)' }}>{formatCurrency(order.paidAmount)}</span>
                </div>
                <div className="overview-item">
                  <span className="ov-label">Pendente</span>
                  <span className="ov-value" style={{ color: remaining > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>{formatCurrency(remaining)}</span>
                </div>
                <div className="overview-item">
                  <span className="ov-label">Tipo</span>
                  <span className="ov-value">{order.deliveryType === 'entrega' ? '🚚 Entrega' : '🏪 Retirada'}</span>
                </div>
              </div>
              {!isPaid && (
                <button className="btn btn-success" style={{ marginTop: 16 }} onClick={() => setPaymentModal(true)}>
                  💳 Registrar Pagamento
                </button>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="card">
            <div className="card-header"><span className="card-title">Itens do Pedido</span></div>
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Produto</th><th>Detalhes</th><th>Qtd</th><th>Unit.</th><th>Total</th></tr></thead>
                <tbody>
                  {order.items?.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.product?.name}</strong></td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {[item.material, item.finishing, item.width && `${item.width}×${item.height}cm`].filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.unitPrice)}</td>
                      <td><strong>{formatCurrency(item.totalPrice)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Notes & Art */}
          <div className="card">
            <div className="card-header"><span className="card-title">Arte & Observações</span></div>
            <div className="card-body">
              {order.notes && <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>{order.notes}</p>}
              <div>
                <label className="form-label">Arquivo de Arte</label>
                {order.artFile ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <a href={order.artFile} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">📎 Ver Arte</a>
                    <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                      🔄 Substituir
                      <input type="file" hidden onChange={handleUpload} accept=".jpg,.jpeg,.png,.pdf,.ai,.psd" />
                    </label>
                  </div>
                ) : (
                  <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                    📎 Enviar Arte
                    <input type="file" hidden onChange={handleUpload} accept=".jpg,.jpeg,.png,.pdf,.ai,.psd" />
                  </label>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Client */}
          <div className="card">
            <div className="card-header"><span className="card-title">Cliente</span></div>
            <div className="card-body">
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 8 }}>{order.client?.name}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                {order.client?.phone && <span>📞 {order.client.phone}</span>}
                {order.client?.whatsapp && (
                  <a href={`https://wa.me/${order.client.whatsapp.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer" style={{ color: '#25d366' }}>
                    💬 {order.client.whatsapp}
                  </a>
                )}
                {order.client?.email && <span>✉️ {order.client.email}</span>}
              </div>
            </div>
          </div>

          {/* Production */}
          {order.productionJob && (
            <div className="card">
              <div className="card-header"><span className="card-title">Produção</span></div>
              <div className="card-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.875rem' }}>
                  <div><span style={{ color: 'var(--text-muted)' }}>Etapa: </span><StatusBadge status={order.productionJob.stage} /></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Responsável: </span>{order.productionJob.user?.name || 'Não atribuído'}</div>
                  {order.productionJob.startedAt && <div><span style={{ color: 'var(--text-muted)' }}>Iniciado: </span>{formatDateTime(order.productionJob.startedAt)}</div>}
                  {order.productionJob.notes && <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{order.productionJob.notes}</div>}
                </div>
              </div>
            </div>
          )}

          {/* Payments */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Pagamentos</span>
              {!isPaid && <button className="btn btn-primary btn-sm" onClick={() => setPaymentModal(true)}>+ Registrar</button>}
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {order.payments?.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Nenhum pagamento registrado</div>
              ) : (
                order.payments.map((p) => (
                  <div key={p.id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{formatCurrency(p.amount)}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.method} · {formatDate(p.paidAt)}</div>
                      {p.isSignal && <span className="badge badge-warning" style={{ fontSize: '0.7rem', marginTop: 2 }}>Sinal</span>}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.user?.name}</div>
                  </div>
                ))
              )}
            </div>
            <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 600 }}>Total pago</span>
              <span style={{ fontWeight: 700, color: isPaid ? 'var(--success)' : 'var(--text-primary)' }}>{formatCurrency(order.paidAmount)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Status Modal */}
      <Modal open={statusModal} onClose={() => setStatusModal(false)} title="Atualizar Status" size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setStatusModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSubmit(handleStatusChange)} disabled={saving}>{saving ? 'Salvando...' : 'Atualizar'}</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Novo Status</label>
          <select className="form-control" {...register('status')}>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Observações</label>
          <textarea className="form-control" rows={3} {...register('notes')} placeholder="Motivo da mudança..." />
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal open={paymentModal} onClose={() => setPaymentModal(false)} title="Registrar Pagamento" size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setPaymentModal(false)}>Cancelar</button>
            <button className="btn btn-success" onClick={handleSubmit(handlePayment)} disabled={saving}>{saving ? 'Registrando...' : 'Registrar'}</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Valor (AOA) *</label>
          <input type="number" step="0.01" className="form-control" {...register('amount', { required: true })} placeholder={formatCurrency(remaining)} />
        </div>
        <div className="form-group">
          <label className="form-label">Forma de Pagamento</label>
          <select className="form-control" {...register('method')}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m.replace(/_/g,' ')}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Observações</label>
          <textarea className="form-control" rows={2} {...register('notes')} />
        </div>
        <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 12, fontSize: '0.875rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Total do pedido:</span><strong>{formatCurrency(order.totalAmount)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            <span>Já pago:</span><strong style={{ color: 'var(--success)' }}>{formatCurrency(order.paidAmount)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontWeight: 700, color: 'var(--danger)' }}>
            <span>Restante:</span><strong>{formatCurrency(remaining)}</strong>
          </div>
        </div>
      </Modal>
    </div>
  );
}
