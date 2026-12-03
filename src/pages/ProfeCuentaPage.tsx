import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Receipt, SlidersHorizontal, Users } from 'lucide-react'
import { obtenerEtapaDetalle } from '../api/etapasApi'
import { obtenerMiEstadoCuenta } from '../api/finanzasApi'
import { useAuth } from '../auth/authContextBase'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { BadgeSaldo } from '../components/EstadoBadge'
import { LayoutAppShell, type MenuContextualSeccion } from '../components/LayoutAppShell'
import type { EtapaDetalleDto } from '../types/etapaDto'
import type { EstadoCuentaEscuelitaDto } from '../types/finanzasDto'
import { formatearArs, formatearFecha } from '../utils/formatoMoneda'

export function ProfeCuentaPage() {
  const { etapaId = '' } = useParams()
  const { usuario } = useAuth()
  const [etapa, setEtapa] = useState<EtapaDetalleDto | null>(null)
  const [cuentas, setCuentas] = useState<EstadoCuentaEscuelitaDto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)

  async function cargar() {
    if (!etapaId) return
    setCargando(true)
    setError(null)
    try {
      const [detalle, estados] = await Promise.all([
        obtenerEtapaDetalle(etapaId),
        obtenerMiEstadoCuenta(etapaId),
      ])
      setEtapa(detalle)
      setCuentas(estados)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapaId])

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
      titulo={etapa ? `Estado de cuenta · ${etapa.nombre}` : 'Estado de cuenta'}
      subtitulo="Detalle de aranceles por jugador inscripto y pagos registrados."
      menuContextual={menuContextual}
    >
      <div className="space-y-5">
        <div>
          <Link
            to="/profe/etapas"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-papel px-3 py-1.5 text-xs font-semibold text-bosque hover:bg-arena"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a etapas</span>
          </Link>
        </div>

        {Boolean(error) && (
          <AlertaErrorBanner error={error} onReintentar={() => void cargar()} />
        )}

        {cargando ? (
          <p className="text-sm text-tinta-suave">Cargando estado de cuenta...</p>
        ) : cuentas.length === 0 ? (
          <div className="rounded-2xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
            No tenés escuelitas con movimientos en esta etapa.
          </div>
        ) : (
          <div className="space-y-6">
            {cuentas.map((cuenta) => (
              <section
                key={cuenta.escuelitaId}
                className="space-y-4 rounded-2xl border border-borde bg-papel p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-bosque">
                      {cuenta.escuelitaNombre}
                    </h2>
                    <p className="text-xs text-tinta-suave tabular-nums">
                      {cuenta.cantidadAlumnos} alumnos inscriptos
                    </p>
                  </div>
                  <BadgeSaldo
                    totalACobrar={cuenta.totalACobrar}
                    saldoPendiente={cuenta.saldoPendiente}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-2xl bg-bosque p-4 text-papel sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-arena/80">Total a cobrar</p>
                    <p className="mt-0.5 text-lg font-bold tabular-nums">
                      {formatearArs(cuenta.totalACobrar)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-arena/80">Total pagado</p>
                    <p className="mt-0.5 text-lg font-bold text-lima tabular-nums">
                      {formatearArs(cuenta.totalPagado)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-arena/80">
                      {cuenta.saldoPendiente < 0 ? 'Saldo a favor' : 'Saldo pendiente'}
                    </p>
                    <p
                      className={`mt-0.5 text-lg font-bold tabular-nums ${
                        cuenta.saldoPendiente < 0
                          ? 'text-lima'
                          : 'text-terracota-suave'
                      }`}
                    >
                      {formatearArs(Math.abs(cuenta.saldoPendiente))}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-bosque">
                      Alumnos inscriptos ({cuenta.alumnos.length})
                    </h3>
                    {cuenta.alumnos.length === 0 ? (
                      <p className="rounded-xl border border-borde bg-crema p-3 text-xs text-tinta-suave">
                        Sin alumnos inscriptos en esta etapa.
                      </p>
                    ) : (
                      <ul className="divide-y divide-borde rounded-xl border border-borde bg-crema">
                        {cuenta.alumnos.map((al) => (
                          <li
                            key={`${al.jugadorId}-${al.categoriaNombre}`}
                            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-bold text-bosque">{al.jugadorNombre}</p>
                              <p className="text-tinta-suave">{al.categoriaNombre}</p>
                            </div>
                            <span className="font-bold text-bosque tabular-nums">
                              {formatearArs(al.arancel)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-bosque">
                      Pagos registrados ({cuenta.pagos.length})
                    </h3>
                    {cuenta.pagos.length === 0 ? (
                      <p className="rounded-xl border border-borde bg-crema p-3 text-xs text-tinta-suave">
                        Todavía no hay pagos imputados.
                      </p>
                    ) : (
                      <ul className="divide-y divide-borde rounded-xl border border-borde bg-crema">
                        {cuenta.pagos.map((pago) => (
                          <li
                            key={pago.id}
                            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-bold text-bosque">
                                {pago.metodoPago} · {formatearFecha(pago.fechaPago)}
                              </p>
                              {pago.observacion && (
                                <p className="text-tinta-suave">{pago.observacion}</p>
                              )}
                            </div>
                            <span className="font-bold text-saldado tabular-nums">
                              {formatearArs(pago.monto)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </LayoutAppShell>
  )
}
