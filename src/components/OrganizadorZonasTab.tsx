import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowUp,
  Lock,
  LockOpen,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { listarParejas } from '../api/parejasApi'
import {
  cargarResultadoOrganizador,
  deshacerResultadoOrganizador,
} from '../api/partidosApi'
import {
  cerrarZona,
  generarZonas,
  listarZonasCategoria,
  reabrirZona,
  reubicarParejasZonas,
} from '../api/zonasApi'
import { ETIQUETA_ESTADO_PARTIDO, type EstadoPartido } from '../types/comunDto'
import type { EtapaCategoriaDto } from '../types/etapaDto'
import type { ParejaDto } from '../types/parejaDto'
import type { CargarResultadoPartidoDto } from '../types/planilleroDto'
import type { PartidoZonaDto, SetPartidoDto, ZonaDetalleDto } from '../types/zonaDto'
import { formatearFechaHora } from '../utils/formatoMoneda'
import { AlertaErrorBanner } from './AlertaErrorBanner'
import { useToast } from './toastContextBase'
import {
  CargarResultadoModal,
  type PartidoEditableResultado,
} from './CargarResultadoModal'
import { ConfirmarModal } from './ConfirmarModal'
import { ReemplazarJugadorModal } from './ReemplazarJugadorModal'
import { TablaZonaCard } from './TablaZonaCard'

interface OrganizadorZonasTabProps {
  etapaId: string
  categorias: EtapaCategoriaDto[]
}

function resolverNombrePareja(
  zona: ZonaDetalleDto,
  parejaId: string | null,
  nombreDirecto: string | null,
  fallback: string,
): string {
  if (nombreDirecto && nombreDirecto.trim()) return nombreDirecto
  if (parejaId) {
    const fila = zona.tabla.filas.find((f) => f.parejaId === parejaId)
    if (fila && fila.parejaNombre.trim()) return fila.parejaNombre
    const pareja = zona.parejas.find((p) => p.id === parejaId)
    if (pareja) return `${pareja.jugador1Nombre} / ${pareja.jugador2Nombre}`
  }
  return fallback
}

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

