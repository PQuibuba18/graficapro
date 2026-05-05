export default function Pagination({ page, pages, total, limit, onPage }) {
  if (pages <= 1) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="pagination">
      <span>Mostrando {from}–{to} de {total} registros</span>
      <div className="pagination-controls">
        <button className="page-btn" disabled={page === 1} onClick={() => onPage(1)}>«</button>
        <button className="page-btn" disabled={page === 1} onClick={() => onPage(page - 1)}>‹</button>
        {Array.from({ length: Math.min(5, pages) }, (_, i) => {
          let p;
          if (pages <= 5) p = i + 1;
          else if (page <= 3) p = i + 1;
          else if (page >= pages - 2) p = pages - 4 + i;
          else p = page - 2 + i;
          return (
            <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onPage(p)}>
              {p}
            </button>
          );
        })}
        <button className="page-btn" disabled={page === pages} onClick={() => onPage(page + 1)}>›</button>
        <button className="page-btn" disabled={page === pages} onClick={() => onPage(pages)}>»</button>
      </div>
    </div>
  );
}
