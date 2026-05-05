import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/common/Modal';
import { Loader, EmptyState, formatDate } from '../components/common';
import useAuthStore from '../store/authStore';

const ROLES = ['admin','atendente','producao','financeiro','designer'];
const ROLE_LABELS = { admin: 'Administrador', atendente: 'Atendente', producao: 'Produção', financeiro: 'Financeiro', designer: 'Designer' };
const ROLE_COLORS = { admin: 'badge-danger', atendente: 'badge-primary', producao: 'badge-warning', financeiro: 'badge-success', designer: 'badge-info' };

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const currentUser = useAuthStore((s) => s.user);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch { toast.error('Erro ao buscar usuários'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const openCreate = () => { setEditing(null); reset({ role: 'atendente' }); setModal(true); };
  const openEdit = (u) => { setEditing(u); reset({ name: u.name, email: u.email, role: u.role, phone: u.phone }); setModal(true); };

  const onSubmit = async (data) => {
    if (!editing && !data.password) return toast.error('Senha obrigatória para novo usuário');
    setSaving(true);
    try {
      if (editing) {
        const payload = { name: data.name, email: data.email, role: data.role, phone: data.phone };
        if (data.password) payload.password = data.password;
        await api.put(`/users/${editing.id}`, payload);
        toast.success('Usuário atualizado!');
      } else {
        await api.post('/users', data);
        toast.success('Usuário criado!');
      }
      setModal(false);
      fetchUsers();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao salvar'); }
    finally { setSaving(false); }
  };

  const toggleActive = async (user) => {
    if (user.id === currentUser.id) return toast.error('Não pode desativar a si mesmo');
    try {
      await api.put(`/users/${user.id}`, { active: !user.active });
      toast.success(`Usuário ${user.active ? 'desativado' : 'ativado'}!`);
      fetchUsers();
    } catch { toast.error('Erro ao alterar status'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Usuários</h1>
          <p className="page-subtitle">{users.length} usuários cadastrados</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Novo Usuário
        </button>
      </div>

      <div className="card">
        {loading ? <Loader /> : users.length === 0 ? (
          <EmptyState icon="👤" message="Nenhum usuário" />
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>Email</th>
                  <th>Telefone</th>
                  <th>Perfil</th>
                  <th>Status</th>
                  <th>Cadastro</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ opacity: u.active ? 1 : 0.5 }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg, var(--primary), #7c3aed)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.875rem', flexShrink: 0 }}>
                          {u.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          {u.id === currentUser.id && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Você</div>}
                        </div>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.phone || '—'}</td>
                    <td><span className={`badge ${ROLE_COLORS[u.role] || 'badge-gray'}`}>{ROLE_LABELS[u.role] || u.role}</span></td>
                    <td>
                      <span className={`badge ${u.active ? 'badge-success' : 'badge-danger'}`}>
                        {u.active ? '● Ativo' : '○ Inativo'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{formatDate(u.createdAt)}</td>
                    <td>
                      <div className="flex gap-8">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(u)}>✏️</button>
                        {u.id !== currentUser.id && (
                          <button className={`btn btn-ghost btn-sm`}
                            style={{ color: u.active ? 'var(--danger)' : 'var(--success)' }}
                            onClick={() => toggleActive(u)}>
                            {u.active ? '🔒' : '🔓'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Editar Usuário' : 'Novo Usuário'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSubmit(onSubmit)} disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar' : 'Criar usuário'}
            </button>
          </>
        }
      >
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Nome completo *</label>
            <input className={`form-control ${errors.name ? 'is-invalid' : ''}`}
              {...register('name', { required: true })} placeholder="Nome do usuário" />
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input type="email" className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              {...register('email', { required: true })} placeholder="email@exemplo.com" />
          </div>
        </div>
        <div className="form-row cols-2">
          <div className="form-group">
            <label className="form-label">Telefone</label>
            <input className="form-control" {...register('phone')} placeholder="+244 9xx xxx xxx" />
          </div>
          <div className="form-group">
            <label className="form-label">Perfil *</label>
            <select className="form-control" {...register('role')}>
              {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">{editing ? 'Nova Senha (deixe em branco para manter)' : 'Senha *'}</label>
          <input type="password" className="form-control"
            {...register('password', { minLength: { value: 6, message: 'Mínimo 6 caracteres' } })}
            placeholder={editing ? '••••••••' : 'Mínimo 6 caracteres'} />
          {errors.password && <span className="form-error">{errors.password.message}</span>}
        </div>
      </Modal>
    </div>
  );
}
