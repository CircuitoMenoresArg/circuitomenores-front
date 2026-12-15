import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Check,
  Copy,
  ExternalLink,
  Lock,
  LogIn,
  MapPin,
  RefreshCw,
  Search,
  Share2,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react'
import {
  buscarEnEtapaPublica,
  listarEtapasPublicas,
  obtenerEtapaPublica,
  obtenerHorariosPublicos,
  obtenerLlavePublica,
  obtenerZonasPublicas,
} from '../api/publicApi'
import { useAuth } from '../auth/authContextBase'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { CuadroLlavesBracket } from '../components/CuadroLlavesBracket'
import { BadgeEstadoEtapa } from '../components/EstadoBadge'
import { LogoMarca } from '../components/LogoMarca'
import { SkeletonZonasGrid } from '../components/SkeletonBloques'
import { useToast } from '../components/toastContextBase'
import {
  suscribirCategoriaTiempoReal,
  type EstadoConexionRealtime,
} from '../realtime/torneoHubClient'
import {
  ETIQUETA_ESTADO_PARTIDO,
  TipoJornadaNum,
  type EstadoPartido,
} from '../types/comunDto'
import type {
  PublicBusquedaResultadoDto,
  PublicCategoriaEtapaDto,
  PublicEtapaDetalleDto,
  PublicEtapaResumenDto,
  PublicLlaveDto,
  PublicPartidoDto,
  PublicZonaDto,
} from '../types/publicDto'
import {
  construirUrlGoogleMaps,
  construirUrlWhatsApp,
  etiquetaInstancia,
  formatearFecha,
  formatearFechaHora,
  formatearSets,
} from '../utils/formatoMoneda'

type TabPublica = 'zonas' | 'llaves' | 'cronograma'
type FiltroDiaCronograma = 'Todos' | 'SabadoZonas' | 'DomingoLlaves'

