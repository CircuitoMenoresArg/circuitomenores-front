import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeftRight, Search, UserCheck, X } from 'lucide-react'
import { listarEscuelitas } from '../api/escuelitasApi'
import { listarJugadores } from '../api/jugadoresApi'
import { reemplazarJugadorPareja } from '../api/parejasApi'
import type { EscuelitaDto } from '../types/escuelitaDto'
import type { JugadorDto } from '../types/jugadorDto'
import type { ParejaDto } from '../types/parejaDto'
import { AlertaErrorBanner } from './AlertaErrorBanner'

interface ReemplazarJugadorModalProps {
  abierto: boolean
  etapaId: string
  parejaInicial?: ParejaDto | null
  parejasDisponibles?: ParejaDto[]
  onReemplazado: (actualizada: ParejaDto) => void
  onCerrar: () => void
}

export function ReemplazarJugadorModal({
  abierto,
  etapaId,
  parejaInicial = null,
  parejasDisponibles,
  onReemplazado,
  onCerrar,
}: ReemplazarJugadorModalProps) {
  const listaParejas = useMemo(
    () =>
      parejaInicial
        ? [parejaInicial]
        : (parejasDisponibles ?? []),
    [parejaInicial, parejasDisponibles],
  )

  const [parejaIdSeleccionada, setParejaIdSeleccionada] = useState(
    () => listaParejas[0]?.id ?? '',
  )

  const parejaActiva = useMemo(
    () =>
      listaParejas.find((p) => p.id === parejaIdSeleccionada) ??
      listaParejas[0] ??
      null,
    [listaParejas, parejaIdSeleccionada],
  )

  const [jugadorSalienteId, setJugadorSalienteId] = useState(
    () => parejaActiva?.jugador1Id ?? '',
  )
  const [escuelitas, setEscuelitas] = useState<EscuelitaDto[]>([])
  const [escuelitaFiltro, setEscuelitaFiltro] = useState('')
  const [buscar, setBuscar] = useState('')
  const [jugadores, setJugadores] = useState<JugadorDto[]>([])
  const [cargandoJugadores, setCargandoJugadores] = useState(false)
  const [jugadorEntranteId, setJugadorEntranteId] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    if (!abierto) return
    const primera = listaParejas[0] ?? null
    setParejaIdSeleccionada(primera?.id ?? '')
    setJugadorSalienteId(primera?.jugador1Id ?? '')
    setJugadorEntranteId('')
    setError(null)
  }, [abierto, listaParejas])

  useEffect(() => {
    if (!parejaActiva) return
    if (
      jugadorSalienteId !== parejaActiva.jugador1Id &&
      jugadorSalienteId !== parejaActiva.jugador2Id
    ) {
      setJugadorSalienteId(parejaActiva.jugador1Id)
    }
  }, [parejaActiva, jugadorSalienteId])

  useEffect(() => {
    if (!abierto) return
    const controller = new AbortController()
    async function cargarEscuelitas() {
      try {
        const res = await listarEscuelitas(controller.signal)
        setEscuelitas(res)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    void cargarEscuelitas()
    return () => controller.abort()
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    const controller = new AbortController()
    async function cargarCandidatos() {
      setCargandoJugadores(true)
      try {
        const lista = await listarJugadores(
          {
            escuelitaId: escuelitaFiltro || undefined,
            buscar: buscar.trim() || undefined,
          },
          controller.signal,
        )
        setJugadores(lista)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      } finally {
        setCargandoJugadores(false)
      }
    }
    void cargarCandidatos()
    return () => controller.abort()
  }, [abierto, escuelitaFiltro, buscar])

  const candidatos = useMemo(() => {
    if (!parejaActiva) return jugadores
    return jugadores.filter(
      (j) => j.id !== parejaActiva.jugador1Id && j.id !== parejaActiva.jugador2Id,
    )
  }, [jugadores, parejaActiva])

  if (!abierto) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!parejaActiva || !jugadorSalienteId || !jugadorEntranteId) {
      setError(new Error('Seleccioná el jugador que sale y el jugador reemplazo.'))
      return
    }
    setGuardando(true)
    setError(null)
    try {
      const actualizada = await reemplazarJugadorPareja(etapaId, parejaActiva.id, {
        jugadorSalienteId,
        jugadorEntranteId,
      })
      onReemplazado(actualizada)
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
      aria-labelledby="reemplazar-jugador-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/70 p-4"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-borde bg-papel p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="reemplazar-jugador-titulo"
              className="flex items-center gap-2 font-display text-xl font-bold text-bosque"
            >
              <ArrowLeftRight className="h-5 w-5 text-terracota" aria-hidden="true" />
              <span>Reemplazar jugador</span>
            </h3>
            <p className="mt-0.5 text-xs text-tinta-suave">
              Disponible únicamente antes de que la pareja dispute su primer partido.
            </p>
          </div>
          <button
            type="button"
            disabled={guardando}
            aria-label="Cerrar modal de reemplazo"
            onClick={onCerrar}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-tinta-suave hover:bg-arena cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {Boolean(error) && (
          <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
        )}

        {!parejaActiva ? (
          <p className="rounded-xl border border-borde bg-crema p-4 text-sm text-tinta-suave">
            No hay parejas habilitadas sin partidos jugados para reemplazar jugador.
          </p>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {!parejaInicial && listaParejas.length > 0 && (
              <div>
                <label
                  htmlFor="reemplazo-pareja"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Pareja
                </label>
                <select
                  id="reemplazo-pareja"
                  value={parejaActiva.id}
                  onChange={(e) => {
                    const nueva = listaParejas.find((p) => p.id === e.target.value)
                    setParejaIdSeleccionada(e.target.value)
                    setJugadorSalienteId(nueva?.jugador1Id ?? '')
                    setJugadorEntranteId('')
                  }}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque"
                >
                  {listaParejas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.jugador1Nombre} / {p.jugador2Nombre} ({p.categoriaNombre})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-bosque">
                1. ¿Qué jugador sale de la pareja?
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  {
                    id: parejaActiva.jugador1Id,
                    nombre: parejaActiva.jugador1Nombre,
                    esc: parejaActiva.escuelita1Nombre,
                  },
                  {
                    id: parejaActiva.jugador2Id,
                    nombre: parejaActiva.jugador2Nombre,
                    esc: parejaActiva.escuelita2Nombre,
                  },
                ].map((op) => {
                  const sel = jugadorSalienteId === op.id
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setJugadorSalienteId(op.id)}
                      className={`min-h-11 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                        sel
                          ? 'border-bosque bg-bosque text-lima'
                          : 'border-borde bg-crema text-bosque hover:bg-arena'
                      }`}
                    >
                      <p className="text-xs font-bold leading-snug">{op.nombre}</p>
                      <p
                        className={`text-xs ${sel ? 'text-arena/90' : 'text-tinta-suave'}`}
                      >
                        {op.esc}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-bosque">
                2. Elegí el jugador entrante
              </span>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-tinta-suave"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Buscar jugador entrante"
                    value={buscar}
                    onChange={(e) => setBuscar(e.target.value)}
                    placeholder="Buscar por nombre o apellido..."
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema pr-3 pl-9 text-base text-bosque"
                  />
                </div>

                <select
                  aria-label="Filtrar jugador entrante por escuelita"
                  value={escuelitaFiltro}
                  onChange={(e) => setEscuelitaFiltro(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque"
                >
                  <option value="">Todas las escuelitas</option>
                  {escuelitas.map((esc) => (
                    <option key={esc.id} value={esc.id}>
                      {esc.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {cargandoJugadores ? (
                <p className="text-xs text-tinta-suave">Cargando jugadores...</p>
              ) : candidatos.length === 0 ? (
                <p className="rounded-xl border border-borde bg-crema p-3 text-xs text-tinta-suave">
                  No se encontraron jugadores disponibles con ese filtro.
                </p>
              ) : (
                <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {candidatos.map((j) => {
                    const sel = jugadorEntranteId === j.id
                    return (
                      <button
                        key={j.id}
                        type="button"
                        onClick={() => setJugadorEntranteId(j.id)}
                        className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                          sel
                            ? 'border-bosque bg-lima-suave text-bosque'
                            : 'border-borde bg-papel text-bosque hover:bg-crema'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-snug">
                            {j.nombre} {j.apellido}
                          </p>
                          <p className="text-xs text-tinta-suave">{j.escuelitaNombre}</p>
                        </div>
                        {sel && (
                          <UserCheck
                            className="h-4 w-4 shrink-0 text-saldado"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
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
                disabled={guardando || !jugadorEntranteId}
                className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
              >
                {guardando ? 'Reemplazando...' : 'Confirmar reemplazo'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
