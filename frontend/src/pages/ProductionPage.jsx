// ProductionPage.jsx
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { Loader, StatusBadge, formatDate } from '../components/common';

const STAGES = ['aguardando','design','impressao','acabamento','concluido'];
const STAGE_LABELS = { aguardando: 'Aguardando', design: 'Design', impressao: 'Impressão', acabamento: 'Acabamento', concluido: 'Concluído' };
const STAGE_COLORS = { aguardando: '#94a3b8', design: '#8b5cf6', impressao: '#f59e0b', acabamento: '#3b82f6', concluido: '#10b981' };

export default function ProductionPage() {
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stageFilter, setStageFilter] = useState('');
  const [users, setUsers] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [jobsRes, statsRes, usersRes] = await Promise.all([
        api.get('/production/queue', { params: { stage: stageFilter || undefined } }),
        api.get('/production/stats'),
        api.get('/users'),
      ]);
      setJobs(jobsRes.data);
      setStats(statsRes.data);
      setUsers(usersRes.data.filter((u) => ['producao','designer'].includes(u.role)));
    } catch { toast.error('Erro ao carregar produção'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [stageFilter]);

  const updateJob = async (jobId, updates) => {
    try {
      await api.put(`/production/${jobId}`, updates);
      toast.success('Produção atualizada!');
      fetchData();
    } catch { toast.error('Erro ao atualizar'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Produção</h1>
          <p className="page-subtitle">Fila de produção e acompanhamento</p>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        {STAGES.map((stage) => {
          const s = stats.find((x) => x.stage === stage);
          return (
            <div key={stage} onClick={() => setStageFilter(stageFilter === stage ? '' : stage)}
              style={{ background: stageFilter === stage ? STAGE_COLORS[stage] : 'var(--bg-card)', color: stageFilter === stage ? '#fff' : 'var(--text-primary)', padding: '10px 18px', borderRadius: 10, border: `2px solid ${stageFilter === stage ? STAGE_COLORS[stage] : 'var(--border)'}`, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, transition: 'all 0.2s' }}>
              <span style={{ fontWeight: 700, fontSize: '1.2rem' }}>{s?.count || 0}</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{STAGE_LABELS[stage]}</span>
            </div>
          );
        })}
      </div>

      {loading ? <Loader /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {jobs.length === 0 ? (
            <div className="card"><div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Nenhum job na fila {stageFilter && `para "${STAGE_LABELS[stageFilter]}"`}</div></div>
          ) : jobs.map((job) => (
            <div key={job.id} className="card" style={{ padding: 0 }}>
              <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <span className="font-mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>{job.order?.orderNumber}</span>
                    <StatusBadge status={job.stage} />
                    {job.priority > 0 && <span className="badge badge-danger">🔥 Urgente</span>}
                  </div>
                  <div style={{ fontWeight: 600 }}>{job.order?.client?.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {job.order?.items?.map((i) => i.product?.name).join(', ')} · Entrega: {formatDate(job.order?.dueDate)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <select className="form-control" style={{ width: 160 }} value={job.assignedTo || ''} onChange={(e) => updateJob(job.id, { assignedTo: e.target.value || null })}>
                    <option value="">Sem responsável</option>
                    {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                  <select className="form-control" style={{ width: 150 }} value={job.stage} onChange={(e) => updateJob(job.id, { stage: e.target.value })}>
                    {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
                  </select>
                  <select className="form-control" style={{ width: 120 }} value={job.priority} onChange={(e) => updateJob(job.id, { priority: parseInt(e.target.value) })}>
                    <option value={0}>Normal</option>
                    <option value={1}>Alta</option>
                    <option value={2}>Urgente</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
