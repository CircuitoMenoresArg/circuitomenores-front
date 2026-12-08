import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  CalendarClock,
  Pencil,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { ApiError } from '../api/clienteHttp'
import {
  editarEtiquetasLlave,
  generarLlave,
  obtenerLlave,
  promoverPareja,
  resolverEtiquetasLlave,
} from '../api/llavesApi'
import { listarParejas } from '../api/parejasApi'
import {
  cargarResultadoOrganizador,
  deshacerResultadoOrganizador,
} from '../api/partidosApi'
import type { EtapaCategoriaDto } from '../types/etapaDto'
import type {
  AsignacionEtiquetaLlaveDto,
  LlaveDetalleDto,
} from '../types/llaveDto'
import type { ParejaDto } from '../types/parejaDto'
import type { CargarResultadoPartidoDto } from '../types/planilleroDto'
import { agruparPartidosPorRonda } from '../utils/formatoMoneda'
import { AlertaErrorBanner } from './AlertaErrorBanner'
import {
  CargarResultadoModal,
  type PartidoEditableResultado,
} from './CargarResultadoModal'
import { ConfirmarModal } from './ConfirmarModal'
import {
  CuadroLlavesBracket,
  type DraftEtiquetaCruce,
  type PartidoBracketData,
} from './CuadroLlavesBracket'

interface OrganizadorLlavesTabProps {
  etapaId: string
  categorias: EtapaCategoriaDto[]
  onIrAHorariosDomingo?: () => void
}

