import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarClock,
  Clock,
  Grid2x2,
  KeyRound,
  Lock,
  LockOpen,
  MapPin,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  Settings,
  Trash2,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react'
import {
  actualizarPreciosEtapa,
  cambiarEstadoEtapa,
  obtenerEtapaDetalle,
} from '../api/etapasApi'
import {
  eliminarPago,
  listarPagos,
  obtenerResumenFinanzas,
} from '../api/finanzasApi'
import {
  actualizarJornada,
  actualizarSede,
  cerrarJornada,
  crearJornada,
  crearSede,
  listarSedes,
  reabrirJornada,
  rotarPinSede,
} from '../api/sedesApi'
import { useAuth } from '../auth/authContextBase'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { ConfirmarModal } from '../components/ConfirmarModal'
import { BadgeEstadoEtapa, BadgeSaldo } from '../components/EstadoBadge'
import { LayoutAppShell, type MenuContextualSeccion } from '../components/LayoutAppShell'
import { OrganizadorHorariosTab } from '../components/OrganizadorHorariosTab'
import { OrganizadorLlavesTab } from '../components/OrganizadorLlavesTab'
import { OrganizadorZonasTab } from '../components/OrganizadorZonasTab'
import { PagoMixtoModal } from '../components/PagoMixtoModal'
import { useToast } from '../components/toastContextBase'
import { PinUnicoModal } from '../components/PinUnicoModal'
import { QrPlanilleroModal } from '../components/QrPlanilleroModal'
import {
  ETIQUETA_ESTADO_ETAPA,
  ETIQUETA_TIPO_JORNADA,
  EstadoEtapaNum,
  TRANSICIONES_ESTADO_ETAPA,
  TipoJornadaNum,
  type EstadoEtapa,
  type TipoJornada,
} from '../types/comunDto'
import type { EtapaDetalleDto } from '../types/etapaDto'
import type {
  PagoDto,
  ResumenEscuelitaDto,
  ResumenFinanzasEtapaDto,
} from '../types/finanzasDto'
import type { JornadaDto, SedeDto } from '../types/sedeDto'
import {
  asegurarTimeOnly,
  construirUrlPlanillero,
  formatearArs,
  formatearFecha,
  formatearHora,
} from '../utils/formatoMoneda'

type TabOrganizador =
  | 'configuracion'
  | 'sedes'
  | 'zonas'
  | 'horarios'
  | 'llaves'
  | 'caja'

