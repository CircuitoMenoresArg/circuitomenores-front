import { useState, type FormEvent } from 'react'
import { KeyRound, X } from 'lucide-react'
import { AlertaErrorBanner } from './AlertaErrorBanner'

interface CambiarPasswordModalProps {
  abierto: boolean
  titulo?: string
  subtitulo?: string
  requierePasswordActual?: boolean
  textoConfirmar?: string
  onGuardar: (datos: {
    passwordActual: string
    nuevoPassword: string
  }) => Promise<void>
  onCerrar: () => void
}

export function CambiarPasswordModal({
  abierto,
  titulo = 'Cambiar mi contraseña',
  subtitulo = 'Elegí una contraseña de al menos 8 caracteres.',
  requierePasswordActual = true,
  textoConfirmar = 'Guardar contraseña',
  onGuardar,
  onCerrar,
}: CambiarPasswordModalProps) {
  const [passwordActual, setPasswordActual] = useState('')
  const [nuevoPassword, setNuevoPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  if (!abierto) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (requierePasswordActual && !passwordActual) {
      setError(new Error('Ingresá tu contraseña actual.'))
      return
    }
    if (nuevoPassword.length < 8) {
      setError(new Error('La nueva contraseña debe tener al menos 8 caracteres.'))
      return
    }
    if (nuevoPassword !== confirmacion) {
      setError(new Error('La confirmación no coincide con la nueva contraseña.'))
      return
    }

    setGuardando(true)
    try {
      await onGuardar({ passwordActual, nuevoPassword })
      setPasswordActual('')
      setNuevoPassword('')
      setConfirmacion('')
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cambiar-password-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/70 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-borde bg-papel p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="cambiar-password-titulo"
              className="flex items-center gap-2 font-display text-xl font-bold text-bosque"
            >
              <KeyRound className="h-5 w-5 text-terracota" aria-hidden="true" />
              <span>{titulo}</span>
            </h3>
            {subtitulo && (
              <p className="mt-0.5 text-xs text-tinta-suave">{subtitulo}</p>
            )}
          </div>

          <button
            type="button"
            disabled={guardando}
            aria-label="Cerrar"
            onClick={onCerrar}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-tinta-suave hover:bg-arena cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {Boolean(error) && (
          <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3" noValidate>
          {requierePasswordActual && (
            <div>
              <label
                htmlFor="pwd-actual"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Contraseña actual
              </label>
              <input
                id="pwd-actual"
                type="password"
                autoComplete="current-password"
                required
                value={passwordActual}
                onChange={(e) => setPasswordActual(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="pwd-nueva"
              className="mb-1 block text-xs font-semibold text-bosque"
            >
              Nueva contraseña (mín. 8 caracteres)
            </label>
            <input
              id="pwd-nueva"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={nuevoPassword}
              onChange={(e) => setNuevoPassword(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
            />
          </div>

          <div>
            <label
              htmlFor="pwd-confirmar"
              className="mb-1 block text-xs font-semibold text-bosque"
            >
              Confirmar nueva contraseña
            </label>
            <input
              id="pwd-confirmar"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={guardando}
              onClick={onCerrar}
              className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-semibold text-bosque hover:bg-arena cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : textoConfirmar}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
