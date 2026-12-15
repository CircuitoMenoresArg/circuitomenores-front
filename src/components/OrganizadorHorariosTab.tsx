import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarClock, Clock, MapPin, Pencil, RefreshCw, X } from 'lucide-react'
import { ApiError } from '../api/clienteHttp'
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
import type { PartidoHorarioDto } from '../types/horarioDto'
import type { SedeDto } from '../types/sedeDto'
import {
  buscarCanchaLibre,
  calcularAsignacionBloque,
  construirFechaHoraArgentinaIso,
  extraerHoraLocalHHmm,
  minutosDesdeMedianoche,
  type JornadaDisponible,
} from '../utils/asignacionHorarios'
import { etiquetaInstancia, formatearFecha, formatearHora } from '../utils/formatoMoneda'
import { AlertaErrorBanner } from './AlertaErrorBanner'
import { useToast } from './toastContextBase'

interface OrganizadorHorariosTabProps {
  etapaId: string
  categorias: EtapaCategoriaDto[]
  sedes: SedeDto[]
  tipoJornadaInicial?: TipoJornada
  onIrASedes?: () => void
}

function esPartidoDelDia(partido: PartidoHorarioDto, dia: TipoJornada): boolean {
  if (dia === 'DomingoLlaves') {
    return partido.zonaId === null && Boolean(partido.instanciaLlave)
  }
  return partido.zonaId !== null || !partido.instanciaLlave
}

