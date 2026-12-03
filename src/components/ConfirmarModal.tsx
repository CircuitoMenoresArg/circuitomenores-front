import { X } from 'lucide-react'

interface ConfirmarModalProps {
  abierto: boolean
  titulo: string
  descripcion: string
  textoConfirmar?: string
  variante?: 'bosque' | 'peligro'
  procesando?: boolean
  onConfirmar: () => void
  onCancelar: () => void
}

export function ConfirmarModal({
  abierto,
  titulo,
  descripcion,
  textoConfirmar = 'Confirmar',
  variante = 'bosque',
  procesando = false,
  onConfirmar,
  onCancelar,
}: ConfirmarModalProps) {
  if (!abierto) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmar-modal-titulo"
    >
      <div className="w-full max-w-md rounded-2xl border border-borde bg-papel p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h3
            id="confirmar-modal-titulo"
            className="font-display text-lg font-bold text-bosque"
          >
            {titulo}
          </h3>
          <button
            type="button"
            onClick={onCancelar}
            disabled={procesando}
            aria-label="Cerrar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-sm text-tinta-suave">{descripcion}</p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancelar}
            disabled={procesando}
            className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-semibold text-bosque transition hover:bg-arena cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={procesando}
            className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold text-papel transition cursor-pointer disabled:opacity-50 ${
              variante === 'peligro'
                ? 'bg-peligro hover:bg-peligro/90'
                : 'bg-bosque hover:bg-bosque-suave'
            }`}
          >
            {procesando ? 'Procesando...' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  )
}
