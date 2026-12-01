interface Props {
  total: number
  limit: number
  offset: number
  onPage: (offset: number) => void
}

export default function Pagination({ total, limit, offset, onPage }: Props) {
  const page = Math.floor(offset / limit) + 1
  const pages = Math.max(1, Math.ceil(total / limit))
  return (
    <div className="pagination">
      <span>Total: {total}</span>
      <div className="pagination-controls">
        <button className="btn btn-secondary btn-sm" disabled={offset === 0} onClick={() => onPage(Math.max(0, offset - limit))}>Anterior</button>
        <span>Página {page} de {pages}</span>
        <button className="btn btn-secondary btn-sm" disabled={offset + limit >= total} onClick={() => onPage(offset + limit)}>Siguiente</button>
      </div>
    </div>
  )
}
