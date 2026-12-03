import { useState } from 'react'
import { Check, Copy, KeyRound, MessageCircle } from 'lucide-react'
import { construirUrlWhatsApp } from '../utils/formatoMoneda'

interface PinUnicoModalProps {
  abierto: boolean
  nombreSede: string
  pin: string
  titulo?: string
  urlPlanillero?: string
  onCerrar: () => void
}

function formatearPinVisual(pin: string): string {
  const limpio = pin.trim()
  if (limpio.length === 6) {
    return `${limpio.slice(0, 3)} · ${limpio.slice(3)}`
  }
  return limpio
}

export function PinUnicoModal({
  abierto,
  nombreSede,
  pin,
  titulo = 'PIN de Planillero generado',
  urlPlanillero,
  onCerrar,
}: PinUnicoModalProps) {
  const [copiado, setCopiado] = useState(false)

  if (!abierto) return null

  const mensajeWhatsApp = urlPlanillero
    ? `Planilla en vivo · Sede: ${nombreSede}\nLink: ${urlPlanillero}\nPIN de acceso: ${pin}`
    : null

  async function copiarPin() {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(pin)
      }
      setCopiado(true)
    } catch {
      setCopiado(true)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-titulo"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-bosque bg-papel shadow-2xl">
        <div className="bg-bosque px-5 py-6 text-center text-papel">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lima px-3 py-1 text-xs font-bold tracking-wide text-bosque uppercase">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Visualización única
          </span>
          <h3 id="pin-modal-titulo" className="mt-3 font-display text-xl font-bold">
            {titulo}
          </h3>
          <p className="mt-1 text-sm text-arena">{nombreSede}</p>

          <div className="mt-4 rounded-xl border border-bosque-suave bg-[#0B150F] px-4 py-4">
            <p
              data-testid="pin-planillero-valor"
              className="text-3xl font-extrabold tracking-[0.22em] text-lima tabular-nums"
            >
              {formatearPinVisual(pin)}
            </p>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-arena/90">
            Guardá o enviá este PIN al planillero ahora. Por seguridad{' '}
            <strong className="text-lima">no volverá a mostrarse</strong>; si se pierde
            vas a poder rotarlo y generar uno nuevo.
          </p>
        </div>

        <div className="space-y-2.5 bg-papel p-4">
          <button
            type="button"
            onClick={() => void copiarPin()}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-lima px-4 py-2.5 text-sm font-bold text-bosque transition hover:bg-lima-brillo cursor-pointer"
          >
            {copiado ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>PIN {pin} copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copiar PIN de 6 dígitos</span>
              </>
            )}
          </button>

          {mensajeWhatsApp && (
            <a
              href={construirUrlWhatsApp(mensajeWhatsApp)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-bosque px-4 py-2.5 text-sm font-bold text-lima transition hover:bg-bosque-suave"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Enviar link + PIN por WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={onCerrar}
            className="min-h-11 w-full rounded-xl border border-borde bg-crema px-4 py-2.5 text-sm font-semibold text-bosque transition hover:bg-arena cursor-pointer"
          >
            Ya lo guardé · Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