function extraerFechaDiaArgentina(iso: string | null): string {
  if (!iso) return ''
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return ''
  const d = new Date(ms - 180 * 60_000)
  const yyyy = d.getUTCFullYear()
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(d.getUTCDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function OrganizadorHorariosTab({
  etapaId,
  categorias,
  sedes,
  tipoJornadaInicial = 'SabadoZonas',
  onIrASedes,
}: OrganizadorHorariosTabProps) {
  const { mostrarToast } = useToast()
  const jornadasDisponibles = useMemo<JornadaDisponible[]>(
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

  const [diaActivo, setDiaActivo] = useState<TipoJornada>(tipoJornadaInicial)

  // Selector de bloque (Opción B)
  const [categoriaBloqueId, setCategoriaBloqueId] = useState('')
  const [zonaBloque, setZonaBloque] = useState('')
  const [jornadaBloqueId, setJornadaBloqueId] = useState('')
  const [horaDesdeEditada, setHoraDesdeEditada] = useState<string | null>(null)
  const [asignandoBloque, setAsignandoBloque] = useState(false)

  // Cronograma unificado
  const [filtroCategoriaId, setFiltroCategoriaId] = useState('')
  const [filtroSedeId, setFiltroSedeId] = useState('')
  const [soloSinHorario, setSoloSinHorario] = useState(false)

  const [horarios, setHorarios] = useState<PartidoHorarioDto[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [mensajeOk, setMensajeOk] = useState<string | null>(null)
  const [avisoParcial, setAvisoParcial] = useState<string | null>(null)

  // Modal edición individual (solo Sede y Hora)
  const [partidoEditando, setPartidoEditando] = useState<PartidoHorarioDto | null>(null)
  const [jornadaManualId, setJornadaManualId] = useState('')
  const [horaManual, setHoraManual] = useState('')
  const [guardandoManual, setGuardandoManual] = useState(false)

  const cargarHorarios = useCallback(async () => {
    if (!etapaId) return
    setCargando(true)
    setError(null)
    try {
      const lista = await listarHorarios(etapaId)
      setHorarios(lista)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }, [etapaId])

  useEffect(() => {
    void cargarHorarios()
  }, [cargarHorarios])

  const jornadasDelDia = useMemo(
    () => jornadasDisponibles.filter((j) => j.tipoJornada === diaActivo),
    [jornadasDisponibles, diaActivo],
  )

  const jornadaBloqueSeleccionada = useMemo(() => {
    return (
      jornadasDelDia.find((j) => j.id === jornadaBloqueId) ??
      jornadasDelDia.find((j) => !j.cerrada) ??
      jornadasDelDia[0] ??
      null
    )
  }, [jornadasDelDia, jornadaBloqueId])

  const horaDesdeEfectiva =
    horaDesdeEditada ??
    (jornadaBloqueSeleccionada ? formatearHora(jornadaBloqueSeleccionada.horaInicio) : '09:00')

  const partidosDelDia = useMemo(
    () => horarios.filter((h) => esPartidoDelDia(h, diaActivo)),
    [horarios, diaActivo],
  )

  const sinHorarioDelDiaCount = useMemo(
    () => partidosDelDia.filter((h) => !h.fechaHoraProgramada).length,
    [partidosDelDia],
  )

  const zonasDisponiblesEnBloque = useMemo(() => {
    if (diaActivo !== 'SabadoZonas' || !categoriaBloqueId) return []
    const set = new Set<string>()
    for (const p of partidosDelDia) {
      if (p.etapaCategoriaId === categoriaBloqueId && p.zonaNombre) {
        set.add(p.zonaNombre)
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))
  }, [diaActivo, categoriaBloqueId, partidosDelDia])

  const { partidosObjetivoBloque, esReprogramacionBloque } = useMemo(() => {
    const elegibles = partidosDelDia.filter((p) => {
      if (p.estado !== 'Programado') return false
      if (categoriaBloqueId && p.etapaCategoriaId !== categoriaBloqueId) return false
      if (
        diaActivo === 'SabadoZonas' &&
        zonasDisponiblesEnBloque.length > 1 &&
        zonaBloque &&
        p.zonaNombre !== zonaBloque
      ) {
        return false
      }
      return true
    })

    const pendientes = elegibles.filter((p) => !p.fechaHoraProgramada)
    if (pendientes.length > 0) {
      return { partidosObjetivoBloque: pendientes, esReprogramacionBloque: false }
    }
    return {
      partidosObjetivoBloque: elegibles,
      esReprogramacionBloque: elegibles.length > 0,
    }
  }, [
    partidosDelDia,
    categoriaBloqueId,
    diaActivo,
    zonasDisponiblesEnBloque.length,
    zonaBloque,
  ])

  function cambiarDia(nuevoDia: TipoJornada) {
    setDiaActivo(nuevoDia)
    setZonaBloque('')
    setJornadaBloqueId('')
    setHoraDesdeEditada(null)
    setError(null)
    setMensajeOk(null)
    setAvisoParcial(null)
  }

  async function enviarAsignacionConCupo(
    partido: PartidoHorarioDto,
    jornada: JornadaDisponible,
    canchaInicial: number,
    fechaHoraProgramada: string,
  ): Promise<void> {
    const candidatos = [
      canchaInicial,
      ...Array.from({ length: jornada.cantidadCanchas }, (_, i) => i + 1).filter(
        (c) => c !== canchaInicial,
      ),
    ]

    let ultimoError: unknown = null
    for (const cancha of candidatos) {
      try {
        await asignarHorarioManual(etapaId, partido.partidoId, {
          etapaSedeJornadaId: jornada.id,
          numeroCancha: cancha,
          fechaHoraProgramada,
          concurrencyToken: partido.concurrencyToken,
        })
        return
      } catch (err) {
        ultimoError = err
        const esConflictoCancha =
          err instanceof ApiError &&
          err.status === 409 &&
          /cancha/i.test(`${err.detail ?? ''} ${err.message}`)
        if (!esConflictoCancha) {
          throw err
        }
      }
    }
    throw ultimoError
  }

  async function handleAsignarBloque(e: FormEvent) {
    e.preventDefault()
    if (!etapaId || !jornadaBloqueSeleccionada) return
    setError(null)
    setMensajeOk(null)
    setAvisoParcial(null)

    if (jornadaBloqueSeleccionada.cerrada) {
      setError(new Error('La jornada seleccionada ya fue cerrada.'))
      return
    }

    const horaInicioJornada = formatearHora(jornadaBloqueSeleccionada.horaInicio)
    if (
      minutosDesdeMedianoche(horaDesdeEfectiva) <
      minutosDesdeMedianoche(horaInicioJornada)
    ) {
      setError(
        new Error(
          `La hora debe ser igual o posterior al inicio de la jornada (${horaInicioJornada}).`,
        ),
      )
      return
    }

    setAsignandoBloque(true)
    try {
      const usaAtajoCompleto =
        categoriaBloqueId === '' &&
        horaDesdeEfectiva === horaInicioJornada &&
        !esReprogramacionBloque

      if (usaAtajoCompleto) {
        const res = await generarGrillado(etapaId, {
          jornadaIds: [jornadaBloqueSeleccionada.id],
          etapaCategoriaIds: null,
          descansoTurnos: 1,
          permitirSeguidos: true,
          reprogramarExistentes: false,
          tipoJornada: TipoJornadaNum[diaActivo],
        })
        await cargarHorarios()
        const msgOk = `Horarios asignados: ${res.totalAsignados} partidos en ${jornadaBloqueSeleccionada.sedeNombre}.`
        setMensajeOk(msgOk)
        mostrarToast(msgOk)
        if (res.sinAsignar.length > 0) {
          setAvisoParcial(
            `Quedaron ${res.sinAsignar.length} partidos sin lugar en esta jornada. Probá otra sede o agregá turnos.`,
          )
        }
        return
      }

      if (partidosObjetivoBloque.length === 0) {
        setError(new Error('No hay partidos pendientes para asignar con esa selección.'))
        return
      }

      const { asignaciones, sinLugar } = calcularAsignacionBloque({
        partidosObjetivo: partidosObjetivoBloque,
        partidosExistentes: horarios,
        jornada: jornadaBloqueSeleccionada,
        horaDesdeHHmm: horaDesdeEfectiva,
      })

      if (asignaciones.length === 0) {
        setError(
          new Error(
            'No hay franjas disponibles desde ese horario. Probá empezar más temprano o en otra sede.',
          ),
        )
        return
      }

      // Al reprogramar hacia más tarde, actualizar primero los últimos turnos para evitar auto-colisiones
      let ordenadas = asignaciones
      if (esReprogramacionBloque) {
        const existentesConHora = asignaciones
          .map((a) =>
            a.partido.fechaHoraProgramada
              ? Date.parse(a.partido.fechaHoraProgramada)
              : NaN,
          )
          .filter((ms) => !Number.isNaN(ms))
        if (existentesConHora.length > 0) {
          const promActual =
            existentesConHora.reduce((acc, v) => acc + v, 0) / existentesConHora.length
          const promNuevo =
            asignaciones.reduce(
              (acc, a) => acc + Date.parse(a.fechaHoraProgramada),
              0,
            ) / asignaciones.length
          if (promNuevo > promActual) {
            ordenadas = asignaciones.slice().reverse()
          }
        }
      }

      for (const item of ordenadas) {
        await enviarAsignacionConCupo(
          item.partido,
          jornadaBloqueSeleccionada,
          item.numeroCancha,
          item.fechaHoraProgramada,
        )
      }

      await cargarHorarios()
      const msgOk = `Horarios asignados: ${asignaciones.length} partidos en ${jornadaBloqueSeleccionada.sedeNombre} desde las ${horaDesdeEfectiva}.`
      setMensajeOk(msgOk)
      mostrarToast(msgOk)
      if (sinLugar.length > 0) {
        setAvisoParcial(
          `Quedaron ${sinLugar.length} partidos sin turno disponible desde ese horario.`,
        )
      }
    } catch (err) {
      setError(err)
      await cargarHorarios()
    } finally {
      setAsignandoBloque(false)
    }
  }

  const jornadasParaModal = useMemo(() => {
    if (!partidoEditando) return jornadasDisponibles
    const tipoObjetivo: TipoJornada =
      partidoEditando.zonaId !== null || !partidoEditando.instanciaLlave
        ? 'SabadoZonas'
        : 'DomingoLlaves'
    const filtradas = jornadasDisponibles.filter((j) => j.tipoJornada === tipoObjetivo)
    return filtradas.length > 0 ? filtradas : jornadasDisponibles
  }, [jornadasDisponibles, partidoEditando])

  function abrirEdicionManual(p: PartidoHorarioDto) {
    setPartidoEditando(p)
    const tipoObjetivo: TipoJornada =
      p.zonaId !== null || !p.instanciaLlave ? 'SabadoZonas' : 'DomingoLlaves'
    const jornadasCompatibles = jornadasDisponibles.filter(
      (j) => j.tipoJornada === tipoObjetivo,
    )
    const lista = jornadasCompatibles.length > 0 ? jornadasCompatibles : jornadasDisponibles
    const jornadaInicial =
      lista.find((j) => j.id === p.etapaSedeJornadaId) ??
      lista.find((j) => !j.cerrada) ??
      lista[0]

    setJornadaManualId(jornadaInicial?.id || '')
    setHoraManual(
      extraerHoraLocalHHmm(p.fechaHoraProgramada) ||
        (jornadaInicial ? formatearHora(jornadaInicial.horaInicio) : '09:00'),
    )
    setError(null)
    setMensajeOk(null)
    setAvisoParcial(null)
  }

  async function handleGuardarManual(e: FormEvent) {
    e.preventDefault()
    if (!etapaId || !partidoEditando) return
    setError(null)

    const jornada = jornadasParaModal.find((j) => j.id === jornadaManualId)
    if (!jornada || !horaManual) {
      setError(new Error('Seleccioná sede y hora.'))
      return
    }

    const fechaHoraProgramada = construirFechaHoraArgentinaIso(jornada.fecha, horaManual)
    const canchaLibre = buscarCanchaLibre({
      jornada,
      inicioIso: fechaHoraProgramada,
      partidosExistentes: horarios,
      excluirPartidoId: partidoEditando.partidoId,
    })

    if (canchaLibre === null) {
      setError(
        new Error(
          `No hay lugar disponible en ${jornada.sedeNombre} a las ${horaManual} (máximo ${jornada.cantidadCanchas} partidos en simultáneo). Probá otro horario.`,
        ),
      )
      return
    }

    setGuardandoManual(true)
    try {
      await enviarAsignacionConCupo(
        partidoEditando,
        jornada,
        canchaLibre,
        fechaHoraProgramada,
      )
      setPartidoEditando(null)
      await cargarHorarios()
      const msgOk = `Horario actualizado: ${jornada.sedeNombre} · ${horaManual}.`
      setMensajeOk(msgOk)
      mostrarToast(msgOk)
    } catch (err) {
      setError(err)
    } finally {
      setGuardandoManual(false)
    }
  }

  // Cronograma filtrado
  const partidosCronograma = useMemo(() => {
    return partidosDelDia.filter((p) => {
      if (filtroCategoriaId && p.etapaCategoriaId !== filtroCategoriaId) return false
      if (filtroSedeId && p.etapaSedeId !== filtroSedeId) return false
      if (soloSinHorario && p.fechaHoraProgramada) return false
      return true
    })
  }, [partidosDelDia, filtroCategoriaId, filtroSedeId, soloSinHorario])

  const sinHorarioLista = useMemo(
    () => partidosCronograma.filter((p) => !p.fechaHoraProgramada),
    [partidosCronograma],
  )

  const gruposPorHora = useMemo(() => {
    const conHora = partidosCronograma
      .filter((p) => Boolean(p.fechaHoraProgramada))
      .slice()
      .sort((a, b) => {
        const diff =
          Date.parse(a.fechaHoraProgramada || '') -
          Date.parse(b.fechaHoraProgramada || '')
        if (diff !== 0) return diff
        return a.categoriaNombre.localeCompare(b.categoriaNombre, 'es')
      })

    const fechasDistintas = new Set(
      conHora.map((p) => extraerFechaDiaArgentina(p.fechaHoraProgramada)),
    )
    const mostrarFechaEnGrupo = fechasDistintas.size > 1

    const mapa = new Map<
      string,
      {
        clave: string
        hora: string
        fecha: string
        mostrarFecha: boolean
        partidos: PartidoHorarioDto[]
      }
    >()

    for (const p of conHora) {
      const fecha = extraerFechaDiaArgentina(p.fechaHoraProgramada)
      const hora = extraerHoraLocalHHmm(p.fechaHoraProgramada)
      const clave = `${fecha}|${hora}`
      const existente = mapa.get(clave)
      if (existente) {
        existente.partidos.push(p)
      } else {
        mapa.set(clave, {
          clave,
          hora,
          fecha,
          mostrarFecha: mostrarFechaEnGrupo,
          partidos: [p],
        })
      }
    }

    return Array.from(mapa.values())
  }, [partidosCronograma])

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

      {avisoParcial && (
        <div
          role="status"
          className="rounded-xl border border-alerta/40 bg-alerta-suave px-4 py-2.5 text-xs font-semibold text-alerta"
        >
          {avisoParcial}
        </div>
      )}

      {/* Cabecera unificada: día + conteo + actualizar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Día del torneo"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-borde bg-arena p-1 sm:inline-flex"
        >
          {(['SabadoZonas', 'DomingoLlaves'] as TipoJornada[]).map((tipo) => (
            <button
              key={tipo}
              type="button"
              onClick={() => cambiarDia(tipo)}
              className={`min-h-11 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
                diaActivo === tipo
                  ? 'bg-bosque text-lima'
                  : 'text-bosque hover:bg-crema'
              }`}
            >
              {ETIQUETA_TIPO_JORNADA[tipo]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div className="flex items-center gap-2 text-xs font-semibold text-tinta-suave tabular-nums">
            <span>{partidosDelDia.length} partidos</span>
            {sinHorarioDelDiaCount > 0 && (
              <span className="rounded-full bg-alerta-suave px-2.5 py-0.5 font-bold text-alerta">
                {sinHorarioDelDiaCount} sin horario
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void cargarHorarios()}
            disabled={cargando}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-papel px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${cargando ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Tarjeta compacta: Asignar horarios por categoría / zona (Opción B) */}
      <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-bosque">
            <CalendarClock className="h-5 w-5 text-terracota" aria-hidden="true" />
            Asignar horarios por categoría
          </h2>
          <p className="mt-0.5 text-xs text-tinta-suave">
            Elegí la categoría, la sede y desde qué hora arranca. Los partidos se acomodan
            solos respetando turnos y descansos.
          </p>
        </div>

        {jornadasDelDia.length === 0 ? (
          <div className="flex flex-col gap-3 rounded-xl border border-alerta/40 bg-alerta-suave/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold text-alerta">
              Todavía no hay una sede con jornada de{' '}
              <strong>{ETIQUETA_TIPO_JORNADA[diaActivo]}</strong>.
            </p>
            {onIrASedes && (
              <button
                type="button"
                onClick={onIrASedes}
                className="min-h-10 shrink-0 rounded-xl bg-bosque px-3.5 py-1.5 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer"
              >
                Configurar sede y jornada
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={(e) => void handleAsignarBloque(e)} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
              <div>
                <label
                  htmlFor="bloque-categoria"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Categoría
                </label>
                <select
                  id="bloque-categoria"
                  value={categoriaBloqueId}
                  onChange={(e) => {
                    setCategoriaBloqueId(e.target.value)
                    setZonaBloque('')
                  }}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque outline-none focus:border-bosque"
                >
                  <option value="">Todas las categorías</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.categoriaNombre}
                    </option>
                  ))}
                </select>
              </div>

              {zonasDisponiblesEnBloque.length > 1 && (
                <div>
                  <label
                    htmlFor="bloque-zona"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Zona
                  </label>
                  <select
                    id="bloque-zona"
                    value={zonaBloque}
                    onChange={(e) => setZonaBloque(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque outline-none focus:border-bosque"
                  >
                    <option value="">Todas las zonas</option>
                    {zonasDisponiblesEnBloque.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="bloque-jornada"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Sede
                </label>
                <select
                  id="bloque-jornada"
                  value={jornadaBloqueSeleccionada?.id ?? ''}
                  onChange={(e) => {
                    setJornadaBloqueId(e.target.value)
                    setHoraDesdeEditada(null)
                  }}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque outline-none focus:border-bosque"
                >
                  {jornadasDelDia.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.sedeNombre} · {formatearFecha(j.fecha)} ({j.duracionTurnoMinutos}{' '}
                      min){j.cerrada ? ' · Cerrada' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="bloque-hora"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Desde las
                </label>
                <input
                  id="bloque-hora"
                  type="time"
                  required
                  value={horaDesdeEfectiva}
                  onChange={(e) => setHoraDesdeEditada(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque tabular-nums outline-none focus:border-bosque"
                />
              </div>

              <div
                className={
                  zonasDisponiblesEnBloque.length > 1 ? 'sm:col-span-2 lg:col-span-4 flex justify-end' : ''
                }
              >
                <button
                  type="submit"
                  disabled={asignandoBloque || !jornadaBloqueSeleccionada}
                  className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-lima transition hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
                >
                  {asignandoBloque
                    ? 'Asignando...'
                    : esReprogramacionBloque
                      ? 'Reprogramar bloque'
                      : 'Asignar horarios'}
                </button>
              </div>
            </div>

            {jornadaBloqueSeleccionada && (
              <p className="text-xs text-tinta-suave tabular-nums">
                Turnos de {jornadaBloqueSeleccionada.duracionTurnoMinutos} min · hasta{' '}
                {jornadaBloqueSeleccionada.cantidadCanchas} partidos en simultáneo
                {jornadaBloqueSeleccionada.horaInicioBreak &&
                jornadaBloqueSeleccionada.horaFinBreak
                  ? ` · Break ${formatearHora(jornadaBloqueSeleccionada.horaInicioBreak)} a ${formatearHora(jornadaBloqueSeleccionada.horaFinBreak)}`
                  : ''}
              </p>
            )}
          </form>
        )}
      </section>

      {/* Cronograma agrupado por franja horaria */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label="Filtrar cronograma por categoría"
              value={filtroCategoriaId}
              onChange={(e) => setFiltroCategoriaId(e.target.value)}
              className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-sm font-semibold text-bosque"
            >
              <option value="">Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.categoriaNombre}
                </option>
              ))}
            </select>

            {sedes.length > 1 && (
              <select
                aria-label="Filtrar cronograma por sede"
                value={filtroSedeId}
                onChange={(e) => setFiltroSedeId(e.target.value)}
                className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-sm font-semibold text-bosque"
              >
                <option value="">Todas las sedes</option>
                {sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombreComplejo}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div
            role="group"
            aria-label="Filtro de estado horario"
            className="grid grid-cols-2 gap-1 rounded-xl border border-borde bg-arena p-1 self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setSoloSinHorario(false)}
              className={`min-h-9 rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
                !soloSinHorario ? 'bg-papel text-bosque shadow-xs' : 'text-tinta-suave'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setSoloSinHorario(true)}
              className={`min-h-9 rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
                soloSinHorario ? 'bg-papel text-bosque shadow-xs' : 'text-tinta-suave'
              }`}
            >
              Sin horario ({sinHorarioDelDiaCount})
            </button>
          </div>
        </div>

        {cargando ? (
          <p className="text-sm text-tinta-suave">Cargando cronograma...</p>
        ) : partidosCronograma.length === 0 ? (
          <div className="rounded-2xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
            {partidosDelDia.length === 0
              ? `Todavía no hay partidos creados para ${ETIQUETA_TIPO_JORNADA[diaActivo]}.`
              : 'No hay partidos que coincidan con el filtro elegido.'}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Partidos pendientes de horario */}
            {sinHorarioLista.length > 0 && (
              <div className="rounded-2xl border border-alerta/40 bg-alerta-suave/30 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-alerta tabular-nums">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>Sin horario asignado ({sinHorarioLista.length})</span>
                  </h3>
                </div>

                <div className="space-y-2">
                  {sinHorarioLista.map((p) => (
                    <article
                      key={p.partidoId}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-borde bg-papel p-3 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="rounded-full bg-bosque px-2.5 py-0.5 font-bold text-lima">
                            {p.categoriaNombre}
                          </span>
                          {p.zonaNombre ? (
                            <span className="rounded-full bg-arena px-2.5 py-0.5 font-semibold text-bosque">
                              {p.zonaNombre}
                            </span>
                          ) : p.instanciaLlave ? (
                            <span className="rounded-full bg-cancha-suave px-2.5 py-0.5 font-semibold text-cancha">
                              {etiquetaInstancia(p.instanciaLlave)}
                              {p.ordenEnLlave ? ` #${p.ordenEnLlave}` : ''}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-sm font-bold text-bosque">
                          {p.pareja1Nombre || 'A definir'} vs{' '}
                          {p.pareja2Nombre || 'A definir'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => abrirEdicionManual(p)}
                        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-lima px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-lima-brillo cursor-pointer"
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Poner horario</span>
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Partidos agrupados por hora */}
            {gruposPorHora.map((grupo) => (
              <div
                key={grupo.clave}
                className="overflow-hidden rounded-2xl border border-borde bg-papel"
              >
                <div className="flex items-center justify-between gap-2 border-b border-borde bg-arena/65 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-terracota" aria-hidden="true" />
                    <span className="font-display text-base font-bold text-bosque tabular-nums">
                      {grupo.hora} hs
                    </span>
                    {grupo.mostrarFecha && (
                      <span className="text-xs font-semibold text-tinta-suave tabular-nums">
                        · {formatearFecha(grupo.fecha)}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-tinta-suave tabular-nums">
                    {grupo.partidos.length}{' '}
                    {grupo.partidos.length === 1 ? 'partido' : 'partidos'}
                  </span>
                </div>

                <div className="divide-y divide-borde">
                  {grupo.partidos.map((p) => (
                    <article
                      key={p.partidoId}
                      className="flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="rounded-full bg-bosque px-2.5 py-0.5 font-bold text-lima">
                            {p.categoriaNombre}
                          </span>
                          {p.zonaNombre ? (
                            <span className="rounded-full bg-arena px-2.5 py-0.5 font-semibold text-bosque">
                              {p.zonaNombre}
                            </span>
                          ) : p.instanciaLlave ? (
                            <span className="rounded-full bg-cancha-suave px-2.5 py-0.5 font-semibold text-cancha">
                              {etiquetaInstancia(p.instanciaLlave)}
                              {p.ordenEnLlave ? ` #${p.ordenEnLlave}` : ''}
                            </span>
                          ) : null}
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
                              p.estado === 'Programado'
                                ? 'bg-crema text-tinta-suave'
                                : 'bg-saldado-suave text-saldado'
                            }`}
                          >
                            {ETIQUETA_ESTADO_PARTIDO[p.estado as EstadoPartido] ||
                              p.estado}
                          </span>
                        </div>

                        <p className="text-sm font-bold text-bosque">
                          {p.pareja1Nombre || 'A definir'} vs{' '}
                          {p.pareja2Nombre || 'A definir'}
                        </p>

                        {p.sedeNombre && (
                          <p className="flex items-center gap-1.5 text-xs text-tinta-suave">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{p.sedeNombre}</span>
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => abrirEdicionManual(p)}
                        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cambiar</span>
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal edición manual: solo Sede y Hora */}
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
                  Editar sede y horario
                </h3>
                <p className="mt-0.5 text-xs text-tinta-suave">
                  {partidoEditando.pareja1Nombre || 'A definir'} vs{' '}
                  {partidoEditando.pareja2Nombre || 'A definir'}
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
                  onChange={(e) => {
                    const nuevaId = e.target.value
                    setJornadaManualId(nuevaId)
                    const j = jornadasParaModal.find((item) => item.id === nuevaId)
                    if (j && !partidoEditando.fechaHoraProgramada) {
                      setHoraManual(formatearHora(j.horaInicio))
                    }
                  }}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3 text-base text-bosque"
                >
                  {jornadasParaModal.map((j) => (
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
                  htmlFor="manual-hora"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Hora
                </label>
                <input
                  id="manual-hora"
                  type="time"
                  required
                  value={horaManual}
                  onChange={(e) => setHoraManual(e.target.value)}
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
