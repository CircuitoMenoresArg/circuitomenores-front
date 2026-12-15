import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Receipt, Search, SlidersHorizontal, UserCheck, Users } from 'lucide-react'
import { listarEscuelitas } from '../api/escuelitasApi'
import { obtenerEtapaDetalle } from '../api/etapasApi'
import { listarJugadores } from '../api/jugadoresApi'
import { eliminarPareja, inscribirPareja, listarParejas } from '../api/parejasApi'
import { useAuth } from '../auth/authContextBase'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { BuscadorJugadorInput } from '../components/BuscadorJugadorInput'
import { ConfirmarModal } from '../components/ConfirmarModal'
import { BadgeEstadoEtapa } from '../components/EstadoBadge'
import { LayoutAppShell, type MenuContextualSeccion } from '../components/LayoutAppShell'
import { ParejaCard } from '../components/ParejaCard'
import { ReemplazarJugadorModal } from '../components/ReemplazarJugadorModal'
import { ETIQUETA_ESTADO_ETAPA, type EstadoEtapa } from '../types/comunDto'
import type { EscuelitaDto } from '../types/escuelitaDto'
import type { EtapaDetalleDto } from '../types/etapaDto'
import type { JugadorDto } from '../types/jugadorDto'
import type { ParejaDto } from '../types/parejaDto'

type TipoParejaForm = 'Propia' | 'Mixta'

