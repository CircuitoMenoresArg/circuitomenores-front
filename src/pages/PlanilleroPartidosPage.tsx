import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Lock, LogOut, RefreshCw, Trophy } from 'lucide-react'
import {
  ApiError,
  limpiarSesionPlanillero,
  obtenerSesionPlanillero,
  registrarHandlerPlanilleroNoAutorizado,
} from '../api/clienteHttp'
import {
  cargarResultadoPlanillero,
  listarPartidosPlanillero,
} from '../api/planilleroApi'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import {
  CargarResultadoModal,
  type PartidoEditableResultado,
} from '../components/CargarResultadoModal'
import { LogoMarca } from '../components/LogoMarca'
import { ETIQUETA_ESTADO_PARTIDO, type EstadoPartido } from '../types/comunDto'
import type {
  CargarResultadoPartidoDto,
  PartidoPlanilleroDto,
} from '../types/planilleroDto'
import type { SetPartidoDto } from '../types/zonaDto'
import {
  etiquetaInstancia,
  formatearFecha,
  formatearFechaHora,
} from '../utils/formatoMoneda'

type FiltroEstado = 'Todos' | 'Pendientes' | 'Jugados'

function formatearSets(sets: SetPartidoDto[]): string {
  if (!sets || sets.length === 0) return ''
  return sets
    .slice()
    .sort((a, b) => a.numeroSet - b.numeroSet)
    .map((s) => {
      if (s.esSuperTiebreak) {
        return `STB ${s.tiebreakPareja1 ?? 0}-${s.tiebreakPareja2 ?? 0}`
      }
      const tb =
        s.tiebreakPareja1 !== null && s.tiebreakPareja2 !== null
          ? `(${s.tiebreakPareja1}-${s.tiebreakPareja2})`
          : ''
      return `${s.gamesPareja1}-${s.gamesPareja2}${tb}`
    })
    .join(' · ')
}

