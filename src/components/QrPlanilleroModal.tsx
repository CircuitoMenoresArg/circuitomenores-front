import { useState } from 'react'
import { Check, Copy, MessageCircle, QrCode, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import {
  construirUrlPlanillero,
  construirUrlWhatsApp,
} from '../utils/formatoMoneda'

interface QrPlanilleroModalProps {
  abierto: boolean
  sedeId: string
  nombreComplejo: string
  etapaNombre: string
  onCerrar: () => void
}

export function QrPlanilleroModal({
  abierto,
  sedeId,
  nombreComplejo,
  etapaNombre,
  onCerrar,
}: QrPlanilleroModalProps) {
  const [copiado, setCopiado] = useState(false)

  if (!abierto) return null

  const urlAcceso = construirUrlPlanillero(sedeId)
  const mensajeWhatsApp = `Planilla en vivo · ${etapaNombre}\nSede: ${nombreComplejo}\nIngresá desde tu celular: ${urlAcceso}\n(Te paso el PIN de 6 dígitos por privado)`

  async function copiarLink() {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(urlAcceso)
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
      aria-labelledby="qr-modal-titulo"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-bosque bg-papel shadow-2xl">
        <div className="flex items-start justify-between gap-3 bg-bosque px-5 py-4 text-papel">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lima px-2.5 py-0.5 text-xs font-bold text-bosque uppercase">
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              Acceso Planillero
            </span>
            <h3 id="qr-modal-titulo" className="mt-2 font-display text-xl font-bold">
              {nombreComplejo}
            </h3>
            <p className="text-xs text-arena">{etapaNombre}</p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar modal QR"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-arena hover:bg-bosque-suave cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-col items-center rounded-2xl border border-borde bg-crema p-5">
            <div className="rounded-xl border border-borde bg-papel p-3">
              <QRCodeSVG
                value={urlAcceso}
                size={188}
                bgColor="#FFFFFF"
                fgColor="#132219"
                level="M"
              />
            </div>
            <p className="mt-3 text-center text-xs text-tinta-suave">
              Escaneando el QR o abriendo el link entrás directo a la sede. El PIN se
              pide al ingresar.
            </p>
          </div>

          <div className="rounded-xl border border-borde bg-crema px-3 py-2">
            <p className="text-xs font-semibold text-tinta-suave">Link directo</p>
            <p className="mt-0.5 truncate text-xs font-semibold text-bosque tabular-nums">
              {urlAcceso}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void copiarLink()}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-bold text-bosque transition hover:bg-arena cursor-pointer"
            >
              {copiado ? (
                <>
                  <Check className="h-4 w-4 text-saldado" aria-hidden="true" />
                  <span>Link copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copiar link</span>
                </>
              )}
            </button>

            <a
              href={construirUrlWhatsApp(mensajeWhatsApp)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-lima px-4 py-2 text-sm font-bold text-bosque transition hover:bg-lima-brillo"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Enviar por WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