export function OrganizadorEtapaPage() {
  const { etapaId = '' } = useParams()
  const { usuario } = useAuth()
  const { mostrarToast } = useToast()

  const [tab, setTab] = useState<TabOrganizador>('configuracion')
  const [tipoJornadaHorarios, setTipoJornadaHorarios] =
    useState<TipoJornada>('SabadoZonas')
  const [etapa, setEtapa] = useState<EtapaDetalleDto | null>(null)
  const [sedes, setSedes] = useState<SedeDto[]>([])
  const [resumen, setResumen] = useState<ResumenFinanzasEtapaDto | null>(null)
  const [pagos, setPagos] = useState<PagoDto[]>([])
  const [filtroEscuelitaCaja, setFiltroEscuelitaCaja] = useState('')

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [mensajeOk, setMensajeOk] = useState<string | null>(null)

  // Configuracion
  const [precioEscuelita, setPrecioEscuelita] = useState('')
  const [precioCompetencia, setPrecioCompetencia] = useState('')
  const [guardandoPrecios, setGuardandoPrecios] = useState(false)
  const [estadoPendiente, setEstadoPendiente] = useState<EstadoEtapa | null>(null)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)

  // Sedes
  const [editandoSedeId, setEditandoSedeId] = useState<string | null>(null)
  const [nombreComplejo, setNombreComplejo] = useState('')
  const [direccionSede, setDireccionSede] = useState('')
  const [guardandoSede, setGuardandoSede] = useState(false)
  const [pinModal, setPinModal] = useState<{
    abierto: boolean
    sedeId: string
    nombreSede: string
    pin: string
    titulo: string
  }>({ abierto: false, sedeId: '', nombreSede: '', pin: '', titulo: '' })
  const [sedeQrModal, setSedeQrModal] = useState<SedeDto | null>(null)
  const [sedeARotarPin, setSedeARotarPin] = useState<SedeDto | null>(null)
  const [rotandoPin, setRotandoPin] = useState(false)
  const [jornadaACerrar, setJornadaACerrar] = useState<{
    sedeId: string
    jornada: JornadaDto
  } | null>(null)
  const [procesandoJornadaEstado, setProcesandoJornadaEstado] = useState(false)

  // Jornadas
  const [sedeJornadaFormId, setSedeJornadaFormId] = useState<string | null>(null)
  const [editandoJornadaId, setEditandoJornadaId] = useState<string | null>(null)
  const [fechaJornada, setFechaJornada] = useState('')
  const [tipoJornada, setTipoJornada] = useState<number>(TipoJornadaNum.SabadoZonas)
  const [cantidadCanchas, setCantidadCanchas] = useState('4')
  const [horaInicio, setHoraInicio] = useState('09:00')
  const [horaInicioBreak, setHoraInicioBreak] = useState('')
  const [horaFinBreak, setHoraFinBreak] = useState('')
  const [duracionTurno, setDuracionTurno] = useState('40')
  const [guardandoJornada, setGuardandoJornada] = useState(false)

  // Caja y Pagos
  const [escuelitaParaPago, setEscuelitaParaPago] = useState<ResumenEscuelitaDto | null>(
    null,
  )
  const [pagoAAnular, setPagoAAnular] = useState<PagoDto | null>(null)
  const [anulandoPago, setAnulandoPago] = useState(false)

  const cargarTodo = useCallback(async () => {
    if (!etapaId) return
    setCargando(true)
    setError(null)
    try {
      const detalle = await obtenerEtapaDetalle(etapaId)
      setEtapa(detalle)
      setPrecioEscuelita(String(detalle.precioEscuelita))
      setPrecioCompetencia(String(detalle.precioCompetencia))

      const puedeOrganizar =
        usuario?.rol === 'SuperAdmin' || detalle.organizadorId === usuario?.id
      if (!puedeOrganizar) {
        setCargando(false)
        return
      }

      const [listaSedes, resumenFinanzas, listaPagos] = await Promise.all([
        listarSedes(etapaId),
        obtenerResumenFinanzas(etapaId),
        listarPagos(etapaId),
      ])
      setSedes(listaSedes)
      setResumen(resumenFinanzas)
      setPagos(listaPagos)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }, [etapaId, usuario?.id, usuario?.rol])

  useEffect(() => {
    void cargarTodo()
  }, [cargarTodo])

  const refrescarCaja = useCallback(async () => {
    if (!etapaId) return
    const [resumenFinanzas, listaPagos] = await Promise.all([
      obtenerResumenFinanzas(etapaId),
      listarPagos(etapaId),
    ])
    setResumen(resumenFinanzas)
    setPagos(listaPagos)
  }, [etapaId])

  const tienePermiso = useMemo(() => {
    if (!etapa || !usuario) return false
    return usuario.rol === 'SuperAdmin' || etapa.organizadorId === usuario.id
  }, [etapa, usuario])

  const transicionesDisponibles = useMemo(() => {
    if (!etapa) return []
    return TRANSICIONES_ESTADO_ETAPA[etapa.estado as EstadoEtapa] || []
  }, [etapa])

  const pagosFiltrados = useMemo(() => {
    if (!filtroEscuelitaCaja) return pagos
    return pagos.filter((p) => p.escuelitaId === filtroEscuelitaCaja)
  }, [pagos, filtroEscuelitaCaja])

  async function handleGuardarPrecios(e: FormEvent) {
    e.preventDefault()
    if (!etapaId) return
    setError(null)
    setMensajeOk(null)

    const pEsc = Number(precioEscuelita)
    const pComp = Number(precioCompetencia)
    if (!Number.isFinite(pEsc) || pEsc < 0 || !Number.isFinite(pComp) || pComp < 0) {
      setError(new Error('Los aranceles de Escuelita y Competencia deben ser montos válidos mayores o iguales a 0.'))
      return
    }

    setGuardandoPrecios(true)
    try {
      const actualizada = await actualizarPreciosEtapa(etapaId, {
        precioEscuelita: pEsc,
        precioCompetencia: pComp,
      })
      setEtapa((prev) => (prev ? { ...prev, ...actualizada } : prev))
      setMensajeOk('Precios actualizados correctamente.')
      mostrarToast('Precios actualizados correctamente.')
    } catch (err) {
      setError(err)
    } finally {
      setGuardandoPrecios(false)
    }
  }

  async function confirmarCambioEstado() {
    if (!etapaId || !estadoPendiente) return
    setCambiandoEstado(true)
    setError(null)
    setMensajeOk(null)
    try {
      const actualizada = await cambiarEstadoEtapa(etapaId, {
        estado: EstadoEtapaNum[estadoPendiente],
      })
      setEtapa((prev) => (prev ? { ...prev, ...actualizada } : prev))
      const msg = `Estado actualizado a "${ETIQUETA_ESTADO_ETAPA[estadoPendiente]}".`
      setMensajeOk(msg)
      mostrarToast(msg)
      setEstadoPendiente(null)
    } catch (err) {
      setError(err)
      setEstadoPendiente(null)
    } finally {
      setCambiandoEstado(false)
    }
  }

  function limpiarFormSede() {
    setEditandoSedeId(null)
    setNombreComplejo('')
    setDireccionSede('')
  }

  async function handleGuardarSede(e: FormEvent) {
    e.preventDefault()
    if (!etapaId) return
    setError(null)
    setGuardandoSede(true)
    try {
      if (editandoSedeId) {
        const actualizada = await actualizarSede(etapaId, editandoSedeId, {
          nombreComplejo: nombreComplejo.trim(),
          direccion: direccionSede.trim(),
        })
        setSedes((prev) =>
          prev.map((s) => (s.id === editandoSedeId ? actualizada : s)),
        )
      } else {
        const creada = await crearSede(etapaId, {
          nombreComplejo: nombreComplejo.trim(),
          direccion: direccionSede.trim(),
        })
        setSedes((prev) => [...prev, creada.sede])
        setPinModal({
          abierto: true,
          sedeId: creada.sede.id,
          nombreSede: creada.sede.nombreComplejo,
          pin: creada.pinPlanillero,
          titulo: 'PIN de Planillero generado',
        })
      }
      limpiarFormSede()
    } catch (err) {
      setError(err)
    } finally {
      setGuardandoSede(false)
    }
  }

  async function confirmarRotarPin() {
    if (!etapaId || !sedeARotarPin) return
    setError(null)
    setRotandoPin(true)
    try {
      const res = await rotarPinSede(etapaId, sedeARotarPin.id)
      const sedeIdRotada = sedeARotarPin.id
      const nombreSede = sedeARotarPin.nombreComplejo
      setSedeARotarPin(null)
      setPinModal({
        abierto: true,
        sedeId: sedeIdRotada,
        nombreSede,
        pin: res.pinPlanillero,
        titulo: 'Nuevo PIN rotado',
      })
    } catch (err) {
      setSedeARotarPin(null)
      setError(err)
    } finally {
      setRotandoPin(false)
    }
  }

  function abrirFormJornada(sedeId: string, jornada?: JornadaDto) {
    setSedeJornadaFormId(sedeId)
    if (jornada) {
      setEditandoJornadaId(jornada.id)
      setFechaJornada(jornada.fecha)
      setTipoJornada(
        jornada.tipoJornada === 'DomingoLlaves'
          ? TipoJornadaNum.DomingoLlaves
          : TipoJornadaNum.SabadoZonas,
      )
      setCantidadCanchas(String(jornada.cantidadCanchas))
      setHoraInicio(formatearHora(jornada.horaInicio))
      setHoraInicioBreak(formatearHora(jornada.horaInicioBreak))
      setHoraFinBreak(formatearHora(jornada.horaFinBreak))
      setDuracionTurno(String(jornada.duracionTurnoMinutos))
    } else {
      setEditandoJornadaId(null)
      setFechaJornada('')
      setTipoJornada(TipoJornadaNum.SabadoZonas)
      setCantidadCanchas('4')
      setHoraInicio('09:00')
      setHoraInicioBreak('')
      setHoraFinBreak('')
      setDuracionTurno('40')
    }
  }

  async function handleGuardarJornada(e: FormEvent) {
    e.preventDefault()
    if (!etapaId || !sedeJornadaFormId) return
    setError(null)

    const canchasNum = Number(cantidadCanchas)
    const duracionNum = Number(duracionTurno)
    const breakIniLimpio = horaInicioBreak.trim()
    const breakFinLimpio = horaFinBreak.trim()

    if (!fechaJornada || !horaInicio.trim()) {
      setError(new Error('Completá la fecha y hora de inicio de la jornada.'))
      return
    }
    if (!Number.isInteger(canchasNum) || canchasNum < 1 || canchasNum > 50) {
      setError(new Error('La cantidad de canchas debe estar entre 1 y 50.'))
      return
    }
    if (!Number.isInteger(duracionNum) || duracionNum < 10 || duracionNum > 240) {
      setError(new Error('La duración del turno debe estar entre 10 y 240 minutos.'))
      return
    }
    if ((breakIniLimpio && !breakFinLimpio) || (!breakIniLimpio && breakFinLimpio)) {
      setError(new Error('Si configurás un break, completá tanto la hora de inicio como la hora de fin.'))
      return
    }
    if (breakIniLimpio && breakFinLimpio && breakFinLimpio <= breakIniLimpio) {
      setError(new Error('La hora de fin del break debe ser posterior a la hora de inicio.'))
      return
    }

    setGuardandoJornada(true)
    try {
      const payload = {
        fecha: fechaJornada,
        tipoJornada,
        cantidadCanchas: canchasNum,
        horaInicio: asegurarTimeOnly(horaInicio),
        horaInicioBreak: breakIniLimpio ? asegurarTimeOnly(breakIniLimpio) : null,
        horaFinBreak: breakFinLimpio ? asegurarTimeOnly(breakFinLimpio) : null,
        duracionTurnoMinutos: duracionNum,
      }

      if (editandoJornadaId) {
        const actualizada = await actualizarJornada(
          etapaId,
          sedeJornadaFormId,
          editandoJornadaId,
          payload,
        )
        setSedes((prev) =>
          prev.map((s) =>
            s.id === sedeJornadaFormId
              ? {
                  ...s,
                  jornadas: s.jornadas.map((j) =>
                    j.id === editandoJornadaId ? actualizada : j,
                  ),
                }
              : s,
          ),
        )
      } else {
        const creada = await crearJornada(etapaId, sedeJornadaFormId, payload)
        setSedes((prev) =>
          prev.map((s) =>
            s.id === sedeJornadaFormId
              ? { ...s, jornadas: [...s.jornadas, creada] }
              : s,
          ),
        )
      }

      setSedeJornadaFormId(null)
      setEditandoJornadaId(null)
    } catch (err) {
      setError(err)
    } finally {
      setGuardandoJornada(false)
    }
  }

  async function confirmarCerrarJornada() {
    if (!etapaId || !jornadaACerrar) return
    setProcesandoJornadaEstado(true)
    setError(null)
    try {
      const actualizada = await cerrarJornada(
        etapaId,
        jornadaACerrar.sedeId,
        jornadaACerrar.jornada.id,
      )
      setSedes((prev) =>
        prev.map((s) =>
          s.id === jornadaACerrar.sedeId
            ? {
                ...s,
                jornadas: s.jornadas.map((j) =>
                  j.id === actualizada.id ? actualizada : j,
                ),
              }
            : s,
        ),
      )
      setJornadaACerrar(null)
      setMensajeOk('Jornada cerrada. Los planilleros quedaron bloqueados en esta jornada.')
    } catch (err) {
      setError(err)
      setJornadaACerrar(null)
    } finally {
      setProcesandoJornadaEstado(false)
    }
  }

  async function handleReabrirJornada(sedeId: string, jornada: JornadaDto) {
    if (!etapaId) return
    setError(null)
    try {
      const actualizada = await reabrirJornada(etapaId, sedeId, jornada.id)
      setSedes((prev) =>
        prev.map((s) =>
          s.id === sedeId
            ? {
                ...s,
                jornadas: s.jornadas.map((j) =>
                  j.id === actualizada.id ? actualizada : j,
                ),
              }
            : s,
        ),
      )
      setMensajeOk('Jornada reabierta para planilleros.')
    } catch (err) {
      setError(err)
    }
  }

  async function confirmarAnulacionPago() {
    if (!etapaId || !pagoAAnular) return
    setAnulandoPago(true)
    setError(null)
    try {
      await eliminarPago(etapaId, pagoAAnular.id)
      setPagoAAnular(null)
      await refrescarCaja()
    } catch (err) {
      setError(err)
      setPagoAAnular(null)
    } finally {
      setAnulandoPago(false)
    }
  }

  const volverRuta =
    usuario?.rol === 'SuperAdmin' ? '/admin/etapas' : '/profe/etapas'

  const menuContextual = useMemo<MenuContextualSeccion | undefined>(() => {
    if (!etapa || !tienePermiso) return undefined

    return {
      titulo: 'Organizador de etapa',
      subtitulo: etapa.nombre,
      items: [
        {
          id: 'configuracion',
          etiqueta: 'Configuración',
          icono: <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />,
          activo: tab === 'configuracion',
          onClick: () => setTab('configuracion'),
        },
        {
          id: 'sedes',
          etiqueta: 'Sedes y PIN',
          icono: <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />,
          activo: tab === 'sedes',
          badge: sedes.length > 0 ? String(sedes.length) : undefined,
          onClick: () => setTab('sedes'),
        },
        {
          id: 'zonas',
          etiqueta: 'Zonas',
          icono: <Grid2x2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
          activo: tab === 'zonas',
          onClick: () => setTab('zonas'),
        },
        {
          id: 'horarios',
          etiqueta: 'Horarios',
          icono: <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />,
          activo: tab === 'horarios',
          onClick: () => setTab('horarios'),
        },
        {
          id: 'llaves',
          etiqueta: 'Llaves',
          icono: <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />,
          activo: tab === 'llaves',
          onClick: () => setTab('llaves'),
        },
        {
          id: 'caja',
          etiqueta: 'Caja',
          icono: <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />,
          activo: tab === 'caja',
          onClick: () => setTab('caja'),
        },
      ],
      linksSecundarios:
        usuario?.rol === 'Profesor'
          ? [
              {
                id: 'inscripcion',
                etiqueta: 'Inscripción',
                icono: <Users className="h-4 w-4 shrink-0" aria-hidden="true" />,
                to: `/profe/etapas/${etapaId}/inscripcion`,
              },
              {
                id: 'cuenta',
                etiqueta: 'Mi cuenta',
                icono: <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />,
                to: `/profe/etapas/${etapaId}/cuenta`,
              },
            ]
          : undefined,
    }
  }, [etapa, tienePermiso, tab, sedes.length, usuario?.rol, etapaId])

  return (
    <LayoutAppShell
      titulo={etapa ? `Organizar · ${etapa.nombre}` : 'Panel Organizador'}
      subtitulo="Precios, sedes con PIN, zonas, horarios, llaves y caja."
      menuContextual={menuContextual}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={volverRuta}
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

        {mensajeOk && (
          <div
            role="status"
            className="rounded-xl border border-saldado/30 bg-saldado-suave px-4 py-2.5 text-sm font-semibold text-saldado"
          >
            {mensajeOk}
          </div>
        )}

        {cargando ? (
          <p className="text-sm text-tinta-suave">Cargando panel organizador...</p>
        ) : !etapa ? (
          <div className="rounded-2xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
            No se pudo cargar la etapa solicitada.
          </div>
        ) : !tienePermiso ? (
          <div className="rounded-2xl border border-peligro bg-peligro-suave p-6 text-center space-y-2">
            <h2 className="font-display text-lg font-bold text-peligro">
              Acceso restringido
            </h2>
            <p className="text-sm text-peligro">
              Solo el organizador asignado a esta etapa o un SuperAdmin puede gestionarla.
            </p>
          </div>
        ) : (
          <>
            {/* Navegación por pestañas del Organizador (móvil/tablet chica; en desktop va en sidebar) */}
            <div
              role="tablist"
              aria-label="Secciones del panel organizador"
              className="flex gap-1.5 overflow-x-auto rounded-2xl border border-borde bg-arena p-1.5 sm:grid sm:grid-cols-6 md:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'configuracion'}
                onClick={() => setTab('configuracion')}
                className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer sm:px-2 sm:text-sm ${
                  tab === 'configuracion'
                    ? 'bg-bosque text-lima'
                    : 'text-tinta-suave hover:text-bosque'
                }`}
              >
                <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Configuración</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'sedes'}
                onClick={() => setTab('sedes')}
                className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer sm:px-2 sm:text-sm ${
                  tab === 'sedes'
                    ? 'bg-bosque text-lima'
                    : 'text-tinta-suave hover:text-bosque'
                }`}
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sedes y PIN</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'zonas'}
                onClick={() => setTab('zonas')}
                className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer sm:px-2 sm:text-sm ${
                  tab === 'zonas'
                    ? 'bg-bosque text-lima'
                    : 'text-tinta-suave hover:text-bosque'
                }`}
              >
                <Grid2x2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Zonas</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'horarios'}
                onClick={() => setTab('horarios')}
                className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer sm:px-2 sm:text-sm ${
                  tab === 'horarios'
                    ? 'bg-bosque text-lima'
                    : 'text-tinta-suave hover:text-bosque'
                }`}
              >
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Horarios</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'llaves'}
                onClick={() => setTab('llaves')}
                className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer sm:px-2 sm:text-sm ${
                  tab === 'llaves'
                    ? 'bg-bosque text-lima'
                    : 'text-tinta-suave hover:text-bosque'
                }`}
              >
                <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Llaves</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'caja'}
                onClick={() => setTab('caja')}
                className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer sm:px-2 sm:text-sm ${
                  tab === 'caja'
                    ? 'bg-bosque text-lima'
                    : 'text-tinta-suave hover:text-bosque'
                }`}
              >
                <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Caja</span>
              </button>
            </div>

            {/* TAB 1: CONFIGURACIÓN */}
            {tab === 'configuracion' && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5">
                  <h2 className="font-display text-lg font-bold text-bosque">
                    Aranceles de inscripción
                  </h2>
                  <form
                    onSubmit={(e) => void handleGuardarPrecios(e)}
                    className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <div>
                      <label
                        htmlFor="org-precio-escuelita"
                        className="mb-1 block text-xs font-semibold text-bosque"
                      >
                        Precio Escuelita (ARS)
                      </label>
                      <input
                        id="org-precio-escuelita"
                        type="number"
                        min={0}
                        required
                        value={precioEscuelita}
                        onChange={(e) => setPrecioEscuelita(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-precio-competencia"
                        className="mb-1 block text-xs font-semibold text-bosque"
                      >
                        Precio Competencia (ARS)
                      </label>
                      <input
                        id="org-precio-competencia"
                        type="number"
                        min={0}
                        required
                        value={precioCompetencia}
                        onChange={(e) => setPrecioCompetencia(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
                      />
                    </div>

                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="submit"
                        disabled={guardandoPrecios}
                        className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-papel transition hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
                      >
                        {guardandoPrecios ? 'Guardando...' : 'Guardar precios'}
                      </button>
                    </div>
                  </form>
                </section>

                <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold text-bosque">
                        Estado de la etapa
                      </h2>
                      <p className="text-xs text-tinta-suave">
                        Flujo: Borrador → Inscripción abierta ↔ Inscripción cerrada → En
                        curso → Finalizada.
                      </p>
                    </div>
                    <BadgeEstadoEtapa estado={etapa.estado} />
                  </div>

                  {transicionesDisponibles.length === 0 ? (
                    <p className="rounded-xl border border-borde bg-crema p-3 text-xs text-tinta-suave">
                      Esta etapa está finalizada y no admite más cambios de estado.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {transicionesDisponibles.map((siguiente) => (
                        <button
                          key={siguiente}
                          type="button"
                          onClick={() => setEstadoPendiente(siguiente)}
                          className="min-h-11 rounded-xl bg-lima px-4 py-2 text-sm font-bold text-bosque transition hover:bg-lima-brillo cursor-pointer"
                        >
                          Pasar a {ETIQUETA_ESTADO_ETAPA[siguiente]}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 2: SEDES Y JORNADAS */}
            {tab === 'sedes' && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-bosque">
                      {editandoSedeId ? 'Editar sede' : 'Nueva sede'}
                    </h2>
                    {editandoSedeId && (
                      <button
                        type="button"
                        onClick={limpiarFormSede}
                        className="text-xs font-semibold text-tinta-suave underline cursor-pointer"
                      >
                        Cancelar edición
                      </button>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => void handleGuardarSede(e)}
                    className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <div>
                      <label
                        htmlFor="sede-nombre"
                        className="mb-1 block text-xs font-semibold text-bosque"
                      >
                        Nombre del complejo
                      </label>
                      <input
                        id="sede-nombre"
                        type="text"
                        required
                        value={nombreComplejo}
                        onChange={(e) => setNombreComplejo(e.target.value)}
                        placeholder="Complejo El Bosquecito"
                        className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sede-direccion"
                        className="mb-1 block text-xs font-semibold text-bosque"
                      >
                        Dirección
                      </label>
                      <input
                        id="sede-direccion"
                        type="text"
                        required
                        value={direccionSede}
                        onChange={(e) => setDireccionSede(e.target.value)}
                        placeholder="Av. Hipólito Yrigoyen 8420"
                        className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                      />
                    </div>

                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="submit"
                        disabled={guardandoSede}
                        className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-papel transition hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
                      >
                        {guardandoSede
                          ? 'Guardando...'
                          : editandoSedeId
                            ? 'Guardar sede'
                            : 'Crear sede y generar PIN'}
                      </button>
                    </div>
                  </form>
                </section>

                {sedes.length === 0 ? (
                  <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
                    Todavía no hay sedes cargadas para esta etapa.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sedes.map((sede) => (
                      <article
                        key={sede.id}
                        className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h3 className="font-display text-xl font-bold text-bosque">
                              {sede.nombreComplejo}
                            </h3>
                            <p className="text-xs text-tinta-suave">{sede.direccion}</p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditandoSedeId(sede.id)
                                setNombreComplejo(sede.nombreComplejo)
                                setDireccionSede(sede.direccion)
                              }}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3 py-1.5 text-xs font-semibold text-bosque hover:bg-arena cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Editar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSedeQrModal(sede)}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-bosque bg-crema px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                            >
                              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>QR / Link</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSedeARotarPin(sede)}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-bosque px-3.5 py-1.5 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Rotar PIN</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => abrirFormJornada(sede.id)}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-lima px-3.5 py-1.5 text-xs font-bold text-bosque hover:bg-lima-brillo cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Agregar jornada</span>
                            </button>
                          </div>
                        </div>

                        {sedeJornadaFormId === sede.id && (
                          <form
                            onSubmit={(e) => void handleGuardarJornada(e)}
                            className="rounded-xl border border-borde bg-crema p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-bold text-bosque">
                                {editandoJornadaId ? 'Editar jornada' : 'Nueva jornada'}
                              </h4>
                              <button
                                type="button"
                                onClick={() => {
                                  setSedeJornadaFormId(null)
                                  setEditandoJornadaId(null)
                                }}
                                className="text-xs font-semibold text-tinta-suave underline cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <div>
                                <label
                                  htmlFor={`jornada-fecha-${sede.id}`}
                                  className="mb-1 block text-xs font-semibold text-bosque"
                                >
                                  Fecha
                                </label>
                                <input
                                  id={`jornada-fecha-${sede.id}`}
                                  type="date"
                                  required
                                  value={fechaJornada}
                                  onChange={(e) => setFechaJornada(e.target.value)}
                                  className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque tabular-nums"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`jornada-tipo-${sede.id}`}
                                  className="mb-1 block text-xs font-semibold text-bosque"
                                >
                                  Tipo de jornada
                                </label>
                                <select
                                  id={`jornada-tipo-${sede.id}`}
                                  value={tipoJornada}
                                  onChange={(e) => setTipoJornada(Number(e.target.value))}
                                  className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque"
                                >
                                  <option value={TipoJornadaNum.SabadoZonas}>
                                    Sábado · Zonas
                                  </option>
                                  <option value={TipoJornadaNum.DomingoLlaves}>
                                    Domingo · Llaves
                                  </option>
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor={`jornada-canchas-${sede.id}`}
                                  className="mb-1 block text-xs font-semibold text-bosque"
                                >
                                  Canchas disponibles (capacidad simultánea)
                                </label>
                                <input
                                  id={`jornada-canchas-${sede.id}`}
                                  type="number"
                                  min={1}
                                  max={50}
                                  required
                                  value={cantidadCanchas}
                                  onChange={(e) => setCantidadCanchas(e.target.value)}
                                  className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque tabular-nums"
                                />
                                <p className="mt-1 text-xs text-tinta-suave">
                                  Solo define cuántos partidos pueden empezar a la misma hora.
                                </p>
                              </div>

                              <div>
                                <label
                                  htmlFor={`jornada-inicio-${sede.id}`}
                                  className="mb-1 block text-xs font-semibold text-bosque"
                                >
                                  Hora inicio
                                </label>
                                <input
                                  id={`jornada-inicio-${sede.id}`}
                                  type="time"
                                  required
                                  value={horaInicio}
                                  onChange={(e) => setHoraInicio(e.target.value)}
                                  className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque tabular-nums"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`jornada-break-inicio-${sede.id}`}
                                  className="mb-1 block text-xs font-semibold text-bosque"
                                >
                                  Break inicio (opc.)
                                </label>
                                <input
                                  id={`jornada-break-inicio-${sede.id}`}
                                  type="time"
                                  value={horaInicioBreak}
                                  onChange={(e) => setHoraInicioBreak(e.target.value)}
                                  className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque tabular-nums"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`jornada-break-fin-${sede.id}`}
                                  className="mb-1 block text-xs font-semibold text-bosque"
                                >
                                  Break fin (opc.)
                                </label>
                                <input
                                  id={`jornada-break-fin-${sede.id}`}
                                  type="time"
                                  value={horaFinBreak}
                                  onChange={(e) => setHoraFinBreak(e.target.value)}
                                  className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque tabular-nums"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`jornada-turno-${sede.id}`}
                                  className="mb-1 block text-xs font-semibold text-bosque"
                                >
                                  Duración turno (min)
                                </label>
                                <input
                                  id={`jornada-turno-${sede.id}`}
                                  type="number"
                                  min={10}
                                  max={240}
                                  required
                                  value={duracionTurno}
                                  onChange={(e) => setDuracionTurno(e.target.value)}
                                  className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-base text-bosque tabular-nums"
                                />
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setDuracionTurno('40')}
                                    className={`rounded-lg border px-2 py-1 text-xs font-semibold cursor-pointer ${
                                      duracionTurno === '40'
                                        ? 'border-bosque bg-bosque text-lima'
                                        : 'border-borde bg-papel text-bosque hover:bg-arena'
                                    }`}
                                  >
                                    40 min (D1–D5)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDuracionTurno('60')}
                                    className={`rounded-lg border px-2 py-1 text-xs font-semibold cursor-pointer ${
                                      duracionTurno === '60'
                                        ? 'border-bosque bg-bosque text-lima'
                                        : 'border-borde bg-papel text-bosque hover:bg-arena'
                                    }`}
                                  >
                                    60 min (Competencia)
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="submit"
                                disabled={guardandoJornada}
                                className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-papel hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
                              >
                                {guardandoJornada ? 'Guardando...' : 'Guardar jornada'}
                              </button>
                            </div>
                          </form>
                        )}

                        {sede.jornadas.length === 0 ? (
                          <p className="text-xs text-tinta-suave">
                            Sin jornadas configuradas en esta sede.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {sede.jornadas.map((j) => (
                              <div
                                key={j.id}
                                className="flex items-start justify-between gap-2 rounded-xl border border-borde bg-crema p-3 text-xs"
                              >
                                <div className="space-y-1">
                                  <p className="flex items-center gap-1.5 font-bold text-bosque">
                                    <CalendarClock
                                      className="h-3.5 w-3.5 text-terracota"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {ETIQUETA_TIPO_JORNADA[
                                        j.tipoJornada as TipoJornada
                                      ] || j.tipoJornada}
                                    </span>
                                  </p>
                                  <p className="text-tinta-suave tabular-nums">
                                    {formatearFecha(j.fecha)} · Inicio{' '}
                                    {formatearHora(j.horaInicio)} · hasta{' '}
                                    {j.cantidadCanchas} en simultáneo · turnos de{' '}
                                    {j.duracionTurnoMinutos} min
                                  </p>
                                  {j.horaInicioBreak && j.horaFinBreak && (
                                    <p className="text-tinta-suave tabular-nums">
                                      Break: {formatearHora(j.horaInicioBreak)} –{' '}
                                      {formatearHora(j.horaFinBreak)}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                                        j.cerrada
                                          ? 'bg-bosque text-lima'
                                          : 'bg-saldado-suave text-saldado'
                                      }`}
                                    >
                                      {j.cerrada ? (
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

                                    {j.cerrada ? (
                                      <button
                                        type="button"
                                        onClick={() => void handleReabrirJornada(sede.id, j)}
                                        className="rounded-lg border border-borde bg-papel px-2.5 py-1 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
                                      >
                                        Reabrir jornada
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setJornadaACerrar({ sedeId: sede.id, jornada: j })
                                        }
                                        className="rounded-lg bg-bosque px-2.5 py-1 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer"
                                      >
                                        Cerrar jornada
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => abrirFormJornada(sede.id, j)}
                                  aria-label="Editar jornada"
                                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-borde bg-papel text-bosque hover:bg-arena cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB ZONAS */}
            {tab === 'zonas' && (
              <OrganizadorZonasTab etapaId={etapaId} categorias={etapa.categorias} />
            )}

            {/* TAB HORARIOS */}
            {tab === 'horarios' && (
              <OrganizadorHorariosTab
                key={tipoJornadaHorarios}
                etapaId={etapaId}
                categorias={etapa.categorias}
                sedes={sedes}
                tipoJornadaInicial={tipoJornadaHorarios}
                onIrASedes={() => setTab('sedes')}
              />
            )}

            {/* TAB LLAVES */}
            {tab === 'llaves' && (
              <OrganizadorLlavesTab
                etapaId={etapaId}
                categorias={etapa.categorias}
                onIrAHorariosDomingo={() => {
                  setTipoJornadaHorarios('DomingoLlaves')
                  setTab('horarios')
                }}
              />
            )}

            {/* TAB CAJA Y PAGOS */}
            {tab === 'caja' && resumen && (
              <div className="space-y-5">
                <section className="rounded-2xl bg-bosque p-5 text-papel space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold">
                      Resumen financiero de etapa
                    </h2>
                    <span className="rounded-full bg-bosque-suave px-3 py-1 text-xs font-semibold text-lima">
                      {resumen.escuelitas.length} escuelitas
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-bosque-suave pt-4 sm:grid-cols-5">
                    <div>
                      <p className="text-xs text-arena/80">Total a cobrar</p>
                      <p className="text-base font-bold tabular-nums">
                        {formatearArs(resumen.totalACobrar)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-arena/80">Efectivo</p>
                      <p className="text-base font-bold tabular-nums">
                        {formatearArs(resumen.pagadoEfectivo)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-arena/80">Transferencia</p>
                      <p className="text-base font-bold tabular-nums">
                        {formatearArs(resumen.pagadoTransferencia)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-arena/80">Total cobrado</p>
                      <p className="text-base font-bold text-lima tabular-nums">
                        {formatearArs(resumen.totalPagado)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-arena/80">
                        {resumen.saldoPendiente < 0 ? 'Saldo a favor' : 'Saldo pendiente'}
                      </p>
                      <p
                        className={`text-base font-bold tabular-nums ${
                          resumen.saldoPendiente < 0
                            ? 'text-lima'
                            : 'text-terracota-suave'
                        }`}
                      >
                        {formatearArs(Math.abs(resumen.saldoPendiente))}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="space-y-3">
                  <h3 className="font-display text-lg font-bold text-bosque">
                    Estado por escuelita
                  </h3>

                  {resumen.escuelitas.length === 0 ? (
                    <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
                      Todavía no hay escuelitas con inscripciones ni pagos en esta etapa.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {resumen.escuelitas.map((esc) => (
                        <article
                          key={esc.escuelitaId}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-borde bg-papel p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="text-base font-bold text-bosque">
                                {esc.escuelitaNombre}
                              </h4>
                              <p className="text-xs text-tinta-suave tabular-nums">
                                {esc.cantidadAlumnos} alumnos · Total{' '}
                                {formatearArs(esc.totalACobrar)}
                              </p>
                            </div>
                            <BadgeSaldo
                              totalACobrar={esc.totalACobrar}
                              saldoPendiente={esc.saldoPendiente}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-2 rounded-xl border border-borde bg-crema p-2.5 text-xs tabular-nums">
                            <div>
                              <span className="block text-tinta-suave">Efectivo</span>
                              <strong className="text-bosque">
                                {formatearArs(esc.pagadoEfectivo)}
                              </strong>
                            </div>
                            <div>
                              <span className="block text-tinta-suave">Transf.</span>
                              <strong className="text-bosque">
                                {formatearArs(esc.pagadoTransferencia)}
                              </strong>
                            </div>
                            <div>
                              <span className="block text-tinta-suave">
                                {esc.saldoPendiente < 0 ? 'A favor' : 'Pendiente'}
                              </span>
                              <strong
                                className={
                                  esc.saldoPendiente < 0 ? 'text-cancha' : 'text-peligro'
                                }
                              >
                                {formatearArs(Math.abs(esc.saldoPendiente))}
                              </strong>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setEscuelitaParaPago(esc)}
                            className="min-h-11 w-full rounded-xl bg-bosque px-4 py-2 text-xs font-bold text-lima transition hover:bg-bosque-suave cursor-pointer"
                          >
                            Registrar pago
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="font-display text-lg font-bold text-bosque">
                      Historial de pagos ({pagosFiltrados.length})
                    </h3>

                    <select
                      aria-label="Filtrar pagos por escuelita"
                      value={filtroEscuelitaCaja}
                      onChange={(e) => setFiltroEscuelitaCaja(e.target.value)}
                      className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-base text-bosque sm:w-64"
                    >
                      <option value="">Todas las escuelitas</option>
                      {resumen.escuelitas.map((esc) => (
                        <option key={esc.escuelitaId} value={esc.escuelitaId}>
                          {esc.escuelitaNombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  {pagosFiltrados.length === 0 ? (
                    <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
                      Sin pagos registrados todavía.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {pagosFiltrados.map((pago) => (
                        <li
                          key={pago.id}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-borde bg-papel p-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-bosque">
                                {pago.escuelitaNombre}
                              </span>
                              <span className="rounded-full bg-arena px-2.5 py-0.5 text-xs font-semibold text-bosque">
                                {pago.metodoPago}
                              </span>
                            </div>
                            <p className="text-xs text-tinta-suave tabular-nums">
                              {formatearFecha(pago.fechaPago)}
                              {pago.observacion ? ` · ${pago.observacion}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <strong className="text-base font-bold text-saldado tabular-nums">
                              {formatearArs(pago.monto)}
                            </strong>
                            <button
                              type="button"
                              onClick={() => setPagoAAnular(pago)}
                              className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-peligro/30 bg-peligro-suave px-3 py-1.5 text-xs font-bold text-peligro hover:bg-peligro hover:text-papel cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Anular</span>
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmarModal
        abierto={Boolean(estadoPendiente)}
        titulo="Cambiar estado de etapa"
        descripcion={
          estadoPendiente
            ? `¿Confirmás pasar la etapa a "${ETIQUETA_ESTADO_ETAPA[estadoPendiente]}"?`
            : ''
        }
        textoConfirmar="Cambiar estado"
        procesando={cambiandoEstado}
        onConfirmar={() => void confirmarCambioEstado()}
        onCancelar={() => setEstadoPendiente(null)}
      />

      <PinUnicoModal
        key={pinModal.pin || 'sin-pin'}
        abierto={pinModal.abierto}
        nombreSede={pinModal.nombreSede}
        pin={pinModal.pin}
        titulo={pinModal.titulo}
        urlPlanillero={
          pinModal.sedeId ? construirUrlPlanillero(pinModal.sedeId) : undefined
        }
        onCerrar={() => setPinModal((prev) => ({ ...prev, abierto: false }))}
      />

      <QrPlanilleroModal
        key={sedeQrModal?.id ?? 'sin-qr'}
        abierto={Boolean(sedeQrModal)}
        sedeId={sedeQrModal?.id || ''}
        nombreComplejo={sedeQrModal?.nombreComplejo || ''}
        etapaNombre={etapa?.nombre || ''}
        onCerrar={() => setSedeQrModal(null)}
      />

      <ConfirmarModal
        abierto={Boolean(jornadaACerrar)}
        titulo="Cerrar jornada de sede"
        descripcion={
          jornadaACerrar
            ? `¿Confirmás cerrar la jornada del ${formatearFecha(jornadaACerrar.jornada.fecha)}? Los planilleros de esta sede ya no podrán cargar ni modificar resultados.`
            : ''
        }
        textoConfirmar="Cerrar jornada"
        variante="bosque"
        procesando={procesandoJornadaEstado}
        onConfirmar={() => void confirmarCerrarJornada()}
        onCancelar={() => setJornadaACerrar(null)}
      />

      <ConfirmarModal
        abierto={Boolean(sedeARotarPin)}
        titulo="Rotar PIN de planillero"
        descripcion={
          sedeARotarPin
            ? `¿Confirmás generar un nuevo PIN para ${sedeARotarPin.nombreComplejo}? El PIN anterior dejará de funcionar para los planilleros de esta sede.`
            : ''
        }
        textoConfirmar="Sí, generar nuevo PIN"
        variante="bosque"
        procesando={rotandoPin}
        onConfirmar={() => void confirmarRotarPin()}
        onCancelar={() => setSedeARotarPin(null)}
      />

      <PagoMixtoModal
        key={escuelitaParaPago?.escuelitaId ?? 'cerrado'}
        abierto={Boolean(escuelitaParaPago)}
        etapaId={etapaId}
        escuelita={escuelitaParaPago}
        onCerrar={() => setEscuelitaParaPago(null)}
        onPagoRegistrado={refrescarCaja}
      />

      <ConfirmarModal
        abierto={Boolean(pagoAAnular)}
        titulo="Anular pago"
        descripcion={
          pagoAAnular
            ? `¿Confirmás anular el pago de ${formatearArs(pagoAAnular.monto)} (${pagoAAnular.metodoPago}) de ${pagoAAnular.escuelitaNombre}?`
            : ''
        }
        textoConfirmar="Anular pago"
        variante="peligro"
        procesando={anulandoPago}
        onConfirmar={() => void confirmarAnulacionPago()}
        onCancelar={() => setPagoAAnular(null)}
      />
    </LayoutAppShell>
  )
}