export function ProfeInscripcionPage() {
  const { etapaId = '' } = useParams()
  const { usuario } = useAuth()

  const [etapa, setEtapa] = useState<EtapaDetalleDto | null>(null)
  const [misEscuelitas, setMisEscuelitas] = useState<EscuelitaDto[]>([])
  const [otrasEscuelitas, setOtrasEscuelitas] = useState<EscuelitaDto[]>([])
  const [miEscuelitaId, setMiEscuelitaId] = useState('')
  const [misJugadores, setMisJugadores] = useState<JugadorDto[]>([])
  const [parejas, setParejas] = useState<ParejaDto[]>([])

  const [etapaCategoriaId, setEtapaCategoriaId] = useState('')
  const [filtroCategoriaId, setFiltroCategoriaId] = useState('')
  const [mostrarTodosAlumnos, setMostrarTodosAlumnos] = useState(false)
  const [tipoPareja, setTipoPareja] = useState<TipoParejaForm>('Propia')
  const [jugador1Id, setJugador1Id] = useState('')
  const [jugador2Id, setJugador2Id] = useState('')

  const [buscarAjeno, setBuscarAjeno] = useState('')
  const [escuelitaAjenaFiltro, setEscuelitaAjenaFiltro] = useState('')
  const [candidatosAjenos, setCandidatosAjenos] = useState<JugadorDto[]>([])
  const [companeroAjenoSeleccionado, setCompaneroAjenoSeleccionado] =
    useState<JugadorDto | null>(null)
  const [buscandoAjenos, setBuscandoAjenos] = useState(false)

  const [cargando, setCargando] = useState(true)
  const [inscribiendo, setInscribiendo] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [parejaABajar, setParejaABajar] = useState<ParejaDto | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [parejaAReemplazar, setParejaAReemplazar] = useState<ParejaDto | null>(null)

  useEffect(() => {
    if (!etapaId) return
    const controller = new AbortController()

    async function cargarInicial() {
      setCargando(true)
      setError(null)
      try {
        const [detalle, todasEscuelitas, listaParejas] = await Promise.all([
          obtenerEtapaDetalle(etapaId, controller.signal),
          listarEscuelitas(controller.signal),
          listarParejas(etapaId, {}, controller.signal),
        ])

        setEtapa(detalle)
        setParejas(listaParejas)
        if (detalle.categorias.length > 0) {
          setEtapaCategoriaId(detalle.categorias[0].id)
        }

        const propias = todasEscuelitas.filter((e) => e.profesorId === usuario?.id)
        const ajenas = todasEscuelitas.filter((e) => e.profesorId !== usuario?.id)
        setMisEscuelitas(propias)
        setOtrasEscuelitas(ajenas)
        if (propias.length > 0) {
          setMiEscuelitaId(propias[0].id)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      } finally {
        setCargando(false)
      }
    }

    void cargarInicial()
    return () => controller.abort()
  }, [etapaId, usuario?.id])

  useEffect(() => {
    if (!miEscuelitaId) {
      setMisJugadores([])
      return
    }

    const controller = new AbortController()
    async function cargarMisAlumnos() {
      try {
        const lista = await listarJugadores(
          { escuelitaId: miEscuelitaId },
          controller.signal,
        )
        setMisJugadores(lista)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      }
    }

    void cargarMisAlumnos()
    return () => controller.abort()
  }, [miEscuelitaId])

  const categoriaActiva = useMemo(
    () => etapa?.categorias.find((c) => c.id === etapaCategoriaId) ?? null,
    [etapa, etapaCategoriaId],
  )
  const categoriaCatalogoId = categoriaActiva?.categoriaId ?? ''

  useEffect(() => {
    if (tipoPareja !== 'Mixta') return
    const controller = new AbortController()

    async function buscarCompanerosAjenos() {
      setBuscandoAjenos(true)
      try {
        const lista = await listarJugadores(
          {
            escuelitaId: escuelitaAjenaFiltro || undefined,
            buscar: buscarAjeno || undefined,
            categoriaId:
              !mostrarTodosAlumnos && categoriaCatalogoId
                ? categoriaCatalogoId
                : undefined,
          },
          controller.signal,
        )
        const ajenos = lista.filter((j) => j.escuelitaId !== miEscuelitaId)
        setCandidatosAjenos(ajenos)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      } finally {
        setBuscandoAjenos(false)
      }
    }

    void buscarCompanerosAjenos()
    return () => controller.abort()
  }, [
    tipoPareja,
    buscarAjeno,
    escuelitaAjenaFiltro,
    miEscuelitaId,
    mostrarTodosAlumnos,
    categoriaCatalogoId,
  ])

  const parejasFiltradas = useMemo(() => {
    if (!filtroCategoriaId) return parejas
    return parejas.filter((p) => p.etapaCategoriaId === filtroCategoriaId)
  }, [parejas, filtroCategoriaId])

  const misJugadoresDisponibles = useMemo(() => {
    if (mostrarTodosAlumnos || !categoriaCatalogoId) return misJugadores
    return misJugadores.filter((j) => j.categoriaHabitualId === categoriaCatalogoId)
  }, [misJugadores, mostrarTodosAlumnos, categoriaCatalogoId])

  const candidatosPropiosJ2 = useMemo(
    () => misJugadoresDisponibles.filter((j) => j.id !== jugador1Id),
    [misJugadoresDisponibles, jugador1Id],
  )

  async function handleInscribir(e: FormEvent) {
    e.preventDefault()
    if (!etapaId) return
    setError(null)

    if (!etapaCategoriaId || !jugador1Id || !jugador2Id) {
      setError(new Error('Seleccioná categoría, jugador 1 y jugador 2.'))
      return
    }

    if (jugador1Id === jugador2Id) {
      setError(new Error('Una pareja debe estar formada por dos jugadores distintos.'))
      return
    }

    setInscribiendo(true)
    try {
      const creada = await inscribirPareja(etapaId, {
        etapaCategoriaId,
        jugador1Id,
        jugador2Id,
      })
      setParejas((prev) => [creada, ...prev])
      setJugador1Id('')
      setJugador2Id('')
      setCompaneroAjenoSeleccionado(null)
    } catch (err) {
      setError(err)
    } finally {
      setInscribiendo(false)
    }
  }

  async function confirmarBaja() {
    if (!parejaABajar || !etapaId) return
    setEliminando(true)
    setError(null)
    try {
      await eliminarPareja(etapaId, parejaABajar.id)
      setParejas((prev) => prev.filter((p) => p.id !== parejaABajar.id))
      setParejaABajar(null)
    } catch (err) {
      setError(err)
      setParejaABajar(null)
    } finally {
      setEliminando(false)
    }
  }

  const menuContextual = useMemo<MenuContextualSeccion | undefined>(() => {
    if (!etapa) return undefined
    const soyOrganizador = etapa.organizadorId === usuario?.id

    return {
      titulo: 'Etapa activa',
      subtitulo: etapa.nombre,
      items: [
        {
          id: 'inscripcion',
          etiqueta: 'Inscripción',
          icono: <Users className="h-4 w-4 shrink-0" aria-hidden="true" />,
          to: `/profe/etapas/${etapaId}/inscripcion`,
        },
        {
          id: 'cuenta',
          etiqueta: 'Mi cuenta',
          icono: <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />,
          to: `/profe/etapas/${etapaId}/cuenta`,
        },
        ...(soyOrganizador
          ? [
              {
                id: 'organizar',
                etiqueta: 'Organizar etapa',
                icono: (
                  <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                ),
                to: `/organizador/etapas/${etapaId}`,
              },
            ]
          : []),
      ],
    }
  }, [etapa, etapaId, usuario?.id])

  return (
    <LayoutAppShell
      titulo={etapa ? `Inscripción · ${etapa.nombre}` : 'Inscripción de Parejas'}
      subtitulo="Armá parejas propias o mixtas con alumnos de otras escuelitas."
      menuContextual={menuContextual}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/profe/etapas"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-papel px-3 py-1.5 text-xs font-semibold text-bosque hover:bg-arena"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a etapas</span>
          </Link>

          {etapa && <BadgeEstadoEtapa estado={etapa.estado} />}
        </div>

        {Boolean(error) && (
          <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
        )}

        {etapa && etapa.estado !== 'InscripcionAbierta' && (
          <div
            role="status"
            className="rounded-xl border border-alerta/40 bg-alerta-suave px-4 py-2.5 text-xs font-semibold text-alerta"
          >
            Esta etapa se encuentra en estado &ldquo;
            {ETIQUETA_ESTADO_ETAPA[etapa.estado as EstadoEtapa] || etapa.estado}&rdquo;.
            Las inscripciones o bajas solo se admiten cuando la etapa está abierta.
          </div>
        )}

        {cargando ? (
          <p className="text-sm text-tinta-suave">Cargando datos de la etapa...</p>
        ) : (
          <>
            <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-bosque">
                <Users className="h-5 w-5 text-terracota" aria-hidden="true" />
                Inscribir nueva pareja
              </h2>

              {misEscuelitas.length === 0 ? (
                <p className="mt-3 text-sm text-tinta-suave">
                  Necesitás tener una escuelita asignada para inscribir parejas.
                </p>
              ) : (
                <form onSubmit={(e) => void handleInscribir(e)} className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="inscripcion-categoria"
                        className="mb-1 block text-xs font-semibold text-bosque"
                      >
                        Categoría
                      </label>
                      <select
                        id="inscripcion-categoria"
                        value={etapaCategoriaId}
                        onChange={(e) => {
                          setEtapaCategoriaId(e.target.value)
                          setJugador1Id('')
                          setJugador2Id('')
                          setCompaneroAjenoSeleccionado(null)
                          setMostrarTodosAlumnos(false)
                        }}
                        className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                      >
                        {etapa?.categorias.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.categoriaNombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="mb-1 block text-xs font-semibold text-bosque">
                        Tipo de pareja
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-borde bg-arena p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setTipoPareja('Propia')
                            setJugador2Id('')
                            setCompaneroAjenoSeleccionado(null)
                          }}
                          className={`min-h-10 rounded-lg px-2 py-1 text-xs font-bold transition cursor-pointer ${
                            tipoPareja === 'Propia'
                              ? 'bg-bosque text-lima'
                              : 'text-tinta-suave hover:text-bosque'
                          }`}
                        >
                          Pareja propia
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTipoPareja('Mixta')
                            setJugador2Id('')
                            setCompaneroAjenoSeleccionado(null)
                          }}
                          className={`min-h-10 rounded-lg px-2 py-1 text-xs font-bold transition cursor-pointer ${
                            tipoPareja === 'Mixta'
                              ? 'bg-cancha text-papel'
                              : 'text-tinta-suave hover:text-bosque'
                          }`}
                        >
                          Mixta (otra escuelita)
                        </button>
                      </div>
                    </div>
                  </div>

                  {misEscuelitas.length > 1 && (
                    <div>
                      <label
                        htmlFor="inscripcion-mi-escuelita"
                        className="mb-1 block text-xs font-semibold text-bosque"
                      >
                        Tu escuelita
                      </label>
                      <select
                        id="inscripcion-mi-escuelita"
                        value={miEscuelitaId}
                        onChange={(e) => {
                          setMiEscuelitaId(e.target.value)
                          setJugador1Id('')
                          setJugador2Id('')
                          setCompaneroAjenoSeleccionado(null)
                        }}
                        className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                      >
                        {misEscuelitas.map((esc) => (
                          <option key={esc.id} value={esc.id}>
                            {esc.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs">
                    <span className="font-semibold text-bosque tabular-nums">
                      {!mostrarTodosAlumnos && categoriaActiva
                        ? `Alumnos de ${categoriaActiva.categoriaNombre} (${misJugadoresDisponibles.length})`
                        : `Mostrando todos los alumnos (${misJugadores.length})`}
                    </span>
                    <label className="inline-flex min-h-9 items-center gap-2 font-semibold text-bosque cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mostrarTodosAlumnos}
                        onChange={(e) => {
                          const verTodos = e.target.checked
                          setMostrarTodosAlumnos(verTodos)
                          if (!verTodos && categoriaCatalogoId) {
                            const j1Valido = misJugadores.some(
                              (j) =>
                                j.id === jugador1Id &&
                                j.categoriaHabitualId === categoriaCatalogoId,
                            )
                            if (!j1Valido) setJugador1Id('')
                            if (tipoPareja === 'Propia') {
                              const j2Valido = misJugadores.some(
                                (j) =>
                                  j.id === jugador2Id &&
                                  j.categoriaHabitualId === categoriaCatalogoId,
                              )
                              if (!j2Valido) setJugador2Id('')
                            } else if (
                              companeroAjenoSeleccionado &&
                              companeroAjenoSeleccionado.categoriaHabitualId !==
                                categoriaCatalogoId
                            ) {
                              setJugador2Id('')
                              setCompaneroAjenoSeleccionado(null)
                            }
                          }
                        }}
                        className="h-4 w-4 accent-bosque"
                      />
                      <span>Ver todos los alumnos</span>
                    </label>
                  </div>

                  <BuscadorJugadorInput
                    id="inscripcion-jugador1"
                    label="Jugador 1 (de tu escuelita)"
                    placeholder="Escribí nombre, apellido o DNI..."
                    jugadores={misJugadoresDisponibles}
                    valorId={jugador1Id}
                    onSeleccionar={(nuevoId) => {
                      setJugador1Id(nuevoId)
                      if (nuevoId && nuevoId === jugador2Id) {
                        setJugador2Id('')
                        setCompaneroAjenoSeleccionado(null)
                      }
                    }}
                    mensajeSinResultados={
                      !mostrarTodosAlumnos && categoriaActiva
                        ? `No hay alumnos de tu escuelita asignados a ${categoriaActiva.categoriaNombre}. Activá «Ver todos los alumnos» o asigná categorías en Mis Jugadores.`
                        : 'No se encontraron alumnos con esa búsqueda.'
                    }
                  />

                  {tipoPareja === 'Propia' ? (
                    <BuscadorJugadorInput
                      id="inscripcion-jugador2"
                      label="Jugador 2 (de tu escuelita)"
                      placeholder="Escribí nombre, apellido o DNI..."
                      jugadores={candidatosPropiosJ2}
                      valorId={jugador2Id}
                      onSeleccionar={(nuevoId) => setJugador2Id(nuevoId)}
                      mensajeSinResultados={
                        !mostrarTodosAlumnos && categoriaActiva
                          ? `No hay compañeros disponibles de ${categoriaActiva.categoriaNombre}. Activá «Ver todos los alumnos» si juega alguien de otra categoría.`
                          : 'No se encontraron compañeros con esa búsqueda.'
                      }
                    />
                  ) : (
                    <div className="space-y-3 rounded-xl border border-cancha/30 bg-cancha-suave/50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-cancha">
                          Jugador 2 · Buscar en otra escuelita
                        </span>
                        <span className="rounded-md bg-papel px-2 py-0.5 text-xs font-medium text-tinta-suave">
                          Datos sensibles protegidos
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-tinta-suave"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            aria-label="Buscar compañero de otra escuelita"
                            value={buscarAjeno}
                            onChange={(e) => setBuscarAjeno(e.target.value)}
                            placeholder="Buscar por nombre o apellido..."
                            className="min-h-11 w-full rounded-xl border border-borde bg-papel pr-3 pl-9 text-base text-bosque outline-none focus:border-cancha"
                          />
                        </div>

                        <select
                          aria-label="Filtrar por escuelita compañera"
                          value={escuelitaAjenaFiltro}
                          onChange={(e) => setEscuelitaAjenaFiltro(e.target.value)}
                          className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque outline-none focus:border-cancha"
                        >
                          <option value="">Todas las otras escuelitas</option>
                          {otrasEscuelitas.map((esc) => (
                            <option key={esc.id} value={esc.id}>
                              {esc.nombre} ({esc.localidad})
                            </option>
                          ))}
                        </select>
                      </div>

                      {buscandoAjenos ? (
                        <p className="text-xs text-tinta-suave">Buscando jugadores...</p>
                      ) : candidatosAjenos.length === 0 ? (
                        <p className="text-xs text-tinta-suave">
                          No se encontraron jugadores de otras escuelitas con ese criterio.
                        </p>
                      ) : (
                        <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                          {candidatosAjenos.map((j) => {
                            const seleccionado = jugador2Id === j.id
                            return (
                              <button
                                key={j.id}
                                type="button"
                                onClick={() => {
                                  setJugador2Id(j.id)
                                  setCompaneroAjenoSeleccionado(j)
                                }}
                                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                                  seleccionado
                                    ? 'border-cancha bg-cancha text-papel'
                                    : 'border-borde bg-papel text-bosque hover:bg-crema'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold">
                                    {j.nombre} {j.apellido}
                                  </p>
                                  <p
                                    className={`truncate text-xs ${
                                      seleccionado ? 'text-papel/90' : 'text-tinta-suave'
                                    }`}
                                  >
                                    {j.escuelitaNombre}
                                    {j.categoriaHabitualNombre
                                      ? ` · ${j.categoriaHabitualNombre}`
                                      : ''}
                                  </p>
                                </div>
                                <span
                                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    seleccionado
                                      ? 'bg-papel/20 text-papel'
                                      : 'bg-cancha-suave text-cancha'
                                  }`}
                                >
                                  {seleccionado && (
                                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                  <span>Otra escuelita · Datos privados</span>
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      )}

                      {companeroAjenoSeleccionado && (
                        <p className="text-xs font-semibold text-bosque">
                          Compañero seleccionado:{' '}
                          <span>
                            {companeroAjenoSeleccionado.nombre}{' '}
                            {companeroAjenoSeleccionado.apellido} (
                            {companeroAjenoSeleccionado.escuelitaNombre})
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={inscribiendo}
                      className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-papel transition hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
                    >
                      {inscribiendo ? 'Inscribiendo...' : 'Inscribir pareja'}
                    </button>
                  </div>
                </form>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-lg font-bold text-bosque">
                  Parejas inscriptas ({parejasFiltradas.length})
                </h2>

                <select
                  aria-label="Filtrar parejas por categoría"
                  value={filtroCategoriaId}
                  onChange={(e) => setFiltroCategoriaId(e.target.value)}
                  className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-base text-bosque outline-none focus:border-bosque sm:w-64"
                >
                  <option value="">Todas las categorías</option>
                  {etapa?.categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.categoriaNombre}
                    </option>
                  ))}
                </select>
              </div>

              {parejasFiltradas.length === 0 ? (
                <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
                  Todavía no hay parejas registradas para este filtro.
                </div>
              ) : (
                <div className="space-y-3">
                  {parejasFiltradas.map((pareja) => (
                    <ParejaCard
                      key={pareja.id}
                      pareja={pareja}
                      puedeEliminar
                      eliminando={eliminando}
                      onEliminar={setParejaABajar}
                      puedeReemplazar={Boolean(
                        etapa &&
                          etapa.estado !== 'Finalizada' &&
                          (usuario?.rol === 'SuperAdmin' ||
                            etapa.organizadorId === usuario?.id),
                      )}
                      onReemplazar={setParejaAReemplazar}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <ConfirmarModal
        abierto={Boolean(parejaABajar)}
        titulo="Dar de baja pareja"
        descripcion={
          parejaABajar
            ? `¿Confirmás eliminar la inscripción de ${parejaABajar.jugador1Nombre} y ${parejaABajar.jugador2Nombre} en ${parejaABajar.categoriaNombre}?`
            : ''
        }
        textoConfirmar="Dar de baja"
        variante="peligro"
        procesando={eliminando}
        onConfirmar={() => void confirmarBaja()}
        onCancelar={() => setParejaABajar(null)}
      />

      <ReemplazarJugadorModal
        abierto={Boolean(parejaAReemplazar)}
        etapaId={etapaId}
        parejaInicial={parejaAReemplazar}
        onReemplazado={(actualizada) => {
          setParejas((prev) =>
            prev.map((p) => (p.id === actualizada.id ? actualizada : p)),
          )
          setParejaAReemplazar(null)
        }}
        onCerrar={() => setParejaAReemplazar(null)}
      />
    </LayoutAppShell>
  )
}