function FilaPartidoCompacta({
  partido,
  mostrarCategoria = false,
}: {
  partido: PublicPartidoDto
  mostrarCategoria?: boolean
}) {
  const marcador = formatearSets(partido.sets)
  const gano1 =
    Boolean(partido.parejaGanadoraId) &&
    partido.parejaGanadoraId === partido.pareja1Id
  const gano2 =
    Boolean(partido.parejaGanadoraId) &&
    partido.parejaGanadoraId === partido.pareja2Id

  const contexto = partido.zonaNombre
    ? partido.zonaNombre
    : partido.instanciaLlave
      ? `${etiquetaInstancia(partido.instanciaLlave)}${
          partido.ordenEnLlave ? ` #${partido.ordenEnLlave}` : ''
        }`
      : null

  const ubicacion = [
    partido.fechaHoraProgramada
      ? formatearFechaHora(partido.fechaHoraProgramada)
      : partido.fechaJornada
        ? formatearFecha(partido.fechaJornada)
        : null,
    partido.sedeNombre,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="px-4 py-3 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tinta-suave">
        <div className="flex flex-wrap items-center gap-1.5">
          {mostrarCategoria && (
            <span className="font-bold text-bosque">{partido.categoriaNombre}</span>
          )}
          {mostrarCategoria && contexto && <span aria-hidden="true">·</span>}
          {contexto && <span className="font-semibold text-bosque">{contexto}</span>}
          {ubicacion && (
            <>
              {(mostrarCategoria || contexto) && <span aria-hidden="true">·</span>}
              <span className="tabular-nums">{ubicacion}</span>
            </>
          )}
        </div>

        {partido.estado !== 'Programado' && !marcador && (
          <span className="rounded-md bg-alerta-suave px-1.5 py-0.5 text-xs font-bold text-alerta">
            {partido.esBye
              ? 'BYE'
              : ETIQUETA_ESTADO_PARTIDO[partido.estado as EstadoPartido] ||
                partido.estado}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-0.5 text-sm leading-snug">
          <p
            className={`flex items-start gap-1.5 ${
              gano1 ? 'font-bold text-bosque' : 'font-medium text-bosque'
            }`}
          >
            {gano1 && (
              <Check
                className="mt-1 h-3.5 w-3.5 shrink-0 text-saldado"
                aria-hidden="true"
              />
            )}
            <span>
              {partido.pareja1Nombre || partido.etiquetaOrigen1 || 'A definir'}
            </span>
          </p>
          <p
            className={`flex items-start gap-1.5 ${
              gano2 ? 'font-bold text-bosque' : 'font-medium text-tinta-suave'
            }`}
          >
            {gano2 && (
              <Check
                className="mt-1 h-3.5 w-3.5 shrink-0 text-saldado"
                aria-hidden="true"
              />
            )}
            <span>
              {partido.pareja2Nombre ||
                (partido.esBye
                  ? partido.etiquetaOrigen2 || 'BYE'
                  : partido.etiquetaOrigen2 || 'A definir')}
            </span>
          </p>
        </div>

        <div className="shrink-0 text-right">
          {marcador ? (
            <div className="space-y-0.5">
              <span className="inline-block rounded-lg bg-arena px-2.5 py-1 text-xs font-bold text-bosque tabular-nums">
                {marcador}
              </span>
              {(partido.estado === 'Walkover' || partido.estado === 'Retiro') && (
                <p className="text-xs font-semibold text-alerta">
                  {ETIQUETA_ESTADO_PARTIDO[partido.estado as EstadoPartido]}
                </p>
              )}
            </div>
          ) : (
            <span className="text-xs text-tinta-suave">
              {partido.esBye ? 'BYE' : 'Pendiente'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function ZonaPublicaCard({ zona }: { zona: PublicZonaDto }) {
  // PublicRepository no incluye Pareja1/Pareja2 en zona.partidos: resolvemos desde tabla
  const nombresPorPareja = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const fila of zona.tabla) {
      if (fila.parejaId && fila.parejaNombre) {
        mapa.set(fila.parejaId, fila.parejaNombre)
      }
    }
    return mapa
  }, [zona.tabla])

  const partidosResueltos = useMemo(
    () =>
      zona.partidos.map((p) => ({
        ...p,
        pareja1Nombre:
          p.pareja1Nombre ||
          (p.pareja1Id ? nombresPorPareja.get(p.pareja1Id) ?? null : null),
        pareja2Nombre:
          p.pareja2Nombre ||
          (p.pareja2Id ? nombresPorPareja.get(p.pareja2Id) ?? null : null),
      })),
    [zona.partidos, nombresPorPareja],
  )

  return (
    <article className="overflow-hidden rounded-xl border border-borde bg-papel">
      <div className="flex items-center justify-between gap-2 bg-bosque px-4 py-2.5 text-papel">
        <h2 className="font-display text-base font-bold">{zona.nombre}</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
            zona.cerrada
              ? 'bg-lima text-bosque'
              : 'bg-bosque-suave text-lima'
          }`}
        >
          {zona.cerrada ? 'Cerrada' : 'En juego'}
        </span>
      </div>

      {/* Tabla de posiciones */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-borde bg-arena/70 text-tinta-suave">
            <tr>
              <th className="py-2 pl-4 pr-2 font-bold">#</th>
              <th className="px-2 py-2 font-bold">Pareja</th>
              <th className="px-2 py-2 text-center font-bold">PJ</th>
              <th className="px-2 py-2 text-center font-bold">PG</th>
              <th className="px-2 py-2 text-center font-bold">Sets</th>
              <th className="py-2 pl-2 pr-4 text-right font-bold">Dif</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde tabular-nums">
            {zona.tabla.map((fila) => {
              const clasificada = fila.posicion <= 2 && zona.zonaCompleta
              const enPuestoClasificacion =
                fila.posicion <= 2 && fila.pj > 0 && !zona.zonaCompleta
              return (
                <tr
                  key={fila.parejaId}
                  className={clasificada ? 'bg-lima-suave/35' : 'bg-papel'}
                >
                  <td
                    className={`py-2.5 pl-3 pr-2 font-bold border-l-4 ${
                      clasificada
                        ? 'border-l-saldado text-bosque'
                        : enPuestoClasificacion
                          ? 'border-l-saldado/45 text-bosque'
                          : 'border-l-transparent text-tinta-suave'
                    }`}
                  >
                    {fila.posicion}
                  </td>
                  <td className="px-2 py-2.5 font-bold leading-snug text-bosque">
                    {fila.parejaNombre}
                  </td>
                  <td className="px-2 py-2.5 text-center text-bosque">{fila.pj}</td>
                  <td className="px-2 py-2.5 text-center font-bold text-saldado">
                    {fila.pg}
                  </td>
                  <td className="px-2 py-2.5 text-center text-bosque">
                    {fila.sf}-{fila.sc}
                  </td>
                  <td
                    className={`py-2.5 pl-2 pr-4 text-right font-bold ${
                      fila.difGames > 0
                        ? 'text-saldado'
                        : fila.difGames < 0
                          ? 'text-peligro'
                          : 'text-tinta-suave'
                    }`}
                  >
                    {fila.difGames > 0 ? `+${fila.difGames}` : fila.difGames}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {zona.tabla.length > 2 && (
        <div className="flex items-center gap-2 border-t border-borde bg-crema/50 px-4 py-1.5 text-xs text-tinta-suave">
          <span className="h-2.5 w-1 rounded-full bg-saldado" aria-hidden="true" />
          <span>1° y 2° clasifican a llaves</span>
        </div>
      )}

      {/* Partidos de la zona en filas limpias */}
      {partidosResueltos.length > 0 && (
        <div className="border-t border-borde">
          <div className="bg-crema/70 px-4 py-1.5 text-xs font-bold tracking-wide text-tinta-suave uppercase">
            Partidos ({partidosResueltos.length})
          </div>
          <div className="divide-y divide-borde">
            {partidosResueltos.map((p) => (
              <FilaPartidoCompacta key={p.id} partido={p} />
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

export function InicioPublicoPage() {
  const { etapaId: etapaIdParam } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { usuario } = useAuth()
  const { mostrarToast } = useToast()

  const catParamInicialRef = useRef<string | null>(searchParams.get('cat'))

  const [etapas, setEtapas] = useState<PublicEtapaResumenDto[]>([])
  const [etapaDetalle, setEtapaDetalle] = useState<PublicEtapaDetalleDto | null>(null)
  const [categoriaId, setCategoriaId] = useState('')
  const [tab, setTab] = useState<TabPublica>(() => {
    const t = searchParams.get('tab')
    return t === 'zonas' || t === 'llaves' || t === 'cronograma' ? t : 'zonas'
  })

  // Datos deportivos
  const [zonas, setZonas] = useState<PublicZonaDto[]>([])
  const [llave, setLlave] = useState<PublicLlaveDto | null>(null)
  const [horarios, setHorarios] = useState<PublicPartidoDto[]>([])

  // Filtros de cronograma
  const [filtroDia, setFiltroDia] = useState<FiltroDiaCronograma>('Todos')
  const [filtroSedeId, setFiltroSedeId] = useState('')
  const [soloCategoriaCronograma, setSoloCategoriaCronograma] = useState(true)

  // Buscador rápido
  const [busquedaTexto, setBusquedaTexto] = useState('')
  const [resultadoBusqueda, setResultadoBusqueda] =
    useState<PublicBusquedaResultadoDto | null>(null)
  const [buscando, setBuscando] = useState(false)

  // Carga / Error / SignalR
  const [cargandoEtapas, setCargandoEtapas] = useState(true)
  const [cargandoContenido, setCargandoContenido] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [estadoRealtime, setEstadoRealtime] =
    useState<EstadoConexionRealtime>('desconectado')
  const [ultimaActualizacion, setUltimaActualizacion] = useState<string | null>(null)

  const etapaActivaId = useMemo(() => {
    if (etapas.length === 0) return ''
    if (etapaIdParam && etapas.some((e) => e.id === etapaIdParam)) {
      return etapaIdParam
    }
    return etapas[0].id
  }, [etapas, etapaIdParam])

  useEffect(() => {
    const controller = new AbortController()
    async function cargarEtapas() {
      setCargandoEtapas(true)
      setError(null)
      try {
        const lista = await listarEtapasPublicas(controller.signal)
        setEtapas(lista)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      } finally {
        setCargandoEtapas(false)
      }
    }
    void cargarEtapas()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!etapaActivaId) {
      setEtapaDetalle(null)
      setCategoriaId('')
      return
    }
    const controller = new AbortController()
    async function cargarDetalle() {
      setError(null)
      try {
        const detalle = await obtenerEtapaPublica(etapaActivaId, controller.signal)
        setEtapaDetalle(detalle)
        setCategoriaId((prev) => {
          const catParam = catParamInicialRef.current
          if (catParam && detalle.categorias.some((c) => c.id === catParam)) {
            catParamInicialRef.current = null
            return catParam
          }
          return detalle.categorias.some((c) => c.id === prev)
            ? prev
            : (detalle.categorias[0]?.id ?? '')
        })
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      }
    }
    void cargarDetalle()
    return () => controller.abort()
  }, [etapaActivaId])

  const cargarDatosDeportivos = useCallback(
    async (silencioso = false) => {
      if (!etapaActivaId || !categoriaId) return
      if (!silencioso) setCargandoContenido(true)
      try {
        const tipoJornadaNum =
          filtroDia === 'SabadoZonas'
            ? TipoJornadaNum.SabadoZonas
            : filtroDia === 'DomingoLlaves'
              ? TipoJornadaNum.DomingoLlaves
              : undefined

        const [listaZonas, detalleLlave, listaHorarios] = await Promise.all([
          obtenerZonasPublicas(etapaActivaId, categoriaId),
          obtenerLlavePublica(etapaActivaId, categoriaId),
          obtenerHorariosPublicos(etapaActivaId, {
            sedeId: filtroSedeId || undefined,
            etapaCategoriaId: soloCategoriaCronograma ? categoriaId : undefined,
            tipoJornada: tipoJornadaNum,
          }),
        ])
        setZonas(listaZonas)
        setLlave(detalleLlave)
        setHorarios(listaHorarios)
        setUltimaActualizacion(
          new Date().toLocaleTimeString('es-AR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        )
      } catch (err) {
        if (!silencioso) setError(err)
      } finally {
        if (!silencioso) setCargandoContenido(false)
      }
    },
    [
      etapaActivaId,
      categoriaId,
      filtroDia,
      filtroSedeId,
      soloCategoriaCronograma,
    ],
  )

  useEffect(() => {
    void cargarDatosDeportivos(false)
  }, [cargarDatosDeportivos])

  const ejecutarBusqueda = useCallback(
    async (texto: string, signal?: AbortSignal) => {
      const q = texto.trim()
      if (!etapaActivaId || q.length < 2) {
        setResultadoBusqueda(null)
        setBuscando(false)
        return
      }
      setBuscando(true)
      try {
        const res = await buscarEnEtapaPublica(etapaActivaId, { q }, signal)
        setResultadoBusqueda(res)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      } finally {
        setBuscando(false)
      }
    },
    [etapaActivaId],
  )

  useEffect(() => {
    const q = busquedaTexto.trim()
    if (q.length < 2) {
      setResultadoBusqueda(null)
      setBuscando(false)
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void ejecutarBusqueda(q, controller.signal)
    }, 220)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [busquedaTexto, ejecutarBusqueda])

  const debounceSignalrRef = useRef<number | null>(null)
  useEffect(() => {
    if (!etapaActivaId || !categoriaId) {
      setEstadoRealtime('desconectado')
      return
    }

    const desuscribir = suscribirCategoriaTiempoReal(categoriaId, {
      onEstadoCambio: setEstadoRealtime,
      onActualizacion: () => {
        if (debounceSignalrRef.current) {
          window.clearTimeout(debounceSignalrRef.current)
        }
        debounceSignalrRef.current = window.setTimeout(() => {
          void cargarDatosDeportivos(true)
          if (busquedaTexto.trim().length >= 2) {
            void ejecutarBusqueda(busquedaTexto)
          }
        }, 120)
      },
    })

    return () => {
      if (debounceSignalrRef.current) {
        window.clearTimeout(debounceSignalrRef.current)
      }
      desuscribir()
    }
  }, [
    etapaActivaId,
    categoriaId,
    cargarDatosDeportivos,
    ejecutarBusqueda,
    busquedaTexto,
  ])

  const categoriasAgrupadas = useMemo(() => {
    const todas = etapaDetalle?.categorias ?? []
    const escuelita: PublicCategoriaEtapaDto[] = []
    const competencia: PublicCategoriaEtapaDto[] = []
    for (const c of todas) {
      if (c.tipoFormato === 'Escuelita4Games') escuelita.push(c)
      else competencia.push(c)
    }
    return { todas, escuelita, competencia }
  }, [etapaDetalle?.categorias])

  const rutaPanel =
    usuario?.rol === 'SuperAdmin' ? '/admin/etapas' : '/profe/etapas'

  const categoriaSeleccionadaNombre = useMemo(
    () => etapaDetalle?.categorias.find((c) => c.id === categoriaId)?.nombre ?? '',
    [etapaDetalle?.categorias, categoriaId],
  )

  const urlParaCompartir = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:5173'
    if (!etapaActivaId) return origin
    const qs = new URLSearchParams()
    if (categoriaId) qs.set('cat', categoriaId)
    qs.set('tab', tab)
    return `${origin}/etapas/${etapaActivaId}?${qs.toString()}`
  }, [etapaActivaId, categoriaId, tab])

  function sincronizarUrl(nextCat: string, nextTab: TabPublica) {
    const next = new URLSearchParams(searchParams)
    if (nextCat) next.set('cat', nextCat)
    else next.delete('cat')
    next.set('tab', nextTab)
    setSearchParams(next, { replace: true })
  }

  function cambiarTab(nuevoTab: TabPublica) {
    setTab(nuevoTab)
    sincronizarUrl(categoriaId, nuevoTab)
  }

  function cambiarCategoria(nuevaCatId: string) {
    setCategoriaId(nuevaCatId)
    sincronizarUrl(nuevaCatId, tab)
  }

  async function handleCopiarLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urlParaCompartir)
      }
      mostrarToast('Enlace copiado para compartir')
    } catch {
      mostrarToast('No se pudo copiar automáticamente el enlace', 'alerta')
    }
  }

  return (
    <div className="min-h-screen bg-crema text-bosque pb-12">
      {/* Header limpio sobre papel */}
      <header className="sticky top-0 z-30 border-b border-borde bg-papel px-4 py-2.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <LogoMarca size="sm" />
            <div className="min-w-0">
              <p className="font-display text-base font-bold leading-tight text-bosque truncate">
                Circuito de Menores
              </p>
              <p className="text-xs font-semibold text-tinta-suave">Zona Sur</p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2.5">
            {categoriaId && (
              <span
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${
                  estadoRealtime === 'conectado'
                    ? 'border-saldado/30 bg-saldado-suave text-saldado'
                    : 'border-borde bg-crema text-tinta-suave'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    estadoRealtime === 'conectado'
                      ? 'bg-saldado'
                      : 'bg-tinta-suave'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {estadoRealtime === 'conectado'
                    ? 'En vivo'
                    : estadoRealtime === 'conectando'
                      ? 'Conectando...'
                      : estadoRealtime === 'reconectando'
                        ? 'Reconectando...'
                        : 'Manual'}
                </span>
              </span>
            )}

            {usuario ? (
              <Link
                to={rutaPanel}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-bosque px-3.5 py-2 text-xs font-bold text-lima hover:bg-bosque-suave"
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Mi panel</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Ingresar</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-6">
        {Boolean(error) && (
          <AlertaErrorBanner
            error={error}
            onCerrar={() => setError(null)}
            onReintentar={() => void cargarDatosDeportivos(false)}
          />
        )}

        {cargandoEtapas ? (
          <SkeletonZonasGrid />
        ) : etapas.length === 0 ? (
          <div className="rounded-xl border border-borde bg-papel p-8 text-center space-y-2">
            <Trophy className="mx-auto h-8 w-8 text-terracota" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-bosque">
              Todavía no hay etapas publicadas
            </h1>
            <p className="text-sm text-tinta-suave">
              Cuando la organización publique la próxima fecha del circuito vas a poder
              seguir las zonas, horarios y llaves en vivo desde acá.
            </p>
          </div>
        ) : (
          <>
            {/* Masthead editorial */}
            <section className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold tracking-wider text-tinta-suave uppercase tabular-nums">
                      {etapaDetalle
                        ? `Etapa ${etapaDetalle.numeroEtapa} · ${etapaDetalle.anio}`
                        : 'Torneo'}
                    </span>
                    {etapaDetalle && <BadgeEstadoEtapa estado={etapaDetalle.estado} />}
                    {ultimaActualizacion && (
                      <span className="text-tinta-suave tabular-nums">
                        · Actualizado {ultimaActualizacion}
                      </span>
                    )}
                  </div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-bosque sm:text-3xl">
                    {etapaDetalle?.nombre ||
                      etapas.find((e) => e.id === etapaActivaId)?.nombre}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {etapas.length > 1 && (
                    <select
                      aria-label="Seleccionar etapa"
                      value={etapaActivaId}
                      onChange={(e) => {
                        setBusquedaTexto('')
                        setResultadoBusqueda(null)
                        catParamInicialRef.current = null
                        navigate(`/etapas/${e.target.value}`)
                      }}
                      className="min-h-11 rounded-xl border border-borde bg-papel px-3.5 text-base font-semibold text-bosque outline-none focus:border-bosque"
                    >
                      {etapas.map((et) => (
                        <option key={et.id} value={et.id}>
                          {et.nombre} ({et.anio})
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopiarLink()}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-papel px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copiar link</span>
                  </button>

                  {etapaActivaId && (
                    <a
                      href={construirUrlWhatsApp(
                        `Seguí en vivo ${etapaDetalle?.nombre || 'el torneo'}${
                          categoriaSeleccionadaNombre
                            ? ` (${categoriaSeleccionadaNombre})`
                            : ''
                        }: ${urlParaCompartir}`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-lima px-3.5 py-2 text-xs font-bold text-bosque hover:bg-lima-brillo"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => void cargarDatosDeportivos(false)}
                    aria-label="Actualizar datos del torneo"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-papel px-3.5 py-2 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${cargandoContenido ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Actualizar</span>
                  </button>
                </div>
              </div>

              {/* Buscador directo */}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-tinta-suave"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Buscar por jugador, apellido o escuelita"
                  value={busquedaTexto}
                  onChange={(e) => setBusquedaTexto(e.target.value)}
                  placeholder="Buscar por jugador, apellido o escuelita..."
                  className="min-h-11 w-full rounded-xl border border-borde bg-papel pr-10 pl-10 text-base text-bosque outline-none focus:border-bosque"
                />
                {busquedaTexto && (
                  <button
                    type="button"
                    aria-label="Limpiar búsqueda"
                    onClick={() => {
                      setBusquedaTexto('')
                      setResultadoBusqueda(null)
                    }}
                    className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {busquedaTexto.trim().length === 1 && (
                <p className="text-xs text-tinta-suave">
                  Escribí al menos 2 letras para buscar.
                </p>
              )}

              {buscando && (
                <p className="text-xs font-semibold text-tinta-suave">
                  Buscando parejas y partidos...
                </p>
              )}

              {/* Resultados de búsqueda */}
              {resultadoBusqueda && !buscando && (
                <div className="rounded-xl border border-borde bg-papel p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <p className="font-bold text-bosque tabular-nums">
                      {resultadoBusqueda.totalParejas} pareja(s) encontrada(s)
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setBusquedaTexto('')
                        setResultadoBusqueda(null)
                      }}
                      className="font-bold text-cancha hover:underline cursor-pointer"
                    >
                      Cerrar búsqueda
                    </button>
                  </div>

                  {resultadoBusqueda.parejas.length === 0 ? (
                    <p className="py-3 text-center text-sm text-tinta-suave">
                      No encontramos parejas ni escuelitas con &ldquo;
                      {resultadoBusqueda.query}&rdquo;.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {resultadoBusqueda.parejas.map((p) => (
                        <article
                          key={p.parejaId}
                          className="overflow-hidden rounded-xl border border-borde bg-crema"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 bg-papel px-4 py-3 border-b border-borde">
                            <div>
                              <h2 className="text-sm font-bold leading-snug text-bosque">
                                {p.parejaNombre}
                              </h2>
                              <p className="text-xs text-tinta-suave">
                                {p.escuelita1Nombre}
                                {p.escuelita2Nombre !== p.escuelita1Nombre
                                  ? ` / ${p.escuelita2Nombre}`
                                  : ''}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <span className="rounded-md bg-bosque px-2 py-0.5 font-bold text-lima">
                                {p.categoriaNombre}
                              </span>
                              {p.zonaNombre && (
                                <span className="rounded-md border border-borde bg-crema px-2 py-0.5 font-semibold text-bosque">
                                  {p.zonaNombre}
                                  {p.posicionEnZona ? ` · #${p.posicionEnZona}` : ''}
                                </span>
                              )}
                              {p.categoriaLlaveNombre && (
                                <span className="rounded-md bg-cancha-suave px-2 py-0.5 font-bold text-cancha">
                                  Promovida en llave a {p.categoriaLlaveNombre}
                                </span>
                              )}
                            </div>
                          </div>

                          {p.partidos.length === 0 ? (
                            <p className="px-4 py-3 text-xs text-tinta-suave">
                              Todavía no tiene partidos programados.
                            </p>
                          ) : (
                            <div className="divide-y divide-borde bg-papel">
                              {p.partidos.map((mp) => (
                                <FilaPartidoCompacta key={mp.id} partido={mp} />
                              ))}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Barra unificada: pestañas con subrayado editorial + selector limpio de categoría */}
            <div className="flex flex-col-reverse gap-3 border-b border-borde pb-1 sm:flex-row sm:items-end sm:justify-between">
              <div
                role="tablist"
                aria-label="Secciones del torneo"
                className="flex gap-6 overflow-x-auto"
              >
                {(
                  [
                    ['zonas', 'Zonas'],
                    ['llaves', 'Llaves'],
                    ['cronograma', 'Cronograma'],
                  ] as const
                ).map(([idTab, label]) => {
                  const activa = tab === idTab
                  return (
                    <button
                      key={idTab}
                      type="button"
                      role="tab"
                      aria-selected={activa}
                      onClick={() => cambiarTab(idTab)}
                      className={`min-h-11 shrink-0 border-b-2 px-1 pb-2.5 text-sm font-bold transition cursor-pointer ${
                        activa
                          ? 'border-bosque text-bosque'
                          : 'border-transparent text-tinta-suave hover:text-bosque'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>

              {categoriasAgrupadas.todas.length > 0 && (
                <div className="flex items-center gap-2 pb-1.5">
                  <label
                    htmlFor="publico-categoria-select"
                    className="text-xs font-bold text-tinta-suave whitespace-nowrap"
                  >
                    Categoría
                  </label>
                  <select
                    id="publico-categoria-select"
                    aria-label="Categoría"
                    value={categoriaId}
                    onChange={(e) => cambiarCategoria(e.target.value)}
                    className="min-h-11 w-full sm:w-56 rounded-xl border border-borde bg-papel px-3.5 text-base font-bold text-bosque outline-none focus:border-bosque"
                  >
                    {categoriasAgrupadas.escuelita.length > 0 &&
                    categoriasAgrupadas.competencia.length > 0 ? (
                      <>
                        <optgroup label="Escuelita">
                          {categoriasAgrupadas.escuelita.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nombre}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Competencia">
                          {categoriasAgrupadas.competencia.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nombre}
                            </option>
                          ))}
                        </optgroup>
                      </>
                    ) : (
                      categoriasAgrupadas.todas.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}
            </div>

            {/* TAB ZONAS */}
            {tab === 'zonas' && (
              <section>
                {cargandoContenido && zonas.length === 0 ? (
                  <SkeletonZonasGrid />
                ) : zonas.length === 0 ? (
                  <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
                    Todavía no hay zonas publicadas para esta categoría.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    {zonas.map((z) => (
                      <ZonaPublicaCard key={z.id} zona={z} />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* TAB LLAVES */}
            {tab === 'llaves' && (
              <section className="space-y-3">
                {cargandoContenido && !llave ? (
                  <SkeletonZonasGrid />
                ) : !llave || llave.partidos.length === 0 ? (
                  <div className="rounded-xl border border-borde bg-papel p-8 text-center space-y-2">
                    <Lock
                      className="mx-auto h-7 w-7 text-tinta-suave"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-bold text-bosque">
                      Las llaves del domingo todavía no fueron publicadas para esta
                      categoría.
                    </p>
                    <p className="text-xs text-tinta-suave">
                      Cuando el organizador genere el cuadro el sábado por la tarde,
                      aparecerá acá automáticamente en tiempo real.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-bosque">
                        {llave.categoriaNombre} · Cuadro de {llave.tamanoCuadro}
                      </span>
                      {llave.cantidadByes > 0 && (
                        <span className="rounded-full border border-borde bg-papel px-2.5 py-0.5 font-semibold text-tinta-suave tabular-nums">
                          {llave.cantidadByes} BYE
                        </span>
                      )}
                    </div>
                    <CuadroLlavesBracket partidos={llave.partidos} />
                  </>
                )}
              </section>
            )}

            {/* TAB CRONOGRAMA */}
            {tab === 'cronograma' && (
              <section className="space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-borde bg-papel p-1">
                    {(
                      [
                        ['Todos', 'Todos'],
                        ['SabadoZonas', 'Sábado'],
                        ['DomingoLlaves', 'Domingo'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setFiltroDia(val)}
                        className={`min-h-10 rounded-lg px-3 text-xs font-bold cursor-pointer ${
                          filtroDia === val
                            ? 'bg-bosque text-lima'
                            : 'text-tinta-suave hover:text-bosque'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {etapaDetalle && etapaDetalle.sedes.length > 0 && (
                      <select
                        aria-label="Filtrar cronograma por sede"
                        value={filtroSedeId}
                        onChange={(e) => setFiltroSedeId(e.target.value)}
                        className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-sm font-semibold text-bosque"
                      >
                        <option value="">Todas las sedes</option>
                        {etapaDetalle.sedes.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nombreComplejo}
                          </option>
                        ))}
                      </select>
                    )}

                    <label className="flex min-h-11 items-center gap-2 rounded-xl border border-borde bg-papel px-3 py-2 text-xs font-semibold text-bosque cursor-pointer">
                      <input
                        type="checkbox"
                        checked={soloCategoriaCronograma}
                        onChange={(e) => setSoloCategoriaCronograma(e.target.checked)}
                        className="h-4 w-4 accent-bosque"
                      />
                      <span>Solo categoría actual</span>
                    </label>
                  </div>
                </div>

                {horarios.length === 0 ? (
                  <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
                    No hay partidos programados para los filtros seleccionados.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-borde bg-papel divide-y divide-borde">
                    {horarios.map((p) => (
                      <div key={p.id}>
                        <FilaPartidoCompacta
                          partido={p}
                          mostrarCategoria={!soloCategoriaCronograma}
                        />
                        {(p.sedeNombre || p.sedeDireccion) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2.5 -mt-1 text-xs text-tinta-suave">
                            <p className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>{p.sedeDireccion || p.sedeNombre}</span>
                            </p>
                            <a
                              href={construirUrlGoogleMaps(p.sedeNombre, p.sedeDireccion)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-cancha hover:underline"
                            >
                              <span>Cómo llegar</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