export function OrganizadorLlavesTab({
  etapaId,
  categorias,
  onIrAHorariosDomingo,
}: OrganizadorLlavesTabProps) {
  const [etapaCategoriaId, setEtapaCategoriaId] = useState(
    () => categorias[0]?.id || '',
  )
  const [llave, setLlave] = useState<LlaveDetalleDto | null>(null)
  const [parejasCategoria, setParejasCategoria] = useState<ParejaDto[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [mensajeOk, setMensajeOk] = useState<string | null>(null)

  // Generación / Regeneración simplificada
  const [cuposPorZona, setCuposPorZona] = useState('')
  const [generando, setGenerando] = useState(false)
  const [confirmarRegenerarAbierto, setConfirmarRegenerarAbierto] = useState(false)
  const [resolviendo, setResolviendo] = useState(false)

  // Edición de etiquetas en 1ª ronda
  const [editandoEtiquetas, setEditandoEtiquetas] = useState(false)
  const [draftEtiquetas, setDraftEtiquetas] = useState<
    Record<string, DraftEtiquetaCruce>
  >({})
  const [guardandoEtiquetas, setGuardandoEtiquetas] = useState(false)

  // Promoción a categoría superior
  const [modalPromoverAbierto, setModalPromoverAbierto] = useState(false)
  const [parejaPromoverId, setParejaPromoverId] = useState('')
  const [categoriaDestinoId, setCategoriaDestinoId] = useState('')
  const [cuposOrigenPromo, setCuposOrigenPromo] = useState('')
  const [cuposDestinoPromo, setCuposDestinoPromo] = useState('')
  const [promoviendo, setPromoviendo] = useState(false)
  const [errorPromocion, setErrorPromocion] = useState<unknown>(null)

  // Carga/edición y deshacer resultado de partido
  const [partidoAEditar, setPartidoAEditar] =
    useState<PartidoEditableResultado | null>(null)
  const [partidoADeshacer, setPartidoADeshacer] =
    useState<{ id: string; concurrencyToken: string } | null>(null)
  const [cascadeDeshacer, setCascadeDeshacer] = useState<{
    partidoId: string
    concurrencyToken: string
    detalle: string
  } | null>(null)
  const [cascadeEditar, setCascadeEditar] = useState<{
    partidoId: string
    dto: CargarResultadoPartidoDto
    detalle: string
  } | null>(null)
  const [procesandoDeshacer, setProcesandoDeshacer] = useState(false)

  const categoriaActual = useMemo(
    () => categorias.find((c) => c.id === etapaCategoriaId) ?? null,
    [categorias, etapaCategoriaId],
  )

  const categoriasSuperiores = useMemo(() => {
    if (!categoriaActual) return []
    return categorias
      .filter((c) => c.orden > categoriaActual.orden)
      .sort((a, b) => a.orden - b.orden)
  }, [categorias, categoriaActual])

  const puedePromover =
    categoriaActual?.tipoFormato === 'Escuelita4Games' &&
    categoriasSuperiores.length > 0

  const cargarLlave = useCallback(async () => {
    if (!etapaId || !etapaCategoriaId) return
    setCargando(true)
    setError(null)
    try {
      const [dataLlave, listaParejas] = await Promise.all([
        obtenerLlave(etapaId, etapaCategoriaId),
        listarParejas(etapaId, { etapaCategoriaId }).catch(() => [] as ParejaDto[]),
      ])
      setLlave(dataLlave)
      setParejasCategoria(listaParejas)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }, [etapaId, etapaCategoriaId])

  useEffect(() => {
    setEditandoEtiquetas(false)
    void cargarLlave()
  }, [cargarLlave])

  // Respaldo de nombres completos y escuelitas desde parejas inscriptas
  const mapaParejas = useMemo(() => {
    const mapa = new Map<string, { nombre: string; escuelitas: string }>()
    for (const p of parejasCategoria) {
      const escuelitas =
        p.escuelita1Id === p.escuelita2Id
          ? p.escuelita1Nombre
          : `${p.escuelita1Nombre} / ${p.escuelita2Nombre}`
      mapa.set(p.id, {
        nombre: `${p.jugador1Nombre} / ${p.jugador2Nombre}`,
        escuelitas,
      })
    }
    return mapa
  }, [parejasCategoria])

  const partidosEnriquecidos = useMemo(() => {
    if (!llave) return []
    return llave.partidos.map((p) => {
      const p1 = p.pareja1Id ? mapaParejas.get(p.pareja1Id) : undefined
      const p2 = p.pareja2Id ? mapaParejas.get(p.pareja2Id) : undefined
      return {
        ...p,
        pareja1Nombre: p.pareja1Nombre || p1?.nombre || null,
        escuelita1Nombre: p.escuelita1Nombre || p1?.escuelitas || null,
        pareja2Nombre: p.pareja2Nombre || p2?.nombre || null,
        escuelita2Nombre: p.escuelita2Nombre || p2?.escuelitas || null,
      }
    })
  }, [llave, mapaParejas])

  const rondasAgrupadas = useMemo(
    () => agruparPartidosPorRonda(partidosEnriquecidos),
    [partidosEnriquecidos],
  )

  const primeraInstancia = rondasAgrupadas[0]?.instancia ?? null
  const hayPartidosLlave = partidosEnriquecidos.length > 0
  const tieneResultadosCargados = useMemo(
    () => partidosEnriquecidos.some((p) => p.estado !== 'Programado'),
    [partidosEnriquecidos],
  )

  const parejasDisponiblesPromocion = useMemo(
    () => parejasCategoria.filter((p) => p.etapaCategoriaId === etapaCategoriaId),
    [parejasCategoria, etapaCategoriaId],
  )

  async function ejecutarGenerarLlave(regenerar: boolean) {
    if (!etapaId || !etapaCategoriaId) return
    setGenerando(true)
    setError(null)
    setMensajeOk(null)
    try {
      const cupos = cuposPorZona.trim() ? Number(cuposPorZona) : null
      const data = await generarLlave(etapaId, etapaCategoriaId, {
        cuposPorZona: cupos,
        subirSiguiente: true,
        regenerarSiExisten: regenerar,
      })
      setLlave(data)
      setEditandoEtiquetas(false)
      setConfirmarRegenerarAbierto(false)
      setMensajeOk(
        regenerar
          ? 'Llave regenerada con las posiciones actuales de las zonas.'
          : 'Llave generada y clasificados asignados según las zonas.',
      )
    } catch (err) {
      setError(err)
      setConfirmarRegenerarAbierto(false)
    } finally {
      setGenerando(false)
    }
  }

  function handleClickGenerar() {
    if (hayPartidosLlave) {
      setConfirmarRegenerarAbierto(true)
      return
    }
    void ejecutarGenerarLlave(false)
  }

  async function handleResolverEtiquetas() {
    if (!etapaId || !etapaCategoriaId) return
    setResolviendo(true)
    setError(null)
    setMensajeOk(null)
    try {
      const data = await resolverEtiquetasLlave(etapaId, etapaCategoriaId)
      setLlave(data)
      setMensajeOk('Clasificados actualizados según la tabla vigente de las zonas.')
    } catch (err) {
      setError(err)
    } finally {
      setResolviendo(false)
    }
  }

  function iniciarEdicionEtiquetas() {
    if (!llave || !primeraInstancia) return
    const iniciales: Record<string, DraftEtiquetaCruce> = {}
    for (const p of llave.partidos) {
      if (p.instanciaLlave === primeraInstancia) {
        iniciales[p.id] = {
          e1: p.etiquetaOrigen1 ?? '',
          e2: p.etiquetaOrigen2 ?? '',
        }
      }
    }
    setDraftEtiquetas(iniciales)
    setEditandoEtiquetas(true)
    setMensajeOk(null)
  }

  async function handleGuardarEtiquetas() {
    if (!etapaId || !etapaCategoriaId || !llave || !primeraInstancia) return
    setGuardandoEtiquetas(true)
    setError(null)
    setMensajeOk(null)

    const payloadPartidos: AsignacionEtiquetaLlaveDto[] = llave.partidos
      .filter((p) => p.instanciaLlave === primeraInstancia)
      .map((p) => {
        const draft = draftEtiquetas[p.id]
        const e1 = (draft?.e1 ?? p.etiquetaOrigen1 ?? '').trim()
        const e2 = (draft?.e2 ?? p.etiquetaOrigen2 ?? '').trim()
        return {
          partidoId: p.id,
          etiquetaOrigen1: e1 || null,
          etiquetaOrigen2: e2 || null,
        }
      })

    try {
      const data = await editarEtiquetasLlave(etapaId, etapaCategoriaId, {
        partidos: payloadPartidos,
      })
      setLlave(data)
      setEditandoEtiquetas(false)
      setMensajeOk('Cruces de primera ronda actualizados.')
    } catch (err) {
      setError(err)
    } finally {
      setGuardandoEtiquetas(false)
    }
  }

  async function abrirModalPromover() {
    if (!etapaId || !etapaCategoriaId) return
    setModalPromoverAbierto(true)
    setError(null)
    setErrorPromocion(null)
    setCategoriaDestinoId(categoriasSuperiores[0]?.id ?? '')
    setCuposOrigenPromo('')
    setCuposDestinoPromo('')

    if (parejasDisponiblesPromocion.length > 0) {
      setParejaPromoverId(parejasDisponiblesPromocion[0].id)
      return
    }

    try {
      const lista = await listarParejas(etapaId, { etapaCategoriaId })
      setParejasCategoria(lista)
      setParejaPromoverId(lista[0]?.id ?? '')
    } catch (err) {
      setErrorPromocion(err)
    }
  }

  async function handleConfirmarPromocion(e: FormEvent) {
    e.preventDefault()
    if (!etapaId || !parejaPromoverId || !categoriaDestinoId) {
      setErrorPromocion(
        new Error('Seleccioná la pareja a promover y la categoría destino.'),
      )
      return
    }
    setPromoviendo(true)
    setErrorPromocion(null)
    setMensajeOk(null)
    try {
      const res = await promoverPareja(etapaId, {
        parejaId: parejaPromoverId,
        etapaCategoriaDestinoId: categoriaDestinoId,
        cuposPorZonaOrigen: cuposOrigenPromo.trim()
          ? Number(cuposOrigenPromo)
          : null,
        cuposPorZonaDestino: cuposDestinoPromo.trim()
          ? Number(cuposDestinoPromo)
          : null,
        subirSiguiente: true,
      })
      setLlave(res.llaveOrigen)
      setModalPromoverAbierto(false)
      const destNombre =
        categorias.find((c) => c.id === res.etapaCategoriaDestinoId)
          ?.categoriaNombre || res.llaveDestino.categoriaNombre
      setMensajeOk(
        `Pareja promovida a ${destNombre}. Se actualizaron ambas llaves sin modificar las zonas del sábado.`,
      )
    } catch (err) {
      setErrorPromocion(err)
    } finally {
      setPromoviendo(false)
    }
  }

  function abrirModalResultado(p: PartidoBracketData) {
    if (!llave) return
    const original = llave.partidos.find((item) => item.id === p.id)
    if (!original) return

    setPartidoAEditar({
      id: original.id,
      pareja1Id: original.pareja1Id,
      pareja1Nombre: p.pareja1Nombre || original.etiquetaOrigen1 || 'Pareja 1',
      pareja2Id: original.pareja2Id,
      pareja2Nombre: p.pareja2Nombre || original.etiquetaOrigen2 || 'Pareja 2',
      tipoFormato: llave.tipoFormato,
      estado: original.estado,
      parejaGanadoraId: original.parejaGanadoraId,
      observacion: original.observacion,
      concurrencyToken: original.concurrencyToken,
      sets: original.sets,
    })
  }

  async function handleGuardarResultado(dto: CargarResultadoPartidoDto) {
    if (!etapaId || !partidoAEditar) return
    try {
      const res = await cargarResultadoOrganizador(etapaId, partidoAEditar.id, dto)
      setPartidoAEditar(null)
      setMensajeOk('Resultado guardado y avance de llave actualizado.')
      if (res.llaveActualizada) {
        setLlave(res.llaveActualizada)
      } else {
        await cargarLlave()
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        err.detail &&
        /ronda|siguiente/i.test(err.detail)
      ) {
        const id = partidoAEditar.id
        setPartidoAEditar(null)
        setCascadeEditar({
          partidoId: id,
          dto,
          detalle: err.detail,
        })
        return
      }
      throw err
    }
  }

  async function confirmarCascadeEditar() {
    if (!etapaId || !cascadeEditar) return
    setProcesandoDeshacer(true)
    setError(null)
    try {
      const res = await cargarResultadoOrganizador(etapaId, cascadeEditar.partidoId, {
        ...cascadeEditar.dto,
        forzarResetLlave: true,
      })
      setCascadeEditar(null)
      setMensajeOk(
        res.partidosReseteados && res.partidosReseteados.length > 0
          ? `Resultado corregido y ${res.partidosReseteados.length} partido(s) siguiente(s) reseteado(s).`
          : 'Resultado corregido y cuadro actualizado.',
      )
      if (res.llaveActualizada) {
        setLlave(res.llaveActualizada)
      } else {
        await cargarLlave()
      }
    } catch (err) {
      setError(err)
      setCascadeEditar(null)
    } finally {
      setProcesandoDeshacer(false)
    }
  }

  function solicitarDeshacerResultado(p: PartidoBracketData) {
    if (!llave) return
    const original = llave.partidos.find((item) => item.id === p.id)
    if (!original) return
    setError(null)
    setMensajeOk(null)
    setPartidoADeshacer({
      id: original.id,
      concurrencyToken: original.concurrencyToken,
    })
  }

  async function confirmarDeshacer(forzarResetLlave: boolean) {
    if (!etapaId) return
    const objetivo = forzarResetLlave ? cascadeDeshacer : partidoADeshacer
    if (!objetivo) return
    const partidoId = 'partidoId' in objetivo ? objetivo.partidoId : objetivo.id

    setProcesandoDeshacer(true)
    setError(null)
    try {
      const res = await deshacerResultadoOrganizador(etapaId, partidoId, {
        concurrencyToken: objetivo.concurrencyToken,
        forzarResetLlave,
      })
      setPartidoADeshacer(null)
      setCascadeDeshacer(null)
      setMensajeOk(
        res.partidosReseteados && res.partidosReseteados.length > 0
          ? `Resultado deshecho y ${res.partidosReseteados.length} partido(s) siguiente(s) reseteado(s).`
          : 'Resultado deshecho y cuadro de llave actualizado.',
      )
      if (res.llaveActualizada) {
        setLlave(res.llaveActualizada)
      } else {
        await cargarLlave()
      }
    } catch (err) {
      if (!forzarResetLlave && err instanceof ApiError && err.status === 409) {
        setPartidoADeshacer(null)
        setCascadeDeshacer({
          partidoId,
          concurrencyToken: objetivo.concurrencyToken,
          detalle:
            err.detail ||
            'El partido siguiente en la llave ya tiene resultado cargado. Confirmá el reset en cascada para continuar.',
        })
      } else {
        setPartidoADeshacer(null)
        setCascadeDeshacer(null)
        setError(err)
      }
    } finally {
      setProcesandoDeshacer(false)
    }
  }

  if (categorias.length === 0) {
    return (
      <div className="rounded-2xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
        Esta etapa todavía no tiene categorías configuradas.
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

      {/* Barra de gestión simplificada */}
      <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="llaves-cat-select"
              className="mb-1 block text-xs font-semibold text-bosque"
            >
              Categoría
            </label>
            <select
              id="llaves-cat-select"
              value={etapaCategoriaId}
              onChange={(e) => setEtapaCategoriaId(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base font-semibold text-bosque outline-none focus:border-bosque"
            >
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.categoriaNombre} ({c.tipoFormato})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="llaves-cupos"
              className="mb-1 block text-xs font-semibold text-bosque"
            >
              Clasificados / zona
            </label>
            <input
              id="llaves-cupos"
              type="number"
              min={1}
              max={16}
              value={cuposPorZona}
              onChange={(e) => setCuposPorZona(e.target.value)}
              placeholder="Automático"
              className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums"
            />
          </div>

          <div className="flex flex-wrap gap-2 sm:col-span-4 sm:justify-end">
            <button
              type="button"
              onClick={() => void cargarLlave()}
              aria-label="Actualizar llave"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Actualizar</span>
            </button>

            <button
              type="button"
              disabled={generando || (hayPartidosLlave && tieneResultadosCargados)}
              onClick={handleClickGenerar}
              title={
                hayPartidosLlave && tieneResultadosCargados
                  ? 'No se puede regenerar una llave que ya tiene resultados cargados'
                  : undefined
              }
              className="inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl bg-bosque px-4 py-2 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {generando
                  ? 'Generando...'
                  : hayPartidosLlave
                    ? 'Regenerar llave'
                    : 'Generar llave'}
              </span>
            </button>
          </div>
        </div>

        {/* Acciones sobre llave armada / promoción */}
        {(hayPartidosLlave || puedePromover) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde pt-3">
            <div className="flex flex-wrap items-center gap-2">
              {hayPartidosLlave && (
                <>
                  <button
                    type="button"
                    disabled={resolviendo}
                    onClick={() => void handleResolverEtiquetas()}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${resolviendo ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Actualizar clasificados</span>
                  </button>

                  {!editandoEtiquetas ? (
                    <button
                      type="button"
                      disabled={tieneResultadosCargados || !primeraInstancia}
                      onClick={iniciarEdicionEtiquetas}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      <span>Editar cruces (1ª ronda)</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={guardandoEtiquetas}
                        onClick={() => void handleGuardarEtiquetas()}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-lima px-4 py-2 text-xs font-bold text-bosque hover:bg-lima-brillo cursor-pointer disabled:opacity-50"
                      >
                        <span>
                          {guardandoEtiquetas ? 'Guardando...' : 'Guardar cruces'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditandoEtiquetas(false)}
                        className="inline-flex min-h-11 items-center rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </>
                  )}

                  {onIrAHorariosDomingo && (
                    <button
                      type="button"
                      onClick={onIrAHorariosDomingo}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-bosque bg-crema px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                    >
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                      <span>Horarios del domingo</span>
                    </button>
                  )}
                </>
              )}
            </div>

            {puedePromover && (
              <button
                type="button"
                onClick={() => void abrirModalPromover()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-lima px-4 py-2 text-xs font-bold text-bosque hover:bg-lima-brillo cursor-pointer"
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                <span>Promover pareja a categoría superior</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Cuadro de llave en modo árbol de cruces */}
      {cargando ? (
        <p className="text-sm text-tinta-suave">Cargando llave de la categoría...</p>
      ) : !llave || !hayPartidosLlave ? (
        <div className="rounded-2xl border border-borde bg-papel p-6 text-center space-y-2">
          <Trophy className="mx-auto h-7 w-7 text-terracota" aria-hidden="true" />
          <p className="text-sm font-bold text-bosque">
            Esta categoría todavía no tiene llaves generadas.
          </p>
          <p className="text-xs text-tinta-suave">
            Cuando tengas las zonas armadas, tocá <strong>Generar llave</strong> para
            armar automáticamente el cuadro del domingo.
          </p>
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-bosque">{llave.categoriaNombre}</span>
              <span className="rounded-full border border-borde bg-papel px-2.5 py-0.5 font-semibold text-bosque tabular-nums">
                Cuadro de {llave.tamanoCuadro}
              </span>
              {llave.cantidadByes > 0 && (
                <span className="rounded-full border border-borde bg-papel px-2.5 py-0.5 font-semibold text-tinta-suave tabular-nums">
                  {llave.cantidadByes} BYE
                </span>
              )}
            </div>
            <span className="text-tinta-suave">
              {editandoEtiquetas
                ? 'Editando orígenes en la primera ronda'
                : 'Los ganadores avanzan automáticamente al siguiente cruce'}
            </span>
          </div>

          <CuadroLlavesBracket
            partidos={partidosEnriquecidos}
            onCargarResultado={abrirModalResultado}
            onDeshacerResultado={solicitarDeshacerResultado}
            editandoEtiquetas={editandoEtiquetas}
            primeraInstancia={primeraInstancia}
            draftEtiquetas={draftEtiquetas}
            onChangeEtiqueta={(id, lado, val) =>
              setDraftEtiquetas((prev) => ({
                ...prev,
                [id]:
                  lado === 1
                    ? { e1: val, e2: prev[id]?.e2 ?? '' }
                    : { e1: prev[id]?.e1 ?? '', e2: val },
              }))
            }
          />
        </section>
      )}

      {/* Confirmación para regenerar llave existente */}
      <ConfirmarModal
        abierto={confirmarRegenerarAbierto}
        titulo="Regenerar llave eliminatoria"
        descripcion="Esto reemplaza el cuadro actual y vuelve a armar los cruces del domingo según las zonas vigentes."
        textoConfirmar="Sí, regenerar llave"
        procesando={generando}
        onConfirmar={() => void ejecutarGenerarLlave(true)}
        onCancelar={() => setConfirmarRegenerarAbierto(false)}
      />

      {/* Confirmación inicial para deshacer resultado */}
      <ConfirmarModal
        abierto={Boolean(partidoADeshacer)}
        titulo="Deshacer resultado del cruce"
        descripcion="El partido volverá a estado Programado y se limpiará el ganador en la ronda siguiente."
        textoConfirmar="Deshacer resultado"
        variante="peligro"
        procesando={procesandoDeshacer}
        onConfirmar={() => void confirmarDeshacer(false)}
        onCancelar={() => setPartidoADeshacer(null)}
      />

      {/* Confirmación en cascada ante 409 cuando hay rondas siguientes jugadas */}
      <ConfirmarModal
        abierto={Boolean(cascadeDeshacer)}
        titulo="Confirmar reset en cascada"
        descripcion={
          cascadeDeshacer
            ? `${cascadeDeshacer.detalle} Si continuás, se resetearán a Programado las rondas siguientes afectadas.`
            : ''
        }
        textoConfirmar="Sí, deshacer y resetear rondas"
        variante="peligro"
        procesando={procesandoDeshacer}
        onConfirmar={() => void confirmarDeshacer(true)}
        onCancelar={() => setCascadeDeshacer(null)}
      />

      {/* Confirmación en cascada al editar un partido con ronda siguiente ya jugada */}
      <ConfirmarModal
        abierto={Boolean(cascadeEditar)}
        titulo="Confirmar recálculo en cascada"
        descripcion={
          cascadeEditar
            ? `${cascadeEditar.detalle} Si continuás, se resetearán las rondas siguientes afectadas.`
            : ''
        }
        textoConfirmar="Sí, guardar y resetear rondas"
        variante="peligro"
        procesando={procesandoDeshacer}
        onConfirmar={() => void confirmarCascadeEditar()}
        onCancelar={() => setCascadeEditar(null)}
      />

      {/* Modal Promover Pareja a Categoría Superior */}
      {modalPromoverAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-promover-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/70 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-borde bg-papel p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="modal-promover-titulo"
                  className="font-display text-xl font-bold text-bosque"
                >
                  Promover pareja a categoría superior
                </h3>
                <p className="mt-0.5 text-xs text-tinta-suave">
                  Desde {categoriaActual?.categoriaNombre}. Las zonas del sábado no se
                  modifican; se ajustan las llaves de origen y destino.
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar modal de promoción"
                onClick={() => setModalPromoverAbierto(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-borde bg-crema text-bosque hover:bg-arena cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {Boolean(errorPromocion) && (
              <AlertaErrorBanner
                error={errorPromocion}
                onCerrar={() => setErrorPromocion(null)}
              />
            )}

            {parejasDisponiblesPromocion.length === 0 ? (
              <p className="rounded-xl border border-borde bg-crema p-4 text-sm text-tinta-suave">
                No hay parejas inscriptas en esta categoría.
              </p>
            ) : (
              <form
                onSubmit={(e) => void handleConfirmarPromocion(e)}
                className="space-y-3"
              >
                <div>
                  <label
                    htmlFor="promo-pareja"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Pareja a promover
                  </label>
                  <select
                    id="promo-pareja"
                    value={parejaPromoverId}
                    onChange={(e) => setParejaPromoverId(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque"
                  >
                    {parejasDisponiblesPromocion.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.jugador1Nombre} / {p.jugador2Nombre} ({p.escuelita1Nombre}
                        {p.escuelita2Nombre !== p.escuelita1Nombre
                          ? ` - ${p.escuelita2Nombre}`
                          : ''}
                        )
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="promo-destino"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Categoría destino superior
                  </label>
                  <select
                    id="promo-destino"
                    value={categoriaDestinoId}
                    onChange={(e) => setCategoriaDestinoId(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque"
                  >
                    {categoriasSuperiores.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.categoriaNombre} ({c.tipoFormato})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="promo-cupos-origen"
                      className="mb-1 block text-xs font-semibold text-bosque"
                    >
                      Clasificados origen (opc.)
                    </label>
                    <input
                      id="promo-cupos-origen"
                      type="number"
                      min={1}
                      max={16}
                      value={cuposOrigenPromo}
                      onChange={(e) => setCuposOrigenPromo(e.target.value)}
                      placeholder="Automático"
                      className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="promo-cupos-destino"
                      className="mb-1 block text-xs font-semibold text-bosque"
                    >
                      Clasificados destino (opc.)
                    </label>
                    <input
                      id="promo-cupos-destino"
                      type="number"
                      min={1}
                      max={16}
                      value={cuposDestinoPromo}
                      onChange={(e) => setCuposDestinoPromo(e.target.value)}
                      placeholder="Automático"
                      className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalPromoverAbierto(false)}
                    className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={promoviendo}
                    className="min-h-11 rounded-xl bg-bosque px-4 py-2 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
                  >
                    {promoviendo ? 'Promoviendo...' : 'Confirmar promoción'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {partidoAEditar && (
        <CargarResultadoModal
          key={`${partidoAEditar.id}-${partidoAEditar.concurrencyToken}`}
          abierto
          partido={partidoAEditar}
          onGuardar={handleGuardarResultado}
          onCerrar={() => setPartidoAEditar(null)}
        />
      )}
    </div>
  )
}
