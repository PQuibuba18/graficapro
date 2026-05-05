import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import { Loader, EmptyState, formatDate } from '../components/common';

const LIMIT = 15;

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/clients', { params: { search, page, limit: LIMIT, active: true } });
      setClients(data.data);
      setTotal(data.total);
      setPages(data.pages);
    } catch { toast.error('Erro ao buscar clientes'); }
    finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  useEffect(() => {
    const t = setTimeout(fetchClients, 400);
    return () => clearTimeout(t);
  }, [search]);

  const openCreate = () => { setEditing(null); reset({}); setModal(true); };
  const openEdit = (c) => { setEditing(c); reset(c); setModal(true); };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/clients/${editing.id}`, data);
        toast.success('Cliente atualizado!');
      } else {
        await api.post('/clients', data);
        toast.success('Cliente cadastrado!');
      }
      setModal(false);
      fetchClients();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erro ao salvar');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Desativar cliente "${name}"?`)) return;
    try {
      await api.delete(`/clients/${id}`);
      toast.success('Cliente desativado');
      fetchClients();
    } catch { toast.error('Erro ao desativar'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes</h1>
          <p className="page-subtitle">{total} clientes cadastrados</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Novo Cliente
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-input-wrap">
            <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input className="form-control" placeholder="Buscar por nome, email, telefone..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        {loading ? <Loader /> : clients.length === 0 ? (
          <EmptyState icon="👥" message="Nenhum cliente encontrado" action={<button className="btn btn-primary" onClick={openCreate}>Cadastrar primeiro cliente</button>} />
        ) : (
          <>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Telefone</th>
                    <th>WhatsApp</th>
                    <th>Email</th>
                    <th>Cidade</th>
                    <th>Pedidos</th>
                    <th>Cadastro</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        {c.nif && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>NIF: {c.nif}</div>}
                      </td>
                      <td>{c.phone}</td>
                      <td>
                        {c.whatsapp ? (
                          <a href={`https://wa.me/${c.whatsapp?.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer" style={{ color: '#25d366' }}>
                            {c.whatsapp}
                          </a>
                        ) : '—'}
                      </td>
                      <td>{c.email || '—'}</td>
                      <td>{c.city || '—'}</td>
                      <td><span className="badge badge-primary">{c._count?.orders || 0}</span></td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{formatDate(c.createdAt)}</td>
                      <td>
                        <div className="flex gap-8">
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>✏️</button>
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(c.id, c.name)}>🗑️</button>
                        </div>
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

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Editar Cliente' : 'Novo Cliente'} size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSubmit(onSubmit)} disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar'}
            </button>
          </>
        }
      >
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Nome *</label>
            <input className={`form-control ${errors.name ? 'is-invalid' : ''}`} {...register('name', { required: true })} placeholder="Nome completo ou empresa" />
          </div>
          <div className="form-group">
            <label className="form-label">NIF</label>
            <input className="form-control" {...register('nif')} placeholder="Número de identificação fiscal" />
          </div>
        </div>
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Telefone *</label>
            <input className={`form-control ${errors.phone ? 'is-invalid' : ''}`} {...register('phone', { required: true })} placeholder="+244 9xx xxx xxx" />
          </div>
          <div className="form-group">
            <label className="form-label">WhatsApp</label>
            <input className="form-control" {...register('whatsapp')} placeholder="+244 9xx xxx xxx" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-control" type="email" {...register('email')} placeholder="email@exemplo.com" />
        </div>
        <div className="form-row cols-3">
          <div className="form-group">
            <label className="form-label">Rua</label>
            <input className="form-control" {...register('street')} placeholder="Rua / Avenida" />
          </div>
          <div className="form-group">
            <label className="form-label">Número</label>
            <input className="form-control" {...register('number')} placeholder="Nº" />
          </div>
          <div className="form-group">
            <label className="form-label">Bairro</label>
            <input className="form-control" {...register('neighborhood')} placeholder="Bairro" />
          </div>
        </div>
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Cidade</label>
            <input className="form-control" {...register('city')} placeholder="Luanda" />
          </div>
          <div className="form-group">
            <label className="form-label">Município</label>
            <input className="form-control" {...register('state')} placeholder="Município" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Observações</label>
          <textarea className="form-control" rows={3} {...register('notes')} placeholder="Informações adicionais..." />
        </div>
      </Modal>
    </div>
  );
}
