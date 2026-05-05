import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/common/Modal';
import { Loader, EmptyState, formatCurrency } from '../components/common';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', {
        params: { search, category: catFilter || undefined, active: true },
      });
      setProducts(data.data);
      setCategories(data.categories || []);
    } catch { toast.error('Erro ao buscar produtos'); }
    finally { setLoading(false); }
  }, [search, catFilter]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const openCreate = () => { setEditing(null); reset({ avgDays: 3 }); setModal(true); };
  const openEdit = (p) => { setEditing(p); reset({ ...p, basePrice: Number(p.basePrice) }); setModal(true); };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/products/${editing.id}`, data);
        toast.success('Produto atualizado!');
      } else {
        await api.post('/products', data);
        toast.success('Produto cadastrado!');
      }
      setModal(false);
      fetchProducts();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao salvar'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Desativar "${name}"?`)) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Produto desativado');
      fetchProducts();
    } catch { toast.error('Erro ao desativar'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Produtos & Serviços</h1>
          <p className="page-subtitle">{products.length} produtos cadastrados</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Novo Produto
        </button>
      </div>

      <div className="filters-bar">
        <div className="search-input-wrap">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input className="form-control" placeholder="Buscar produto..." value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width: 180 }} value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {loading ? <Loader /> : products.length === 0 ? (
        <EmptyState icon="🏷️" message="Nenhum produto encontrado"
          action={<button className="btn btn-primary" onClick={openCreate}>Cadastrar produto</button>} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {products.map((p) => (
            <div key={p.id} className="card" style={{ padding: 0, overflow: 'hidden', transition: 'transform 0.18s, box-shadow 0.18s' }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}>
              <div style={{ height: 4, background: 'linear-gradient(90deg, var(--primary), var(--primary-light))' }} />
              <div style={{ padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <span className="badge badge-primary">{p.category}</span>
                  <div className="flex gap-8">
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(p)}>✏️</button>
                    <button className="btn btn-ghost btn-sm btn-icon" style={{ color: 'var(--danger)' }}
                      onClick={() => handleDelete(p.id, p.name)}>🗑️</button>
                  </div>
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 4 }}>{p.name}</h3>
                {p.description && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.5 }}>{p.description}</p>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Preço Base</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)' }}>{formatCurrency(p.basePrice)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Prazo</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{p.avgDays} dia{p.avgDays !== 1 ? 's' : ''}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Editar Produto' : 'Novo Produto'}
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
              {...register('name', { required: true })} placeholder="Ex: Cartão de Visita" />
          </div>
          <div className="form-group">
            <label className="form-label">Categoria *</label>
            <input className={`form-control ${errors.category ? 'is-invalid' : ''}`}
              {...register('category', { required: true })} placeholder="Ex: Impressão, Banner, Lona..." list="cat-list" />
            <datalist id="cat-list">
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Descrição</label>
          <textarea className="form-control" rows={2} {...register('description')}
            placeholder="Descreva as especificações do produto..." />
        </div>
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Preço Base (AOA) *</label>
            <input type="number" step="0.01" min="0" className={`form-control ${errors.basePrice ? 'is-invalid' : ''}`}
              {...register('basePrice', { required: true, min: 0 })} placeholder="0.00" />
          </div>
          <div className="form-group">
            <label className="form-label">Prazo Médio (dias)</label>
            <input type="number" min="1" className="form-control" {...register('avgDays')} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
