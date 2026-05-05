import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../services/api';
import useAuthStore from '../store/authStore';

const ROLE_LABELS = { admin: 'Administrador', atendente: 'Atendente', producao: 'Produção', financeiro: 'Financeiro', designer: 'Designer' };

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const { register: regProfile, handleSubmit: subProfile } = useForm({
    defaultValues: { name: user?.name, phone: user?.phone },
  });

  const { register: regPass, handleSubmit: subPass, reset: resetPass, watch } = useForm();
  const newPassword = watch('newPassword');

  const handleProfile = async (data) => {
    setSavingProfile(true);
    try {
      const res = await api.get('/auth/me');
      updateUser({ name: data.name, phone: data.phone });
      toast.success('Perfil atualizado!');
    } catch { toast.error('Erro ao atualizar perfil'); }
    finally { setSavingProfile(false); }
  };

  const handlePassword = async (data) => {
    setSavingPass(true);
    try {
      await api.put('/auth/change-password', { currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success('Senha alterada com sucesso!');
      resetPass();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao alterar senha'); }
    finally { setSavingPass(false); }
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Meu Perfil</h1>
          <p className="page-subtitle">Gerencie suas informações pessoais</p>
        </div>
      </div>

      {/* Profile Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Informações Pessoais</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28, padding: '20px', background: 'linear-gradient(135deg, #eef2ff, #f5f3ff)', borderRadius: 12 }}>
            <div style={{ width: 72, height: 72, background: 'linear-gradient(135deg, var(--primary), #7c3aed)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', fontWeight: 800, color: '#fff', boxShadow: '0 8px 20px rgba(79,70,229,0.3)' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{user?.name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{user?.email}</div>
              <span className="badge badge-primary" style={{ marginTop: 6 }}>{ROLE_LABELS[user?.role] || user?.role}</span>
            </div>
          </div>

          <form onSubmit={subProfile(handleProfile)}>
            <div className="form-row cols-2">
              <div className="form-group">
                <label className="form-label">Nome completo</label>
                <input className="form-control" {...regProfile('name')} />
              </div>
              <div className="form-group">
                <label className="form-label">Telefone</label>
                <input className="form-control" {...regProfile('phone')} placeholder="+244 9xx xxx xxx" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-control" value={user?.email} readOnly style={{ background: 'var(--bg)', color: 'var(--text-muted)' }} />
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Email não pode ser alterado pelo perfil</div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Salvando...' : 'Salvar informações'}
            </button>
          </form>
        </div>
      </div>

      {/* Password Card */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">🔒 Alterar Senha</span>
        </div>
        <div className="card-body">
          <form onSubmit={subPass(handlePassword)}>
            <div className="form-group">
              <label className="form-label">Senha atual *</label>
              <input type="password" className="form-control" {...regPass('currentPassword', { required: true })} placeholder="••••••••" />
            </div>
            <div className="form-row cols-2">
              <div className="form-group">
                <label className="form-label">Nova senha *</label>
                <input type="password" className="form-control"
                  {...regPass('newPassword', { required: true, minLength: { value: 6, message: 'Mínimo 6 caracteres' } })}
                  placeholder="••••••••" />
              </div>
              <div className="form-group">
                <label className="form-label">Confirmar nova senha *</label>
                <input type="password" className="form-control"
                  {...regPass('confirmPassword', {
                    required: true,
                    validate: (v) => v === newPassword || 'Senhas não coincidem',
                  })}
                  placeholder="••••••••" />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingPass}>
              {savingPass ? 'Alterando...' : 'Alterar senha'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
