import { useState, type FormEvent } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { registrarPago } from '../api/finanzasApi'
import { MetodoPagoNum } from '../types/comunDto'
import type { ResumenEscuelitaDto } from '../types/finanzasDto'
import { formatearArs } from '../utils/formatoMoneda'
import { AlertaErrorBanner } from './AlertaErrorBanner'

type ModalidadPago = 'Efectivo' | 'Transferencia' | 'Mixto'

interface PagoMixtoModalProps {
  abierto: boolean
  etapaId: string
  escuelita: ResumenEscuelitaDto | null
  onCerrar: () => void
  onPagoRegistrado: () => Promise<void> | void
}

export function PagoMixtoModal({
  abierto,
  etapaId,
  escuelita,
  onCerrar,
  onPagoRegistrado,
}: PagoMixtoModalProps) {
  const [modalidad, setModalidad] = useState<ModalidadPago>('Efectivo')
  const [montoEfectivo, setMontoEfectivo] = useState('')
  const [montoTransferencia, setMontoTransferencia] = useState('')
  const [observacion, setObservacion] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  if (!abierto || !escuelita) return null

  const montoEfNum = Number(montoEfectivo)
  const montoTrNum = Number(montoTransferencia)

  function aplicarSaldoPendiente() {
    if (!escuelita || escuelita.saldoPendiente <= 0) return
    if (modalidad === 'Efectivo') {
      setMontoEfectivo(String(escuelita.saldoPendiente))
    } else if (modalidad === 'Transferencia') {
      setMontoTransferencia(String(escuelita.saldoPendiente))
    } else {
      const mitad = Math.floor(escuelita.saldoPendiente / 2)
      const resto = escuelita.saldoPendiente - mitad
      setMontoEfectivo(String(mitad))
      setMontoTransferencia(String(resto))
    }
  }

  async function handlePagoTotalDirecto() {
    if (!escuelita || escuelita.saldoPendiente <= 0) return
    if (modalidad === 'Mixto') return

    setError(null)
    setGuardando(true)
    try {
      await registrarPago(etapaId, {
        escuelitaId: escuelita.escuelitaId,
        monto: escuelita.saldoPendiente,
        metodoPago:
          modalidad === 'Efectivo'
            ? MetodoPagoNum.Efectivo
            : MetodoPagoNum.Transferencia,
        observacion: observacion.trim() || 'Pago total',
      })
      await onPagoRegistrado()
      onCerrar()
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!escuelita) return
    setError(null)

    const obsBase = observacion.trim() || null

    if (modalidad === 'Efectivo' && (!Number.isFinite(montoEfNum) || montoEfNum <= 0)) {
      setError(new Error('Ingresá un monto en efectivo mayor a 0.'))
      return
    }
    if (
      modalidad === 'Transferencia' &&
      (!Number.isFinite(montoTrNum) || montoTrNum <= 0)
    ) {
      setError(new Error('Ingresá un monto por transferencia mayor a 0.'))
      return
    }
    if (
      modalidad === 'Mixto' &&
      (!Number.isFinite(montoEfNum) ||
        montoEfNum <= 0 ||
        !Number.isFinite(montoTrNum) ||
        montoTrNum <= 0)
    ) {
      setError(
        new Error(
          'Para un pago mixto, tanto el monto en Efectivo como en Transferencia deben ser mayores a 0.',
        ),
      )
      return
    }

    setGuardando(true)
    let efectivoAcreditado = false

    try {
      if (modalidad === 'Efectivo') {
        await registrarPago(etapaId, {
          escuelitaId: escuelita.escuelitaId,
          monto: montoEfNum,
          metodoPago: MetodoPagoNum.Efectivo,
          observacion: obsBase,
        })
      } else if (modalidad === 'Transferencia') {
        await registrarPago(etapaId, {
          escuelitaId: escuelita.escuelitaId,
          monto: montoTrNum,
          metodoPago: MetodoPagoNum.Transferencia,
          observacion: obsBase,
        })
      } else {
        await registrarPago(etapaId, {
          escuelitaId: escuelita.escuelitaId,
          monto: montoEfNum,
          metodoPago: MetodoPagoNum.Efectivo,
          observacion: obsBase ? `${obsBase} (Pago mixto · Efectivo)` : 'Pago mixto · Efectivo',
        })
        efectivoAcreditado = true

        await registrarPago(etapaId, {
          escuelitaId: escuelita.escuelitaId,
          monto: montoTrNum,
          metodoPago: MetodoPagoNum.Transferencia,
          observacion: obsBase
            ? `${obsBase} (Pago mixto · Transferencia)`
            : 'Pago mixto · Transferencia',
        })
      }

      await onPagoRegistrado()
      onCerrar()
    } catch (err) {
      if (efectivoAcreditado) {
        await onPagoRegistrado()
        setError(
          new Error(
            'Se registró el tramo en Efectivo, pero falló el tramo de Transferencia. Revisá el historial antes de reintentar.',
          ),
        )
      } else {
        setError(err)
      }
    } finally {
      setGuardando(false)
    }
  }

  const totalPreview =
    modalidad === 'Efectivo'
      ? Number.isFinite(montoEfNum) && montoEfNum > 0
        ? montoEfNum
        : 0
      : modalidad === 'Transferencia'
        ? Number.isFinite(montoTrNum) && montoTrNum > 0
          ? montoTrNum
          : 0
        : (Number.isFinite(montoEfNum) && montoEfNum > 0 ? montoEfNum : 0) +
          (Number.isFinite(montoTrNum) && montoTrNum > 0 ? montoTrNum : 0)

  const excedente =
    escuelita.saldoPendiente > 0 && totalPreview > escuelita.saldoPendiente
      ? totalPreview - escuelita.saldoPendiente
      : 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pago-modal-titulo"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-borde bg-papel p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-tinta-suave uppercase">
              Módulo de Caja
            </p>
            <h3
              id="pago-modal-titulo"
              className="font-display text-xl font-bold text-bosque"
            >
              Registrar pago · {escuelita.escuelitaNombre}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            aria-label="Cerrar modal de pago"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-borde bg-crema px-3.5 py-2.5 text-xs">
          <div>
            <span className="text-tinta-suave">
              {escuelita.saldoPendiente < 0 ? 'Saldo a favor: ' : 'Saldo pendiente: '}
            </span>
            <strong className="text-sm font-bold text-bosque tabular-nums">
              {formatearArs(Math.abs(escuelita.saldoPendiente))}
            </strong>
          </div>
          {escuelita.saldoPendiente > 0 && modalidad === 'Mixto' && (
            <button
              type="button"
              onClick={aplicarSaldoPendiente}
              className="rounded-lg bg-lima-suave px-2.5 py-1 text-xs font-bold text-bosque hover:bg-lima cursor-pointer"
            >
              Repartir saldo
            </button>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {Boolean(error) && (
            <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
          )}

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-bosque">
              Modalidad de pago
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-borde bg-arena p-1">
              {(['Efectivo', 'Transferencia', 'Mixto'] as ModalidadPago[]).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setModalidad(op)}
                  className={`min-h-11 rounded-lg px-2 py-1.5 text-xs font-bold transition cursor-pointer ${
                    modalidad === op
                      ? 'bg-bosque text-lima'
                      : 'text-tinta-suave hover:text-bosque'
                  }`}
                >
                  {op}
                </button>
              ))}
            </div>
          </div>

          {escuelita.saldoPendiente > 0 && modalidad !== 'Mixto' && (
            <div className="space-y-2">
              <button
                type="button"
                disabled={guardando}
                onClick={() => void handlePagoTotalDirecto()}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-lima px-4 py-2.5 text-sm font-bold text-bosque transition hover:bg-lima-brillo cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Pagado en su totalidad · {modalidad} (
                  {formatearArs(escuelita.saldoPendiente)})
                </span>
              </button>
              <p className="text-center text-xs text-tinta-suave">
                O ingresá otro monto (parcial o si abonó de más en efectivo)
              </p>
            </div>
          )}

          {(modalidad === 'Efectivo' || modalidad === 'Mixto') && (
            <div>
              <label
                htmlFor="pago-monto-efectivo"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Monto en Efectivo (ARS)
              </label>
              <input
                id="pago-monto-efectivo"
                type="number"
                min="0.01"
                step="0.01"
                value={montoEfectivo}
                onChange={(e) => setMontoEfectivo(e.target.value)}
                placeholder="Ej. 15000"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>
          )}

          {(modalidad === 'Transferencia' || modalidad === 'Mixto') && (
            <div>
              <label
                htmlFor="pago-monto-transferencia"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Monto por Transferencia (ARS)
              </label>
              <input
                id="pago-monto-transferencia"
                type="number"
                min="0.01"
                step="0.01"
                value={montoTransferencia}
                onChange={(e) => setMontoTransferencia(e.target.value)}
                placeholder="Ej. 10000"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>
          )}

          {excedente > 0 && (
            <div
              role="status"
              className="rounded-xl border border-cancha/30 bg-cancha-suave px-3.5 py-2.5 text-xs font-semibold text-cancha tabular-nums"
            >
              Abona {formatearArs(excedente)} de más sobre el saldo pendiente (quedará
              registrado como saldo a favor / vuelto).
            </div>
          )}

          <div>
            <label
              htmlFor="pago-observacion"
              className="mb-1 block text-xs font-semibold text-bosque"
            >
              Observación (opcional)
            </label>
            <input
              id="pago-observacion"
              type="text"
              maxLength={450}
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              placeholder="Ej. Seña sábado / comprobante #442"
              className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-bosque px-4 py-3 text-sm text-papel">
            <span className="text-arena">Total a registrar</span>
            <strong className="text-base font-bold text-lima tabular-nums">
              {formatearArs(totalPreview)}
            </strong>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCerrar}
              disabled={guardando}
              className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-semibold text-bosque hover:bg-arena cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-papel transition hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : 'Confirmar pago'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
