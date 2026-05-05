import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/common/Modal';
import { Loader, EmptyState, formatCurrency } from '../components/common';

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [modal, setModal] = useState(false);
  const [movModal, setMovModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const { register: regMov, handleSubmit: submitMov, reset: resetMov } = useForm();

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/inventory', {
        params: { search, lowStock: lowStockOnly || undefined },
      });
      setItems(data.data);
    } catch { toast.error('Erro ao buscar estoque'); }
    finally { setLoading(false); }
  }, [search, lowStockOnly]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const openCreate = () => { setEditing(null); reset({}); setModal(true); };
  const openEdit = (item) => { setEditing(item); reset(item); setModal(true); };
  const openMovement = (item) => { setSelectedItem(item); resetMov({ type: 'entrada', quantity: 1 }); setMovModal(true); };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/inventory/${editing.id}`, data);
        toast.success('Item atualizado!');
      } else {
        await api.post('/inventory', { ...data, quantity: parseFloat(data.quantity) || 0, minQuantity: parseFloat(data.minQuantity) || 0 });
        toast.success('Item cadastrado!');
      }
      setModal(false);
      fetchItems();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao salvar'); }
    finally { setSaving(false); }
  };

  const onMovement = async (data) => {
    setSaving(true);
    try {
      await api.post(`/inventory/${selectedItem.id}/movement`, {
        ...data,
        quantity: parseFloat(data.quantity),
      });
      toast.success(`${data.type === 'entrada' ? 'Entrada' : 'Saída'} registrada!`);
      setMovModal(false);
      fetchItems();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao registrar movimentação'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Remover "${name}"?`)) return;
    try {
      await api.delete(`/inventory/${id}`);
      toast.success('Item removido');
      fetchItems();
    } catch { toast.error('Erro ao remover'); }
  };

  const lowCount = items.filter((i) => i.isLow).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Estoque</h1>
          <p className="page-subtitle">
            {items.length} itens cadastrados
            {lowCount > 0 && <span style={{ color: 'var(--danger)', marginLeft: 8 }}>· ⚠️ {lowCount} abaixo do mínimo</span>}
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Novo Item
        </button>
      </div>

      <div className="filters-bar">
        <div className="search-input-wrap">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input className="form-control" placeholder="Buscar por nome..." value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500 }}>
          <input type="checkbox" checked={lowStockOnly} onChange={(e) => setLowStockOnly(e.target.checked)} />
          ⚠️ Apenas estoque baixo
        </label>
      </div>

      <div className="card">
        {loading ? <Loader /> : items.length === 0 ? (
          <EmptyState icon="📦" message="Nenhum item encontrado"
            action={<button className="btn btn-primary" onClick={openCreate}>Adicionar primeiro item</button>} />
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Categoria</th>
                  <th>Quantidade</th>
                  <th>Mínimo</th>
                  <th>Custo Unit.</th>
                  <th>Fornecedor</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} style={{ background: item.isLow ? '#fff5f5' : undefined }}>
                    <td><strong>{item.name}</strong></td>
                    <td><span className="badge badge-gray">{item.category}</span></td>
                    <td>
                      <span style={{ fontWeight: 700, color: item.isLow ? 'var(--danger)' : 'inherit' }}>
                        {Number(item.quantity).toFixed(2)} {item.unit}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{Number(item.minQuantity).toFixed(2)} {item.unit}</td>
                    <td>{item.cost ? formatCurrency(item.cost) : '—'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{item.supplier || '—'}</td>
                    <td>
                      {item.isLow
                        ? <span className="badge badge-danger">⚠️ Baixo</span>
                        : <span className="badge badge-success">✓ OK</span>}
                    </td>
                    <td>
                      <div className="flex gap-8">
                        <button className="btn btn-secondary btn-sm" onClick={() => openMovement(item)}>± Mov.</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>✏️</button>
                        <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }}
                          onClick={() => handleDelete(item.id, item.name)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Editar Item' : 'Novo Item de Estoque'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSubmit(onSubmit)} disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar' : 'Cadastrar'}
            </button>
          </>
        }
      >
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Nome *</label>
            <input className={`form-control ${errors.name ? 'is-invalid' : ''}`}
              {...register('name', { required: true })} placeholder="Ex: Papel Couchê 150g" />
          </div>
          <div className="form-group">
            <label className="form-label">Categoria *</label>
            <input className={`form-control ${errors.category ? 'is-invalid' : ''}`}
              {...register('category', { required: true })} placeholder="Ex: Papel, Tinta, Lona..." />
          </div>
        </div>
        <div className="form-row cols-3">
          <div className="form-group">
            <label className="form-label">Unidade</label>
            <select className="form-control" {...register('unit')}>
              {['un','resma','cx','kg','g','litro','m','m²','rolo'].map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Qtd. Atual</label>
            <input type="number" step="0.001" className="form-control" {...register('quantity')} placeholder="0" />
          </div>
          <div className="form-group">
            <label className="form-label">Qtd. Mínima</label>
            <input type="number" step="0.001" className="form-control" {...register('minQuantity')} placeholder="0" />
          </div>
        </div>
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Custo Unitário (AOA)</label>
            <input type="number" step="0.01" className="form-control" {...register('cost')} placeholder="0.00" />
          </div>
          <div className="form-group">
            <label className="form-label">Fornecedor</label>
            <input className="form-control" {...register('supplier')} placeholder="Nome do fornecedor" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Observações</label>
          <textarea className="form-control" rows={2} {...register('notes')} />
        </div>
      </Modal>

      {/* Movement Modal */}
      <Modal open={movModal} onClose={() => setMovModal(false)} title={`Movimentação: ${selectedItem?.name}`} size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setMovModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={submitMov(onMovement)} disabled={saving}>
              {saving ? 'Registrando...' : 'Confirmar'}
            </button>
          </>
        }
      >
        {selectedItem && (
          <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 12, marginBottom: 16, fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Estoque atual:</span>
              <strong>{Number(selectedItem.quantity).toFixed(2)} {selectedItem.unit}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <span>Mínimo:</span>
              <span style={{ color: 'var(--text-muted)' }}>{Number(selectedItem.minQuantity).toFixed(2)} {selectedItem.unit}</span>
            </div>
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Tipo *</label>
          <div style={{ display: 'flex', gap: 10 }}>
            {['entrada','saida'].map((t) => (
              <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', flex: 1, padding: '10px 14px', border: '1.5px solid var(--border)', borderRadius: 8, fontWeight: 500 }}>
                <input type="radio" value={t} {...regMov('type')} style={{ accentColor: t === 'entrada' ? 'var(--success)' : 'var(--danger)' }} />
                {t === 'entrada' ? '📥 Entrada' : '📤 Saída'}
              </label>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Quantidade *</label>
          <input type="number" step="0.001" min="0.001" className="form-control"
            {...regMov('quantity', { required: true, min: 0.001 })} placeholder="0" />
        </div>
        <div className="form-group">
          <label className="form-label">Motivo</label>
          <input className="form-control" {...regMov('reason')} placeholder="Ex: Compra, uso em pedido GP00001..." />
        </div>
      </Modal>
    </div>
  );
}