export function PlanilleroPartidosPage() {
  const { etapaSedeId = '' } = useParams()
  const navigate = useNavigate()

  const [sesion] = useState(() => obtenerSesionPlanillero())
  const [partidos, setPartidos] = useState<PartidoPlanilleroDto[]>([])
  const [canchaFiltro, setCanchaFiltro] = useState<number | 'Todas'>('Todas')
  const [jornadaFiltro, setJornadaFiltro] = useState<string>('Todas')
  const [estadoFiltro, setEstadoFiltro] = useState<FiltroEstado>('Todos')

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [mensajeOk, setMensajeOk] = useState<string | null>(null)
  const [partidoAEditar, setPartidoAEditar] =
    useState<PartidoEditableResultado | null>(null)

  const sesionValida = Boolean(sesion && sesion.etapaSedeId === etapaSedeId)

  useEffect(() => {
    if (!sesionValida) {
      navigate(`/planillero/${etapaSedeId}`, { replace: true })
      return
    }

    registrarHandlerPlanilleroNoAutorizado(() => {
      navigate(`/planillero/${etapaSedeId}?motivo=sesion-expirada`, { replace: true })
    })

    return () => {
      registrarHandlerPlanilleroNoAutorizado(null)
    }
  }, [etapaSedeId, navigate, sesionValida])

  const cargarPartidos = useCallback(
    async (silencioso = false) => {
      if (!sesionValida) return
      if (!silencioso) setCargando(true)
      try {
        const lista = await listarPartidosPlanillero()
        setPartidos(lista)
      } catch (err) {
        if (!silencioso) setError(err)
      } finally {
        if (!silencioso) setCargando(false)
      }
    },
    [sesionValida],
  )

  useEffect(() => {
    void cargarPartidos()
  }, [cargarPartidos])

  useEffect(() => {
    if (!sesionValida || partidoAEditar) return
    const id = window.setInterval(() => {
      void cargarPartidos(true)
    }, 15000)
    return () => window.clearInterval(id)
  }, [cargarPartidos, partidoAEditar, sesionValida])

  const canchasDisponibles = useMemo(() => {
    const nums = new Set<number>()
    for (const p of partidos) {
      if (p.numeroCancha !== null) nums.add(p.numeroCancha)
    }
    return Array.from(nums).sort((a, b) => a - b)
  }, [partidos])

  const jornadasDisponibles = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const p of partidos) {
      if (!mapa.has(p.etapaSedeJornadaId)) {
        mapa.set(p.etapaSedeJornadaId, p.fechaJornada)
      }
    }
    return Array.from(mapa.entries())
  }, [partidos])

  const partidosFiltrados = useMemo(() => {
    return partidos.filter((p) => {
      if (canchaFiltro !== 'Todas' && p.numeroCancha !== canchaFiltro) return false
      if (jornadaFiltro !== 'Todas' && p.etapaSedeJornadaId !== jornadaFiltro) {
        return false
      }
      if (estadoFiltro === 'Pendientes' && p.estado !== 'Programado') return false
      if (estadoFiltro === 'Jugados' && p.estado === 'Programado') return false
      return true
    })
  }, [partidos, canchaFiltro, jornadaFiltro, estadoFiltro])

  const todosBloqueados =
    partidos.length > 0 && partidos.every((p) => !p.puedeEditar)

  function handleSalir() {
    limpiarSesionPlanillero()
    navigate(`/planillero/${etapaSedeId}`, { replace: true })
  }

  function abrirModalResultado(partido: PartidoPlanilleroDto) {
    setError(null)
    setMensajeOk(null)
    setPartidoAEditar({
      id: partido.id,
      pareja1Id: partido.pareja1Id,
      pareja1Nombre: partido.pareja1Nombre,
      pareja2Id: partido.pareja2Id,
      pareja2Nombre: partido.pareja2Nombre,
      tipoFormato: partido.tipoFormato,
      estado: partido.estado,
      parejaGanadoraId: partido.parejaGanadoraId,
      observacion: partido.observacion,
      concurrencyToken: partido.concurrencyToken,
      sets: partido.sets,
    })
  }

  async function guardarResultado(dto: CargarResultadoPartidoDto) {
    if (!partidoAEditar) return
    try {
      const res = await cargarResultadoPlanillero(partidoAEditar.id, dto)
      setPartidos((prev) =>
        prev.map((p) => (p.id === res.partido.id ? res.partido : p)),
      )
      setMensajeOk(
        res.llaveActualizada
          ? 'Resultado guardado y cuadro de llave actualizado.'
          : 'Resultado guardado y tabla de zona actualizada.',
      )
      void cargarPartidos(true)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        void cargarPartidos(true)
        const baseDetail = err.detail?.trim() || ''
        const yaMencionaOrganizador = /organizador/i.test(baseDetail)
        const detalleFinal = yaMencionaOrganizador
          ? baseDetail
          : `${baseDetail ? `${baseDetail} ` : ''}Pedile al organizador que lo corrija desde su panel.`
        throw new ApiError(409, 'Corrección reservada al organizador', detalleFinal)
      }
      throw err
    }
  }

  if (!sesionValida || !sesion) return null

  return (
    <div className="min-h-screen bg-crema text-bosque pb-10">
      <header className="sticky top-0 z-30 bg-bosque px-4 py-3.5 text-papel shadow-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <LogoMarca size="sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-lima">
                {sesion.etapaNombre}
              </p>
              <h1 className="truncate font-display text-base font-bold">
                {sesion.nombreComplejo}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void cargarPartidos()}
              aria-label="Actualizar partidos"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-bosque-suave px-3 py-1.5 text-xs font-bold text-lima hover:bg-bosque-suave/80 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              type="button"
              onClick={handleSalir}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-bosque-suave px-3 py-1.5 text-xs font-semibold text-crema hover:bg-bosque-suave cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {Boolean(error) && (
          <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
        )}

        {mensajeOk && (
          <div
            role="status"
            className="rounded-xl border border-saldado/30 bg-saldado-suave px-4 py-2.5 text-sm font-semibold text-saldado"
          >
            {mensajeOk}
          </div>
        )}

        {todosBloqueados && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border-2 border-bosque bg-arena p-4 text-sm font-bold text-bosque"
          >
            <Lock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p>Jornada o zonas cerradas por la organización</p>
              <p className="mt-0.5 text-xs font-normal text-tinta-suave">
                La planilla está en modo solo lectura. Cualquier corrección debe hacerla
                el organizador.
              </p>
            </div>
          </div>
        )}

        {/* Filtros rápidos táctiles */}
        <section className="space-y-2.5 rounded-2xl border border-borde bg-papel p-3.5">
          {canchasDisponibles.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setCanchaFiltro('Todas')}
                className={`min-h-10 shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  canchaFiltro === 'Todas'
                    ? 'bg-bosque text-lima'
                    : 'bg-crema text-bosque border border-borde'
                }`}
              >
                Todas las canchas
              </button>
              {canchasDisponibles.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setCanchaFiltro(num)}
                  className={`min-h-10 shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold tabular-nums transition cursor-pointer ${
                    canchaFiltro === num
                      ? 'bg-bosque text-lima'
                      : 'bg-crema text-bosque border border-borde'
                  }`}
                >
                  Cancha {num}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-borde bg-arena p-1 flex-1 sm:flex-initial">
              {(['Todos', 'Pendientes', 'Jugados'] as FiltroEstado[]).map((est) => (
                <button
                  key={est}
                  type="button"
                  onClick={() => setEstadoFiltro(est)}
                  className={`min-h-9 rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
                    estadoFiltro === est
                      ? 'bg-papel text-bosque shadow-xs'
                      : 'text-tinta-suave'
                  }`}
                >
                  {est}
                </button>
              ))}
            </div>

            {jornadasDisponibles.length > 1 && (
              <select
                aria-label="Filtrar por jornada"
                value={jornadaFiltro}
                onChange={(e) => setJornadaFiltro(e.target.value)}
                className="min-h-10 rounded-xl border border-borde bg-crema px-3 text-xs font-semibold text-bosque"
              >
                <option value="Todas">Todas las jornadas</option>
                {jornadasDisponibles.map(([id, fecha]) => (
                  <option key={id} value={id}>
                    Jornada {formatearFecha(fecha)}
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        {cargando ? (
          <p className="text-sm text-tinta-suave">Cargando partidos del complejo...</p>
        ) : partidosFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-borde bg-papel p-6 text-center space-y-1.5">
            <p className="text-sm font-bold text-bosque">
              No hay partidos programados para los filtros actuales.
            </p>
            {partidos.length === 0 && (
              <p className="text-xs text-tinta-suave">
                Si todavía no aparecen partidos en este complejo, el organizador debe
                generar las zonas y ejecutar el grillado en la pestaña{' '}
                <strong>Horarios</strong>.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {partidosFiltrados.map((partido) => {
              const marcador = formatearSets(partido.sets)
              const esEscuelita = partido.tipoFormato === 'Escuelita4Games'
              return (
                <article
                  key={partido.id}
                  className="rounded-2xl border border-borde bg-papel p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="rounded-full bg-bosque px-2.5 py-0.5 font-bold text-lima tabular-nums">
                        {partido.numeroCancha !== null
                          ? `Cancha ${partido.numeroCancha}`
                          : 'Sin cancha'}
                      </span>
                      <span className="rounded-full bg-arena px-2.5 py-0.5 font-bold text-bosque">
                        {partido.categoriaNombre} ·{' '}
                        {esEscuelita ? '4 Games' : '6 Games'}
                      </span>
                      {partido.zonaNombre ? (
                        <span className="rounded-full bg-crema px-2.5 py-0.5 font-semibold text-tinta-suave">
                          {partido.zonaNombre}
                        </span>
                      ) : partido.instanciaLlave ? (
                        <span className="rounded-full bg-cancha-suave px-2.5 py-0.5 font-semibold text-cancha">
                          {etiquetaInstancia(partido.instanciaLlave)}
                        </span>
                      ) : null}
                    </div>

                    <span className="text-xs font-bold text-tinta-suave tabular-nums">
                      {partido.fechaHoraProgramada
                        ? formatearFechaHora(partido.fechaHoraProgramada)
                        : formatearFecha(partido.fechaJornada)}
                    </span>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-borde bg-crema p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          partido.parejaGanadoraId === partido.pareja1Id
                            ? 'text-saldado'
                            : 'text-bosque'
                        }`}
                      >
                        {partido.pareja1Nombre || 'Pareja 1'}
                      </span>
                      <span className="text-xs text-tinta-suave">
                        {partido.escuelita1Nombre}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-borde pt-1.5">
                      <span
                        className={`text-sm font-bold ${
                          partido.parejaGanadoraId === partido.pareja2Id
                            ? 'text-saldado'
                            : 'text-bosque'
                        }`}
                      >
                        {partido.pareja2Nombre || 'Pareja 2'}
                      </span>
                      <span className="text-xs text-tinta-suave">
                        {partido.escuelita2Nombre}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          partido.estado === 'Programado'
                            ? 'bg-arena text-bosque'
                            : 'bg-saldado-suave text-saldado'
                        }`}
                      >
                        {ETIQUETA_ESTADO_PARTIDO[partido.estado as EstadoPartido] ||
                          partido.estado}
                      </span>
                      {marcador && (
                        <strong className="text-sm font-extrabold text-bosque tabular-nums">
                          {marcador}
                        </strong>
                      )}
                    </div>

                    {partido.puedeEditar ? (
                      <button
                        type="button"
                        onClick={() => abrirModalResultado(partido)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-lima px-4 py-2 text-xs font-bold text-bosque hover:bg-lima-brillo cursor-pointer"
                      >
                        <Trophy className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {partido.estado === 'Programado'
                            ? 'Cargar resultado'
                            : 'Editar resultado'}
                        </span>
                      </button>
                    ) : (
                      <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-arena px-3 py-1.5 text-xs font-bold text-tinta-suave">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Bloqueado</span>
                      </span>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      {partidoAEditar && (
        <CargarResultadoModal
          key={`${partidoAEditar.id}-${partidoAEditar.concurrencyToken}`}
          abierto
          partido={partidoAEditar}
          onGuardar={guardarResultado}
          onCerrar={() => setPartidoAEditar(null)}
        />
      )}
    </div>
  )
}