export function OrganizadorZonasTab({
  etapaId,
  categorias,
}: OrganizadorZonasTabProps) {
  const { mostrarToast } = useToast()
  const [etapaCategoriaId, setEtapaCategoriaId] = useState<string>(
    () => categorias[0]?.id || '',
  )
  const [zonas, setZonas] = useState<ZonaDetalleDto[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [mensajeOk, setMensajeOk] = useState<string | null>(null)

  // Generación
  const [cantidadZonas, setCantidadZonas] = useState('')
  const [regenerar, setRegenerar] = useState(false)
  const [confirmarRegenerar, setConfirmarRegenerar] = useState(false)
  const [generando, setGenerando] = useState(false)

  // Reubicación manual
  const [editandoReubicacion, setEditandoReubicacion] = useState(false)
  const [mapaParejaZona, setMapaParejaZona] = useState<Record<string, string>>({})
  const [guardandoReubicacion, setGuardandoReubicacion] = useState(false)

  // Resultado partido y deshacer
  const [partidoAEditar, setPartidoAEditar] =
    useState<PartidoEditableResultado | null>(null)
  const [partidoADeshacer, setPartidoADeshacer] = useState<PartidoZonaDto | null>(null)
  const [deshaciendo, setDeshaciendo] = useState(false)

  // Reemplazo de jugador
  const [parejasReemplazables, setParejasReemplazables] = useState<ParejaDto[]>([])
  const [modalReemplazarAbierto, setModalReemplazarAbierto] = useState(false)
  const [cargandoReemplazo, setCargandoReemplazo] = useState(false)

  // Cierre / Desempate manual / Reapertura
  const [zonaACerrar, setZonaACerrar] = useState<ZonaDetalleDto | null>(null)
  const [ordenManual, setOrdenManual] = useState<string[]>([])
  const [motivoDesempate, setMotivoDesempate] = useState('')
  const [procesandoZona, setProcesandoZona] = useState(false)

  const categoriaActiva = useMemo(
    () => categorias.find((c) => c.id === etapaCategoriaId) || null,
    [categorias, etapaCategoriaId],
  )

  const cargarZonas = useCallback(
    async (silencioso = false) => {
      if (!etapaId || !etapaCategoriaId) return
      if (!silencioso) setCargando(true)
      try {
        const lista = await listarZonasCategoria(etapaId, etapaCategoriaId)
        setZonas(lista)
      } catch (err) {
        if (!silencioso) setError(err)
      } finally {
        if (!silencioso) setCargando(false)
      }
    },
    [etapaId, etapaCategoriaId],
  )

  useEffect(() => {
    setEditandoReubicacion(false)
    void cargarZonas()
  }, [cargarZonas])

  useEffect(() => {
    if (!etapaCategoriaId || editandoReubicacion || partidoAEditar || zonaACerrar) {
      return
    }
    const id = window.setInterval(() => {
      void cargarZonas(true)
    }, 20000)
    return () => window.clearInterval(id)
  }, [cargarZonas, editandoReubicacion, etapaCategoriaId, partidoAEditar, zonaACerrar])

  const puedeReubicar = useMemo(() => {
    if (zonas.length < 2) return false
    const hayCerrada = zonas.some((z) => z.cerrada)
    const hayPartidoJugado = zonas.some((z) =>
      z.partidos.some((p) => p.estado !== 'Programado'),
    )
    return !hayCerrada && !hayPartidoJugado
  }, [zonas])

  async function ejecutarGeneracion() {
    if (!etapaId || !etapaCategoriaId) return
    setGenerando(true)
    setError(null)
    setMensajeOk(null)
    try {
      const cant = cantidadZonas.trim() ? Number(cantidadZonas) : null
      const generadas = await generarZonas(etapaId, etapaCategoriaId, {
        cantidadZonas: cant,
        regenerarSiExisten: regenerar || zonas.length > 0,
      })
      setZonas(generadas)
      setConfirmarRegenerar(false)
      setEditandoReubicacion(false)
      const msg = `Zonas generadas para ${categoriaActiva?.categoriaNombre || 'la categoría'}.`
      setMensajeOk(msg)
      mostrarToast(msg)
    } catch (err) {
      setError(err)
      setConfirmarRegenerar(false)
    } finally {
      setGenerando(false)
    }
  }

  function handleClickGenerar() {
    if (zonas.length > 0 && !regenerar) {
      setConfirmarRegenerar(true)
      return
    }
    void ejecutarGeneracion()
  }

  function abrirEditorReubicacion() {
    const mapa: Record<string, string> = {}
    for (const z of zonas) {
      for (const p of z.parejas) {
        mapa[p.id] = z.id
      }
    }
    setMapaParejaZona(mapa)
    setEditandoReubicacion(true)
    setError(null)
  }

  async function guardarReubicacion() {
    if (!etapaId || !etapaCategoriaId) return
    setGuardandoReubicacion(true)
    setError(null)
    setMensajeOk(null)
    try {
      const payload = {
        zonas: zonas.map((z) => ({
          zonaId: z.id,
          parejasIds: Object.entries(mapaParejaZona)
            .filter(([, zId]) => zId === z.id)
            .map(([parejaId]) => parejaId),
        })),
      }
      const actualizadas = await reubicarParejasZonas(
        etapaId,
        etapaCategoriaId,
        payload,
      )
      setZonas(actualizadas)
      setEditandoReubicacion(false)
      setMensajeOk('Parejas reubicadas y fixture actualizado.')
      mostrarToast('Parejas reubicadas y fixture actualizado.')
    } catch (err) {
      setError(err)
    } finally {
      setGuardandoReubicacion(false)
    }
  }

  function abrirModalCerrarZona(zona: ZonaDetalleDto) {
    setZonaACerrar(zona)
    setOrdenManual(zona.tabla.filas.map((f) => f.parejaId))
    setMotivoDesempate(zona.motivoDesempateManual || '')
    setError(null)
  }

  function moverParejaOrden(indice: number, delta: -1 | 1) {
    const destino = indice + delta
    if (destino < 0 || destino >= ordenManual.length) return
    setOrdenManual((prev) => {
      const copia = [...prev]
      const temp = copia[indice]
      copia[indice] = copia[destino]
      copia[destino] = temp
      return copia
    })
  }

  async function confirmarCierreZona() {
    if (!etapaId || !zonaACerrar) return
    if (zonaACerrar.tabla.requiereDesempate && !motivoDesempate.trim()) {
      setError(new Error('Indicá el motivo del desempate manual antes de cerrar la zona.'))
      return
    }

    setProcesandoZona(true)
    setError(null)
    setMensajeOk(null)
    try {
      const actualizada = await cerrarZona(etapaId, zonaACerrar.id, {
        ordenManualParejas: zonaACerrar.tabla.requiereDesempate ? ordenManual : null,
        motivoDesempateManual: zonaACerrar.tabla.requiereDesempate
          ? motivoDesempate.trim()
          : null,
        concurrencyToken: zonaACerrar.concurrencyToken,
      })
      setZonas((prev) =>
        prev.map((z) => (z.id === actualizada.id ? actualizada : z)),
      )
      setZonaACerrar(null)
      const msg = `Zona "${actualizada.nombre}" cerrada correctamente.`
      setMensajeOk(msg)
      mostrarToast(msg)
    } catch (err) {
      setError(err)
    } finally {
      setProcesandoZona(false)
    }
  }

  async function handleReabrirZona(zona: ZonaDetalleDto) {
    if (!etapaId) return
    setError(null)
    setMensajeOk(null)
    try {
      const actualizada = await reabrirZona(etapaId, zona.id)
      setZonas((prev) =>
        prev.map((z) => (z.id === actualizada.id ? actualizada : z)),
      )
      const msg = `Zona "${actualizada.nombre}" reabierta.`
      setMensajeOk(msg)
      mostrarToast(msg)
    } catch (err) {
      setError(err)
    }
  }

  function abrirResultadoPartido(zona: ZonaDetalleDto, partido: PartidoZonaDto) {
    setPartidoAEditar({
      id: partido.id,
      pareja1Id: partido.pareja1Id,
      pareja1Nombre: resolverNombrePareja(
        zona,
        partido.pareja1Id,
        partido.pareja1Nombre,
        'Pareja 1',
      ),
      pareja2Id: partido.pareja2Id,
      pareja2Nombre: resolverNombrePareja(
        zona,
        partido.pareja2Id,
        partido.pareja2Nombre,
        'Pareja 2',
      ),
      tipoFormato: categoriaActiva?.tipoFormato || 'Competencia6Games',
      estado: partido.estado,
      parejaGanadoraId: partido.parejaGanadoraId,
      observacion: partido.observacion,
      concurrencyToken: partido.concurrencyToken,
      sets: partido.sets,
    })
  }

  async function guardarResultadoComoOrganizador(dto: CargarResultadoPartidoDto) {
    if (!etapaId || !partidoAEditar) return
    await cargarResultadoOrganizador(etapaId, partidoAEditar.id, dto)
    setMensajeOk('Resultado actualizado y tabla recalculada.')
    mostrarToast('Resultado actualizado y tabla recalculada.')
    await cargarZonas(true)
  }

  async function confirmarDeshacerPartido() {
    if (!etapaId || !partidoADeshacer) return
    setDeshaciendo(true)
    setError(null)
    setMensajeOk(null)
    try {
      await deshacerResultadoOrganizador(etapaId, partidoADeshacer.id, {
        concurrencyToken: partidoADeshacer.concurrencyToken,
      })
      setPartidoADeshacer(null)
      setMensajeOk('Resultado deshecho y tabla de zona recalculada.')
      mostrarToast('Resultado deshecho y tabla de zona recalculada.')
      await cargarZonas(true)
    } catch (err) {
      setError(err)
      setPartidoADeshacer(null)
    } finally {
      setDeshaciendo(false)
    }
  }

  async function abrirModalReemplazar() {
    if (!etapaId || !etapaCategoriaId) return
    setCargandoReemplazo(true)
    setError(null)
    setMensajeOk(null)
    try {
      const lista = await listarParejas(etapaId, { etapaCategoriaId })
      const parejasConPartidos = new Set<string>()
      for (const z of zonas) {
        for (const f of z.tabla.filas) {
          if (f.pj > 0) parejasConPartidos.add(f.parejaId)
        }
      }
      const sinJugar = lista.filter((p) => !parejasConPartidos.has(p.id))
      if (sinJugar.length === 0) {
        setError(
          new Error(
            'Todas las parejas de esta categoría ya disputaron al menos un partido.',
          ),
        )
        return
      }
      setParejasReemplazables(sinJugar)
      setModalReemplazarAbierto(true)
    } catch (err) {
      setError(err)
    } finally {
      setCargandoReemplazo(false)
    }
  }

  if (categorias.length === 0) {
    return (
      <div className="rounded-2xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
        Esta etapa no tiene categorías cargadas todavía.
      </div>
    )
  }

  return (
    <div className="space-y-5">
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

      {/* Barra de categoría + generador */}
      <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-4">
        <p className="rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs text-tinta-suave">
          <strong className="text-bosque">Paso 1:</strong> Generá zonas (dejá{' '}
          <em>Cantidad</em> vacío para armar grupos de 3–4 parejas).{' '}
          <strong className="text-bosque">Paso 2:</strong> Pasá a la pestaña{' '}
          <strong>Horarios</strong> para asignar sede y hora al Planillero.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <label
              htmlFor="zonas-categoria-select"
              className="mb-1 block text-xs font-semibold text-bosque"
            >
              Categoría a gestionar
            </label>
            <select
              id="zonas-categoria-select"
              value={etapaCategoriaId}
              onChange={(e) => setEtapaCategoriaId(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base font-semibold text-bosque outline-none focus:border-bosque"
            >
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.categoriaNombre}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => void cargarZonas()}
            disabled={cargando}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-borde bg-crema px-4 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-borde pt-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label
              htmlFor="zonas-cantidad-input"
              className="mb-1 block text-xs font-semibold text-bosque"
            >
              Cantidad de zonas (opcional)
            </label>
            <input
              id="zonas-cantidad-input"
              type="number"
              min={1}
              max={64}
              value={cantidadZonas}
              onChange={(e) => setCantidadZonas(e.target.value)}
              placeholder="Automático"
              className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
            />
          </div>

          <label className="flex min-h-11 items-center gap-2 rounded-xl border border-borde bg-crema px-3 py-2 text-xs font-semibold text-bosque cursor-pointer">
            <input
              type="checkbox"
              checked={regenerar}
              onChange={(e) => setRegenerar(e.target.checked)}
              className="h-4 w-4 accent-bosque"
            />
            <span>Regenerar si ya existen zonas</span>
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={generando}
              onClick={handleClickGenerar}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-bosque px-4 py-2 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{generando ? 'Generando...' : 'Generar zonas'}</span>
            </button>

            {puedeReubicar && !editandoReubicacion && (
              <button
                type="button"
                onClick={abrirEditorReubicacion}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-lima px-3.5 py-2 text-xs font-bold text-bosque hover:bg-lima-brillo cursor-pointer"
              >
                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                <span>Reubicar</span>
              </button>
            )}

            {zonas.length > 0 && (
              <button
                type="button"
                disabled={cargandoReemplazo}
                onClick={() => void abrirModalReemplazar()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer disabled:opacity-50"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                <span>
                  {cargandoReemplazo ? 'Cargando...' : 'Reemplazar jugador'}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Editor de reubicación manual */}
      {editandoReubicacion && (
        <section className="rounded-2xl border-2 border-bosque bg-papel p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-bosque">
                Reubicar parejas manualmente
              </h3>
              <p className="text-xs text-tinta-suave">
                Mové parejas entre zonas antes de jugar. Al guardar se regeneran los
                cruces de cada zona.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditandoReubicacion(false)}
              className="text-xs font-semibold text-tinta-suave underline cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="space-y-2">
            {zonas.flatMap((z) =>
              z.parejas.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col gap-2 rounded-xl border border-borde bg-crema p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-xs">
                    <p className="font-bold text-bosque">
                      {p.jugador1Nombre} / {p.jugador2Nombre}
                    </p>
                    <p className="text-tinta-suave">
                      {p.escuelita1Nombre}
                      {p.escuelita2Nombre !== p.escuelita1Nombre
                        ? ` · ${p.escuelita2Nombre}`
                        : ''}
                    </p>
                  </div>

                  <select
                    aria-label={`Zona asignada para ${p.jugador1Nombre} y ${p.jugador2Nombre}`}
                    value={mapaParejaZona[p.id] || z.id}
                    onChange={(e) =>
                      setMapaParejaZona((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="min-h-10 rounded-xl border border-borde bg-papel px-3 text-sm font-semibold text-bosque sm:w-44"
                  >
                    {zonas.map((dest) => (
                      <option key={dest.id} value={dest.id}>
                        {dest.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )),
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={guardandoReubicacion}
              onClick={() => void guardarReubicacion()}
              className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
            >
              {guardandoReubicacion ? 'Guardando...' : 'Guardar reubicación'}
            </button>
          </div>
        </section>
      )}

      {/* Listado de zonas */}
      {cargando ? (
        <p className="text-sm text-tinta-suave">Cargando zonas...</p>
      ) : zonas.length === 0 ? (
        <div className="rounded-2xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
          Todavía no hay zonas generadas para esta categoría.
        </div>
      ) : (
        <div className="space-y-5">
          {zonas.map((zona) => (
            <article
              key={zona.id}
              className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borde pb-3">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display text-xl font-bold text-bosque">
                    {zona.nombre}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      zona.cerrada
                        ? 'bg-bosque text-lima'
                        : 'bg-saldado-suave text-saldado'
                    }`}
                  >
                    {zona.cerrada ? (
                      <>
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>Cerrada</span>
                      </>
                    ) : (
                      <>
                        <LockOpen className="h-3 w-3" aria-hidden="true" />
                        <span>Abierta</span>
                      </>
                    )}
                  </span>
                </div>

                {zona.cerrada ? (
                  <button
                    type="button"
                    onClick={() => void handleReabrirZona(zona)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                  >
                    <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reabrir zona</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => abrirModalCerrarZona(zona)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-bosque px-3.5 py-1.5 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cerrar zona</span>
                  </button>
                )}
              </div>

              <TablaZonaCard
                tabla={zona.tabla}
                desempateManualAplicado={zona.desempateManualAplicado}
                motivoDesempateManual={zona.motivoDesempateManual}
              />

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-tinta-suave uppercase">
                  Partidos de {zona.nombre} ({zona.partidos.length})
                </h4>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {zona.partidos.map((partido) => {
                    const marcador = formatearSets(partido.sets)
                    const nombreP1 = resolverNombrePareja(
                      zona,
                      partido.pareja1Id,
                      partido.pareja1Nombre,
                      'Pareja 1',
                    )
                    const nombreP2 = resolverNombrePareja(
                      zona,
                      partido.pareja2Id,
                      partido.pareja2Nombre,
                      'Pareja 2',
                    )
                    return (
                      <div
                        key={partido.id}
                        className="flex flex-col justify-between gap-2.5 rounded-xl border border-borde bg-crema p-3"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-tinta-suave tabular-nums">
                            {partido.sedeNombre
                              ? `${partido.sedeNombre}${
                                  partido.fechaHoraProgramada
                                    ? ` · ${formatearFechaHora(partido.fechaHoraProgramada)}`
                                    : ''
                                }`
                              : 'Sin horario asignado'}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold ${
                              partido.estado === 'Programado'
                                ? 'bg-arena text-bosque'
                                : 'bg-saldado-suave text-saldado'
                            }`}
                          >
                            {ETIQUETA_ESTADO_PARTIDO[partido.estado as EstadoPartido] ||
                              partido.estado}
                          </span>
                        </div>

                        <div className="space-y-0.5 text-sm font-bold text-bosque">
                          <p
                            className={
                              partido.parejaGanadoraId === partido.pareja1Id
                                ? 'text-saldado'
                                : ''
                            }
                          >
                            {nombreP1}
                          </p>
                          <p
                            className={
                              partido.parejaGanadoraId === partido.pareja2Id
                                ? 'text-saldado'
                                : ''
                            }
                          >
                            {nombreP2}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-borde pt-2">
                          <span className="text-xs font-bold text-bosque tabular-nums">
                            {marcador || 'Sin resultado'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {partido.estado !== 'Programado' && (
                              <button
                                type="button"
                                onClick={() => setPartidoADeshacer(partido)}
                                aria-label={`Deshacer resultado ${nombreP1} vs ${nombreP2}`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-peligro/35 bg-peligro-suave px-2.5 py-1 text-xs font-bold text-peligro hover:bg-peligro hover:text-papel cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Deshacer</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => abrirResultadoPartido(zona, partido)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-papel px-2.5 py-1 text-xs font-bold text-bosque border border-borde hover:bg-lima cursor-pointer"
                            >
                              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {partido.estado === 'Programado'
                                  ? 'Cargar'
                                  : 'Corregir'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmarModal
        abierto={confirmarRegenerar}
        titulo="Regenerar zonas existentes"
        descripcion="Ya existen zonas en esta categoría. Si regenerás, se reemplazarán las zonas y cruces actuales."
        textoConfirmar="Sí, regenerar zonas"
        variante="peligro"
        procesando={generando}
        onConfirmar={() => void ejecutarGeneracion()}
        onCancelar={() => setConfirmarRegenerar(false)}
      />

      {/* Modal de cierre de zona + desempate manual */}
      {zonaACerrar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cerrar-zona-titulo"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-borde bg-papel p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3
                  id="cerrar-zona-titulo"
                  className="font-display text-xl font-bold text-bosque"
                >
                  Cerrar {zonaACerrar.nombre}
                </h3>
                <p className="text-xs text-tinta-suave">
                  Al cerrarla, los planilleros no podrán editar partidos de esta zona.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZonaACerrar(null)}
                aria-label="Cerrar modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {zonaACerrar.tabla.requiereDesempate ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-alerta/40 bg-alerta-suave p-3 text-xs font-semibold text-alerta">
                  Hay empate absoluto. Ordená manualmente la tabla con las flechas e
                  indicá el motivo (ej. sorteo o partido desempate).
                </div>

                <ul className="space-y-1.5">
                  {ordenManual.map((parejaId, idx) => {
                    const fila = zonaACerrar.tabla.filas.find(
                      (f) => f.parejaId === parejaId,
                    )
                    const empatada = fila?.empatePendiente
                    return (
                      <li
                        key={parejaId}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                          empatada
                            ? 'border-alerta bg-alerta-suave/50'
                            : 'border-borde bg-crema'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="h-6 w-6 shrink-0 rounded-full bg-bosque text-lima font-bold flex items-center justify-center tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="truncate font-bold text-bosque">
                            {fila?.parejaNombre || parejaId}
                          </span>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moverParejaOrden(idx, -1)}
                            aria-label={`Subir a ${fila?.parejaNombre}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-borde bg-papel text-bosque hover:bg-arena cursor-pointer disabled:opacity-40"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === ordenManual.length - 1}
                            onClick={() => moverParejaOrden(idx, 1)}
                            aria-label={`Bajar a ${fila?.parejaNombre}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-borde bg-papel text-bosque hover:bg-arena cursor-pointer disabled:opacity-40"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>

                <div>
                  <label
                    htmlFor="motivo-desempate-input"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Motivo de desempate manual
                  </label>
                  <input
                    id="motivo-desempate-input"
                    type="text"
                    maxLength={300}
                    required
                    value={motivoDesempate}
                    onChange={(e) => setMotivoDesempate(e.target.value)}
                    placeholder="Ej. Sorteo en mesa de control"
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-bosque">
                ¿Confirmás cerrar <strong>{zonaACerrar.nombre}</strong> y fijar las
                posiciones finales?
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={procesandoZona}
                onClick={() => setZonaACerrar(null)}
                className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-semibold text-bosque hover:bg-arena cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={procesandoZona}
                onClick={() => void confirmarCierreZona()}
                className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
              >
                {procesandoZona ? 'Cerrando...' : 'Confirmar cierre de zona'}
              </button>
            </div>
          </div>
        </div>
      )}

      {partidoAEditar && (
        <CargarResultadoModal
          key={`${partidoAEditar.id}-${partidoAEditar.concurrencyToken}`}
          abierto
          partido={partidoAEditar}
          onGuardar={guardarResultadoComoOrganizador}
          onCerrar={() => setPartidoAEditar(null)}
        />
      )}

      <ConfirmarModal
        abierto={Boolean(partidoADeshacer)}
        titulo="Deshacer resultado del partido"
        descripcion="El partido volverá a estado Programado y se recalculará la tabla de posiciones de la zona."
        textoConfirmar="Deshacer resultado"
        variante="peligro"
        procesando={deshaciendo}
        onConfirmar={() => void confirmarDeshacerPartido()}
        onCancelar={() => setPartidoADeshacer(null)}
      />

      <ReemplazarJugadorModal
        abierto={modalReemplazarAbierto}
        etapaId={etapaId}
        parejasDisponibles={parejasReemplazables}
        onReemplazado={() => {
          setModalReemplazarAbierto(false)
          setMensajeOk('Jugador reemplazado correctamente en la pareja.')
          void cargarZonas(true)
        }}
        onCerrar={() => setModalReemplazarAbierto(false)}
      />
    </div>
  )
}
