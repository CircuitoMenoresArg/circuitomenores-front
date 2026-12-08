import { ArrowLeftRight, Trash2 } from 'lucide-react'
import type { ParejaDto } from '../types/parejaDto'
import { formatearArs } from '../utils/formatoMoneda'

interface ParejaCardProps {
  pareja: ParejaDto
  puedeEliminar?: boolean
  eliminando?: boolean
  onEliminar?: (pareja: ParejaDto) => void
  puedeReemplazar?: boolean
  onReemplazar?: (pareja: ParejaDto) => void
}

export function ParejaCard({
  pareja,
  puedeEliminar = false,
  eliminando = false,
  onEliminar,
  puedeReemplazar = false,
  onReemplazar,
}: ParejaCardProps) {
  const esMixta = pareja.escuelita1Id !== pareja.escuelita2Id

  return (
    <article className="rounded-xl border border-borde bg-papel p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
              esMixta
                ? 'bg-cancha-suave text-cancha'
                : 'bg-lima-suave text-saldado'
            }`}
          >
            {esMixta ? 'Pareja Mixta · 2 Escuelitas' : 'Pareja Propia'}
          </span>
          <span className="rounded-full bg-arena px-2.5 py-0.5 text-xs font-semibold text-bosque">
            {pareja.categoriaNombre}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {puedeReemplazar && onReemplazar && (
            <button
              type="button"
              onClick={() => onReemplazar(pareja)}
              aria-label={`Reemplazar jugador en pareja ${pareja.jugador1Nombre} y ${pareja.jugador2Nombre}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-borde bg-crema px-2.5 py-1 text-xs font-semibold text-bosque transition hover:bg-arena cursor-pointer"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reemplazar jugador</span>
            </button>
          )}

          {puedeEliminar && onEliminar && (
            <button
              type="button"
              onClick={() => onEliminar(pareja)}
              disabled={eliminando}
              aria-label={`Dar de baja pareja ${pareja.jugador1Nombre} y ${pareja.jugador2Nombre}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-peligro/30 bg-peligro-suave px-2.5 py-1 text-xs font-semibold text-peligro transition hover:bg-peligro hover:text-papel cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Baja</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-borde bg-crema px-3 py-2">
          <p className="text-sm font-bold text-bosque">{pareja.jugador1Nombre}</p>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-tinta-suave">
            <span className="truncate">{pareja.escuelita1Nombre}</span>
            <span className="font-semibold text-bosque tabular-nums">
              {formatearArs(pareja.precioJugador1)}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-borde bg-crema px-3 py-2">
          <p className="text-sm font-bold text-bosque">{pareja.jugador2Nombre}</p>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-tinta-suave">
            <span className="truncate">{pareja.escuelita2Nombre}</span>
            <span className="font-semibold text-bosque tabular-nums">
              {formatearArs(pareja.precioJugador2)}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
