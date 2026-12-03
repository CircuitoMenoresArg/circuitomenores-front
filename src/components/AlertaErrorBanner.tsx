import { AlertCircle, X } from 'lucide-react'
import { ApiError, obtenerMensajeError } from '../api/clienteHttp'

interface AlertaErrorBannerProps {
  error: unknown
  titulo?: string
  onCerrar?: () => void
  onReintentar?: () => void
}

export function AlertaErrorBanner({
  error,
  titulo,
  onCerrar,
  onReintentar,
}: AlertaErrorBannerProps) {
  if (!error) return null

  const mensaje = obtenerMensajeError(error)
  const tituloApi =
    !titulo &&
    error instanceof ApiError &&
    error.status > 0 &&
    error.title &&
    error.title !== mensaje
      ? `${error.title} (${error.status})`
      : null
  const cabecera = titulo || tituloApi

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-peligro bg-peligro-suave p-3.5 text-sm text-peligro"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        {cabecera && <p className="font-semibold">{cabecera}</p>}
        <p className="text-sm leading-snug">{mensaje}</p>
        {onReintentar && (
          <button
            type="button"
            onClick={onReintentar}
            className="mt-1 inline-flex min-h-9 items-center rounded-lg border border-peligro bg-papel px-3 py-1 text-xs font-semibold text-peligro transition hover:bg-peligro hover:text-papel cursor-pointer"
          >
            Reintentar
          </button>
        )}
      </div>
      {onCerrar && (
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar alerta"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-peligro hover:bg-peligro/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
