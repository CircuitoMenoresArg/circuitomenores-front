import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarClock, Clock, Pencil, RefreshCw, Sparkles, X } from 'lucide-react'
import {
  asignarHorarioManual,
  generarGrillado,
  listarHorarios,
} from '../api/horariosApi'
import {
  ETIQUETA_ESTADO_PARTIDO,
  ETIQUETA_TIPO_JORNADA,
  TipoJornadaNum,
  type EstadoPartido,
  type TipoJornada,
} from '../types/comunDto'
import type { EtapaCategoriaDto } from '../types/etapaDto'
import type { GrilladoGeneradoDto, PartidoHorarioDto } from '../types/horarioDto'
import type { SedeDto } from '../types/sedeDto'
import {
  etiquetaInstancia,
  formatearFecha,
  formatearFechaHora,
} from '../utils/formatoMoneda'
import { AlertaErrorBanner } from './AlertaErrorBanner'

interface OrganizadorHorariosTabProps {
  etapaId: string
  categorias: EtapaCategoriaDto[]
  sedes: SedeDto[]
  tipoJornadaInicial?: TipoJornada
}

function isoADateTimeLocal(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function OrganizadorHorariosTab({
  etapaId,
  categorias,
  sedes,
  tipoJornadaInicial = 'SabadoZonas',
}: OrganizadorHorariosTabProps) {
  const jornadasDisponibles = useMemo(
    () =>
      sedes.flatMap((s) =>
        s.jornadas.map((j) => ({
          ...j,
          sedeId: s.id,
          sedeNombre: s.nombreComplejo,
        })),
      ),
    [sedes],
  )

  const [tipoGrillado, setTipoGrillado] = useState<TipoJornada>(tipoJornadaInicial)
  const [jornadasSeleccionadas, setJornadasSeleccionadas] = useState<string[]>(() =>
    jornadasDisponibles
      .filter((j) => j.tipoJornada === tipoJornadaInicial)
      .map((j) => j.id),
  )
  const [categoriasSeleccionadas, setCategoriasSeleccionadas] = useState<string[]>([])
  const [descansoTurnos, setDescansoTurnos] = useState('1')
  const [permitirSeguidos, setPermitirSeguidos] = useState(false)
  const [reprogramarExistentes, setReprogramarExistentes] = useState(false)
  const [generando, setGenerando] = useState(false)
  const [resultadoGrillado, setResultadoGrillado] =
    useState<GrilladoGeneradoDto | null>(null)

  const [filtroSedeId, setFiltroSedeId] = useState('')
  const [filtroJornadaId, setFiltroJornadaId] = useState('')
  const [filtroCategoriaId, setFiltroCategoriaId] = useState('')
  const [horarios, setHorarios] = useState<PartidoHorarioDto[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  // Edición manual de horario
  const [partidoEditando, setPartidoEditando] = useState<PartidoHorarioDto | null>(null)
  const [jornadaManualId, setJornadaManualId] = useState('')
  const [canchaManual, setCanchaManual] = useState('1')
  const [fechaHoraLocal, setFechaHoraLocal] = useState('')
  const [guardandoManual, setGuardandoManual] = useState(false)

  const cargarHorarios = useCallback(async () => {
    if (!etapaId) return
    setCargando(true)
    setError(null)
    try {
      const lista = await listarHorarios(etapaId, {
        sedeId: filtroSedeId || undefined,
        jornadaId: filtroJornadaId || undefined,
        etapaCategoriaId: filtroCategoriaId || undefined,
      })
      setHorarios(lista)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }, [etapaId, filtroSedeId, filtroJornadaId, filtroCategoriaId])

  useEffect(() => {
    void cargarHorarios()
  }, [cargarHorarios])

  function toggleItem(lista: string[], id: string): string[] {
    return lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]
  }

  function cambiarTipoGrillado(nuevoTipo: TipoJornada) {
    setTipoGrillado(nuevoTipo)
    setJornadasSeleccionadas(
      jornadasDisponibles
        .filter((j) => j.tipoJornada === nuevoTipo)
        .map((j) => j.id),
    )
    setResultadoGrillado(null)
  }

  const jornadasPorTipo = useMemo(
    () => jornadasDisponibles.filter((j) => j.tipoJornada === tipoGrillado),
    [jornadasDisponibles, tipoGrillado],
  )

  async function handleGenerarGrillado(e: FormEvent) {
    e.preventDefault()
    if (!etapaId) return
    setError(null)

    if (jornadasSeleccionadas.length === 0) {
      setError(new Error('Seleccioná al menos una jornada para generar el grillado.'))
      return
    }

    setGenerando(true)
    try {
      const res = await generarGrillado(etapaId, {
        jornadaIds: jornadasSeleccionadas,
        etapaCategoriaIds:
          categoriasSeleccionadas.length > 0 ? categoriasSeleccionadas : null,
        descansoTurnos: Number(descansoTurnos),
        permitirSeguidos,
        reprogramarExistentes,
        tipoJornada: TipoJornadaNum[tipoGrillado],
      })
      setResultadoGrillado(res)
      await cargarHorarios()
    } catch (err) {
      setError(err)
    } finally {
      setGenerando(false)
    }
  }

  function abrirEdicionManual(p: PartidoHorarioDto) {
    setPartidoEditando(p)
    setJornadaManualId(p.etapaSedeJornadaId || jornadasDisponibles[0]?.id || '')
    setCanchaManual(String(p.numeroCancha ?? 1))
    setFechaHoraLocal(isoADateTimeLocal(p.fechaHoraProgramada))
    setError(null)
  }

  async function handleGuardarManual(e: FormEvent) {
    e.preventDefault()
    if (!etapaId || !partidoEditando) return
    setError(null)

    if (!jornadaManualId || !fechaHoraLocal) {
      setError(new Error('Seleccioná jornada, cancha y fecha/hora.'))
      return
    }

    setGuardandoManual(true)
    try {
      const actualizado = await asignarHorarioManual(
        etapaId,
        partidoEditando.partidoId,
        {
          etapaSedeJornadaId: jornadaManualId,
          numeroCancha: Number(canchaManual),
          fechaHoraProgramada: new Date(fechaHoraLocal).toISOString(),
          concurrencyToken: partidoEditando.concurrencyToken,
        },
      )
      setHorarios((prev) =>
        prev.map((h) => (h.partidoId === actualizado.partidoId ? actualizado : h)),
      )
      setPartidoEditando(null)
    } catch (err) {
      setError(err)
    } finally {
      setGuardandoManual(false)
    }
  }

  return (
    <div className="space-y-5">
      {Boolean(error) && (
        <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
      )}

      {/* Generador automático de grillado */}
      <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-bosque">
            <Sparkles className="h-5 w-5 text-terracota" aria-hidden="true" />
            Generador automático de grillado horario
          </h2>
          <p className="mt-1 text-xs text-tinta-suave">
            Asigna sede, cancha y hora a los partidos de zonas (sábado) o llaves
            (domingo) para que aparezcan en el celular del Planillero. Referencia: 40 min
            para D1–D5 y 60 min para Competencia.
          </p>
        </div>

        {jornadasDisponibles.length === 0 ? (
          <p className="text-sm text-tinta-suave">
            Primero cargá al menos una sede y jornada en la pestaña{' '}
            <strong>Sedes y PIN</strong>.
          </p>
        ) : (
          <form onSubmit={(e) => void handleGenerarGrillado(e)} className="space-y-4">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-bosque">
                Partidos y día a programar
              </span>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-borde bg-arena p-1">
                {(['SabadoZonas', 'DomingoLlaves'] as TipoJornada[]).map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => cambiarTipoGrillado(tipo)}
                    className={`min-h-11 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      tipoGrillado === tipo
                        ? 'bg-bosque text-lima'
                        : 'text-bosque hover:bg-crema'
                    }`}
                  >
                    {ETIQUETA_TIPO_JORNADA[tipo]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-bosque">
                Jornadas habilitadas para asignar turnos
              </span>
              {jornadasPorTipo.length === 0 ? (
                <p className="rounded-xl border border-alerta/40 bg-alerta-suave px-3.5 py-2.5 text-xs font-semibold text-alerta">
                  Todavía no creaste jornadas de tipo &ldquo;
                  {ETIQUETA_TIPO_JORNADA[tipoGrillado]}&rdquo; en{' '}
                  <strong>Sedes y PIN</strong>.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {jornadasPorTipo.map((j) => {
                    const marcada = jornadasSeleccionadas.includes(j.id)
                    return (
                      <label
                        key={j.id}
                        className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                          marcada
                            ? 'border-bosque bg-lima-suave text-bosque'
                            : 'border-borde bg-crema text-tinta-suave'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={marcada}
                          onChange={() =>
                            setJornadasSeleccionadas((prev) => toggleItem(prev, j.id))
                          }
                          className="h-4 w-4 accent-bosque"
                        />
                        <span>
                          {j.sedeNombre} ·{' '}
                          {ETIQUETA_TIPO_JORNADA[j.tipoJornada as TipoJornada] ||
                            j.tipoJornada}{' '}
                          ({formatearFecha(j.fecha)})
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>

            {categorias.length > 0 && (
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-bosque">
                  Categorías (opcional — sin marcar toma todas)
                </span>
                <div className="flex flex-wrap gap-2">
                  {categorias.map((c) => {
                    const marcada = categoriasSeleccionadas.includes(c.id)
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setCategoriasSeleccionadas((prev) => toggleItem(prev, c.id))
                        }
                        className={`min-h-9 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                          marcada
                            ? 'border-bosque bg-bosque text-lima'
                            : 'border-borde bg-crema text-bosque hover:bg-arena'
                        }`}
                      >
                        {c.categoriaNombre}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="grillado-descanso"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Turnos mínimos de descanso
                </label>
                <input
                  id="grillado-descanso"
                  type="number"
                  min={0}
                  max={10}
                  value={descansoTurnos}
                  onChange={(e) => setDescansoTurnos(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums"
                />
              </div>

              <label className="flex min-h-11 items-center gap-2 rounded-xl border border-borde bg-crema px-3 py-2 text-xs font-semibold text-bosque cursor-pointer">
                <input
                  type="checkbox"
                  checked={permitirSeguidos}
                  onChange={(e) => setPermitirSeguidos(e.target.checked)}
                  className="h-4 w-4 accent-bosque"
                />
                <span>Permitir partidos seguidos si falta lugar</span>
              </label>

              <label className="flex min-h-11 items-center gap-2 rounded-xl border border-borde bg-crema px-3 py-2 text-xs font-semibold text-bosque cursor-pointer">
                <input
                  type="checkbox"
                  checked={reprogramarExistentes}
                  onChange={(e) => setReprogramarExistentes(e.target.checked)}
                  className="h-4 w-4 accent-bosque"
                />
                <span>Reprogramar horarios existentes</span>
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generando}
                className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-lima hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
              >
                {generando ? 'Generando grillado...' : 'Generar grillado horario'}
              </button>
            </div>
          </form>
        )}

        {resultadoGrillado && (
          <div className="rounded-xl border border-saldado/30 bg-saldado-suave p-3.5 text-xs text-bosque space-y-1">
            <p className="font-bold text-saldado tabular-nums">
              Grillado generado: {resultadoGrillado.totalAsignados} partidos asignados ·{' '}
              {resultadoGrillado.totalSinDescanso} sin descanso completo.
            </p>
            {resultadoGrillado.sinAsignar.length > 0 && (
              <p className="font-semibold text-alerta tabular-nums">
                Atención: quedaron {resultadoGrillado.sinAsignar.length} partidos sin
                turno disponible (agregá canchas/jornada o habilitá partidos seguidos).
              </p>
            )}
          </div>
        )}
      </section>

      {/* Listado y filtros */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-bold text-bosque">
              Cronograma de partidos ({horarios.length})
            </h3>
            {horarios.some((h) => !h.fechaHoraProgramada) && (
              <span className="rounded-full bg-alerta-suave px-2.5 py-0.5 text-xs font-bold text-alerta tabular-nums">
                {horarios.filter((h) => !h.fechaHoraProgramada).length} sin horario
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void cargarHorarios()}
            disabled={cargando}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-papel px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-arena cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${cargando ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            aria-label="Filtrar por sede"
            value={filtroSedeId}
            onChange={(e) => setFiltroSedeId(e.target.value)}
            className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-sm text-bosque"
          >
            <option value="">Todas las sedes</option>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombreComplejo}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por jornada"
            value={filtroJornadaId}
            onChange={(e) => setFiltroJornadaId(e.target.value)}
            className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-sm text-bosque"
          >
            <option value="">Todas las jornadas</option>
            {jornadasDisponibles.map((j) => (
              <option key={j.id} value={j.id}>
                {j.sedeNombre} · {formatearFecha(j.fecha)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por categoría"
            value={filtroCategoriaId}
            onChange={(e) => setFiltroCategoriaId(e.target.value)}
            className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-sm text-bosque"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.categoriaNombre}
              </option>
            ))}
          </select>
        </div>

        {cargando ? (
          <p className="text-sm text-tinta-suave">Cargando horarios...</p>
        ) : horarios.length === 0 ? (
          <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
            No hay partidos para los filtros seleccionados.
          </div>
        ) : (
          <div className="space-y-2.5">
            {horarios.map((h) => (
              <article
                key={h.partidoId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-borde bg-papel p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-bosque px-2.5 py-0.5 font-bold text-lima">
                      {h.categoriaNombre}
                    </span>
                    {h.zonaNombre ? (
                      <span className="rounded-full bg-arena px-2.5 py-0.5 font-semibold text-bosque">
                        {h.zonaNombre}
                      </span>
                    ) : h.instanciaLlave ? (
                      <span className="rounded-full bg-cancha-suave px-2.5 py-0.5 font-semibold text-cancha">
                        {etiquetaInstancia(h.instanciaLlave)}
                        {h.ordenEnLlave ? ` #${h.ordenEnLlave}` : ''}
                      </span>
                    ) : null}
                    <span className="rounded-full bg-crema px-2.5 py-0.5 font-semibold text-tinta-suave">
                      {ETIQUETA_ESTADO_PARTIDO[h.estado as EstadoPartido] || h.estado}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-bosque">
                    {h.pareja1Nombre || 'A definir'} vs {h.pareja2Nombre || 'A definir'}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-tinta-suave tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {h.sedeNombre
                        ? `${h.sedeNombre} · Cancha ${h.numeroCancha ?? '-'} · ${formatearFechaHora(h.fechaHoraProgramada)}`
                        : 'Sin horario asignado'}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => abrirEdicionManual(h)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Editar horario</span>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Modal edición manual */}
      {partidoEditando && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editar-horario-titulo"
        >
          <div className="w-full max-w-md rounded-2xl border border-borde bg-papel p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3
                  id="editar-horario-titulo"
                  className="flex items-center gap-2 font-display text-lg font-bold text-bosque"
                >
                  <CalendarClock className="h-5 w-5 text-terracota" aria-hidden="true" />
                  Editar cancha y horario
                </h3>
                <p className="mt-0.5 text-xs text-tinta-suave">
                  {partidoEditando.pareja1Nombre} vs {partidoEditando.pareja2Nombre}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPartidoEditando(null)}
                aria-label="Cerrar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleGuardarManual(e)} className="space-y-3">
              <div>
                <label
                  htmlFor="manual-jornada"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Sede y jornada
                </label>
                <select
                  id="manual-jornada"
                  required
                  value={jornadaManualId}
                  onChange={(e) => setJornadaManualId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque"
                >
                  {jornadasDisponibles.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.sedeNombre} · {formatearFecha(j.fecha)} (
                      {ETIQUETA_TIPO_JORNADA[j.tipoJornada as TipoJornada] ||
                        j.tipoJornada}
                      )
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="manual-cancha"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Número de cancha
                </label>
                <input
                  id="manual-cancha"
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={canchaManual}
                  onChange={(e) => setCanchaManual(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="manual-fecha-hora"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Fecha y hora
                </label>
                <input
                  id="manual-fecha-hora"
                  type="datetime-local"
                  required
                  value={fechaHoraLocal}
                  onChange={(e) => setFechaHoraLocal(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque tabular-nums"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPartidoEditando(null)}
                  className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-semibold text-bosque hover:bg-arena cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoManual}
                  className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-lima hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
                >
                  {guardandoManual ? 'Guardando...' : 'Guardar horario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
