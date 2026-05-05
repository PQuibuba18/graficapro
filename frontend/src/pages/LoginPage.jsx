import { useState } from 'react';
import { useForm } from 'react-hook-form';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';
import './LoginPage.css';

export default function LoginPage() {
  const { login, loading } = useAuthStore();
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [showPass, setShowPass] = useState(false);

  const onSubmit = async (data) => {
    const result = await login(data.email, data.password);
    if (!result.success) toast.error(result.error);
  };

  return (
    <div className="login-page">
      <div className="login-bg">
        <div className="login-bg-shape s1" />
        <div className="login-bg-shape s2" />
        <div className="login-bg-shape s3" />
      </div>

      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">GP</div>
          <div>
            <h1 className="login-brand-name">GraficaPro</h1>
            <p className="login-brand-sub">Sistema de Gestão</p>
          </div>
        </div>

        <div className="login-header">
          <h2>Bem-vindo de volta</h2>
          <p>Entre com suas credenciais para acessar o sistema</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="login-form">
          <div className="form-group">
            <label className="form-label">Email</label>
            <div className="input-icon-wrap">
              <svg className="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <input
                type="email"
                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                placeholder="seu@email.com"
                autoComplete="email"
                {...register('email', { required: 'Email obrigatório' })}
              />
            </div>
            {errors.email && <span className="form-error">{errors.email.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Senha</label>
            <div className="input-icon-wrap">
              <svg className="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
              <input
                type={showPass ? 'text' : 'password'}
                className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                autoComplete="current-password"
                {...register('password', { required: 'Senha obrigatória' })}
              />
              <button type="button" className="pass-toggle" onClick={() => setShowPass((p) => !p)}>
                {showPass ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password.message}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
            {loading ? <><div className="btn-spinner" /> Entrando...</> : 'Entrar no Sistema'}
          </button>
        </form>

        <div className="login-demo">
          <p>Acesso demo:</p>
          <div className="demo-creds">
            <span>admin@graficapro.com</span>
            <span className="sep">/</span>
            <span>admin123</span>
          </div>
        </div>

        <footer className="login-footer">GraficaPro Manager © {new Date().getFullYear()}</footer>
      </div>
    </div>
  );
}
