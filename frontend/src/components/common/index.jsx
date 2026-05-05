export function StatusBadge({ status }) {
  const config = {
    recebido:              { label: 'Recebido',            cls: 'badge-info' },
    aguardando_pagamento:  { label: 'Aguard. Pagamento',   cls: 'badge-warning' },
    em_design:             { label: 'Em Design',           cls: 'badge-primary' },
    em_producao:           { label: 'Em Produção',         cls: 'badge-primary' },
    finalizado:            { label: 'Finalizado',          cls: 'badge-success' },
    entregue:              { label: 'Entregue',            cls: 'badge-success' },
    cancelado:             { label: 'Cancelado',           cls: 'badge-danger' },
    // production stages
    aguardando:            { label: 'Aguardando',          cls: 'badge-gray' },
    design:                { label: 'Design',              cls: 'badge-primary' },
    impressao:             { label: 'Impressão',           cls: 'badge-warning' },
    acabamento:            { label: 'Acabamento',          cls: 'badge-info' },
    concluido:             { label: 'Concluído',           cls: 'badge-success' },
  };

  const { label, cls } = config[status] || { label: status, cls: 'badge-gray' };
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function Loader() {
  return (
    <div className="loader-wrap">
      <div className="spinner" />
    </div>
  );
}

export function EmptyState({ icon = '📭', message = 'Nenhum resultado encontrado', action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <p>{message}</p>
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(Number(value || 0));
}

export function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('pt-BR');
}

export function formatDateTime(date) {
  if (!date) return '—';
  return new Date(date).toLocaleString('pt-BR');
}

export function isOverdue(dueDate, status) {
  return new Date(dueDate) < new Date() && !['entregue', 'cancelado', 'finalizado'].includes(status);
}
