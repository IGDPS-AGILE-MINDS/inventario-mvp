import { ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
  onClose: () => void
}

export default function Modal({ title, children, onClose }: Props) {
  return (
    <div className="overlay-backdrop modal-backdrop open" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="modal-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button aria-label="Cerrar" onClick={onClose} className="btn btn-ghost btn-sm">Cerrar</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}
