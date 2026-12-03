import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Receipt, SlidersHorizontal, Users } from 'lucide-react'
import { listarEtapas } from '../api/etapasApi'
import { useAuth } from '../auth/authContextBase'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { BadgeEstadoEtapa } from '../components/EstadoBadge'
import { LayoutAppShell, type MenuContextualSeccion } from '../components/LayoutAppShell'
import type { EtapaResumenDto } from '../types/etapaDto'
import { formatearArs } from '../utils/formatoMoneda'

export function ProfeEtapasPage() {
  const { usuario } = useAuth()
  const [etapas, setEtapas] = useState<EtapaResumenDto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)

  async function cargarEtapas() {
    setCargando(true)
    setError(null)
    try {
      const lista = await listarEtapas()
      setEtapas(lista)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargarEtapas()
  }, [])

  const menuContextual = useMemo<MenuContextualSeccion | undefined>(() => {
    const organizadas = etapas.filter((e) => e.organizadorId === usuario?.id)
    if (organizadas.length === 0) return undefined

    return {
      titulo: 'Etapas que organizás',
      items: organizadas.map((e) => ({
        id: e.id,
        etiqueta: e.nombre,
        icono: <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />,
        to: `/organizador/etapas/${e.id}`,
      })),
    }
  }, [etapas, usuario?.id])

  return (
    <LayoutAppShell
      titulo="Etapas del Circuito"
      subtitulo="Inscribí tus parejas, consultá tu estado de cuenta y gestioná las etapas que organizás."
      menuContextual={menuContextual}
    >
      <div className="space-y-4">
        {Boolean(error) && (
          <AlertaErrorBanner
            error={error}
            onReintentar={() => void cargarEtapas()}
          />
        )}

        {cargando ? (
          <p className="text-sm text-tinta-suave">Cargando etapas...</p>
        ) : etapas.length === 0 ? (
          <div className="rounded-2xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
            Todavía no hay etapas publicadas para vos.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {etapas.map((etapa) => {
              const soyOrganizador = etapa.organizadorId === usuario?.id

              return (
                <article
                  key={etapa.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-borde bg-papel"
                >
                  <div className="bg-bosque p-4 text-papel space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-lima tabular-nums">
                        Etapa {etapa.numeroEtapa} · {etapa.anio}
                      </span>
                      {soyOrganizador && (
                        <span className="rounded-full bg-lima px-2.5 py-0.5 text-xs font-bold text-bosque">
                          Organizador
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-xl font-bold leading-snug">
                      {etapa.nombre}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2">
                      <BadgeEstadoEtapa estado={etapa.estado} />
                      <span className="rounded-full bg-bosque-suave px-2.5 py-0.5 text-xs text-crema tabular-nums">
                        Escuelita {formatearArs(etapa.precioEscuelita)} · Comp.{' '}
                        {formatearArs(etapa.precioCompetencia)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 p-4">
                    <p className="text-xs text-tinta-suave">
                      Organiza: <strong className="text-bosque">{etapa.organizadorNombre}</strong>
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/profe/etapas/${etapa.id}/inscripcion`}
                        className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-bosque px-3.5 py-2 text-xs font-bold text-papel transition hover:bg-bosque-suave"
                      >
                        <Users className="h-4 w-4 text-lima" aria-hidden="true" />
                        <span>Inscripción</span>
                      </Link>

                      <Link
                        to={`/profe/etapas/${etapa.id}/cuenta`}
                        className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-2 text-xs font-bold text-bosque transition hover:bg-arena"
                      >
                        <Receipt className="h-4 w-4" aria-hidden="true" />
                        <span>Mi cuenta</span>
                      </Link>

                      {soyOrganizador && (
                        <Link
                          to={`/organizador/etapas/${etapa.id}`}
                          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-lima px-3.5 py-2 text-xs font-bold text-bosque transition hover:bg-lima-brillo"
                        >
                          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                          <span>Organizar etapa</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </LayoutAppShell>
  )
}
