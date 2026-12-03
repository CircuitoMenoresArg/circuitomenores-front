import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, Eye, EyeOff, SlidersHorizontal } from 'lucide-react'
import {
  cambiarOrganizadorEtapa,
  cambiarPublicacionEtapa,
  crearEtapa,
  listarEtapas,
} from '../api/etapasApi'
import { listarUsuarios } from '../api/usuariosApi'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { BadgeEstadoEtapa } from '../components/EstadoBadge'
import { LayoutAppShell } from '../components/LayoutAppShell'
import type { EtapaResumenDto } from '../types/etapaDto'
import type { UsuarioDto } from '../types/usuarioDto'
import { formatearArs } from '../utils/formatoMoneda'

export function AdminEtapasPage() {
  const [etapas, setEtapas] = useState<EtapaResumenDto[]>([])
  const [usuarios, setUsuarios] = useState<UsuarioDto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)

  const [nombre, setNombre] = useState('')
  const [anio, setAnio] = useState(String(new Date().getFullYear()))
  const [numeroEtapa, setNumeroEtapa] = useState('1')
  const [organizadorId, setOrganizadorId] = useState('')
  const [precioEscuelita, setPrecioEscuelita] = useState('12000')
  const [precioCompetencia, setPrecioCompetencia] = useState('15000')
  const [guardando, setGuardando] = useState(false)
  const [procesandoId, setProcesandoId] = useState<string | null>(null)

  async function cargarDatos() {
    setCargando(true)
    setError(null)
    try {
      const [listaEtapas, listaUsuarios] = await Promise.all([
        listarEtapas(),
        listarUsuarios(),
      ])
      setEtapas(listaEtapas)
      const activos = listaUsuarios.filter((u) => u.activo)
      setUsuarios(activos)
      if (!organizadorId && activos.length > 0) {
        const primerProfe = activos.find((u) => u.rol === 'Profesor') || activos[0]
        setOrganizadorId(primerProfe.id)
      }
      if (listaEtapas.length > 0) {
        const maxNumero = Math.max(...listaEtapas.map((e) => e.numeroEtapa))
        setNumeroEtapa(String(maxNumero + 1))
      }
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargarDatos()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleCrear(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const anioNum = Number(anio)
    const nroNum = Number(numeroEtapa)
    const pEsc = Number(precioEscuelita)
    const pComp = Number(precioCompetencia)

    if (!nombre.trim() || !organizadorId) {
      setError(new Error('Completá el nombre de la etapa y seleccioná un organizador.'))
      return
    }
    if (!Number.isInteger(anioNum) || anioNum < 2020 || anioNum > 2100) {
      setError(new Error('Ingresá un año válido entre 2020 y 2100.'))
      return
    }
    if (!Number.isInteger(nroNum) || nroNum < 1 || nroNum > 1000) {
      setError(new Error('El número de etapa debe estar entre 1 y 1000.'))
      return
    }
    if (!Number.isFinite(pEsc) || pEsc < 0 || !Number.isFinite(pComp) || pComp < 0) {
      setError(new Error('Los precios deben ser mayores o iguales a 0.'))
      return
    }

    setGuardando(true)
    try {
      const creada = await crearEtapa({
        nombre: nombre.trim(),
        anio: anioNum,
        numeroEtapa: nroNum,
        organizadorId,
        precioEscuelita: pEsc,
        precioCompetencia: pComp,
      })
      setEtapas((prev) => [creada, ...prev])
      setNombre('')
      setNumeroEtapa(String(nroNum + 1))
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  async function handleCambiarPublicacion(etapa: EtapaResumenDto) {
    setError(null)
    setProcesandoId(etapa.id)
    try {
      const actualizada = await cambiarPublicacionEtapa(etapa.id, {
        publicada: !etapa.publicada,
      })
      setEtapas((prev) =>
        prev.map((item) => (item.id === etapa.id ? actualizada : item)),
      )
    } catch (err) {
      setError(err)
    } finally {
      setProcesandoId(null)
    }
  }

  async function handleCambiarOrganizador(etapaId: string, nuevoOrganizadorId: string) {
    if (!nuevoOrganizadorId) return
    setError(null)
    setProcesandoId(etapaId)
    try {
      const actualizada = await cambiarOrganizadorEtapa(etapaId, {
        organizadorId: nuevoOrganizadorId,
      })
      setEtapas((prev) =>
        prev.map((item) => (item.id === etapaId ? actualizada : item)),
      )
    } catch (err) {
      setError(err)
    } finally {
      setProcesandoId(null)
    }
  }

  return (
    <LayoutAppShell
      titulo="Etapas del Circuito"
      subtitulo="Creá fechas, asigná organizadores y controlá su publicación."
    >
      <div className="space-y-6">
        {Boolean(error) && (
          <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
        )}

        <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-bosque">
            <CalendarPlus className="h-5 w-5 text-terracota" aria-hidden="true" />
            Nueva etapa
          </h2>

          <form
            onSubmit={(e) => void handleCrear(e)}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="etapa-nombre"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Nombre de la etapa / sede principal
              </label>
              <input
                id="etapa-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Etapa 1 · Club El Bosquecito"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="etapa-anio"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Año
              </label>
              <input
                id="etapa-anio"
                type="number"
                min={2020}
                max={2100}
                required
                value={anio}
                onChange={(e) => setAnio(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="etapa-numero"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Número de etapa
              </label>
              <input
                id="etapa-numero"
                type="number"
                min={1}
                max={1000}
                required
                value={numeroEtapa}
                onChange={(e) => setNumeroEtapa(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="etapa-organizador"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Organizador responsable
              </label>
              <select
                id="etapa-organizador"
                required
                value={organizadorId}
                onChange={(e) => setOrganizadorId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              >
                <option value="">Seleccioná organizador...</option>
                {usuarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre} ({u.rol})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="etapa-precio-escuelita"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Arancel Escuelita (ARS)
              </label>
              <input
                id="etapa-precio-escuelita"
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
                htmlFor="etapa-precio-competencia"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Arancel Competencia (ARS)
              </label>
              <input
                id="etapa-precio-competencia"
                type="number"
                min={0}
                required
                value={precioCompetencia}
                onChange={(e) => setPrecioCompetencia(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-1">
              <button
                type="submit"
                disabled={guardando}
                className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-papel transition hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
              >
                {guardando ? 'Creando...' : 'Crear etapa'}
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-bosque">
            Etapas creadas ({etapas.length})
          </h2>

          {cargando ? (
            <p className="text-sm text-tinta-suave">Cargando etapas...</p>
          ) : etapas.length === 0 ? (
            <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
              Todavía no hay etapas creadas.
            </div>
          ) : (
            <div className="space-y-3">
              {etapas.map((etapa) => (
                <article
                  key={etapa.id}
                  className="rounded-2xl border border-borde bg-papel p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-bosque px-2 py-0.5 text-xs font-bold text-lima tabular-nums">
                          #{etapa.numeroEtapa} · {etapa.anio}
                        </span>
                        <BadgeEstadoEtapa estado={etapa.estado} />
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            etapa.publicada
                              ? 'bg-saldado-suave text-saldado'
                              : 'bg-arena text-tinta-suave'
                          }`}
                        >
                          {etapa.publicada ? 'Publicada' : 'Oculta'}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-bosque">
                        {etapa.nombre}
                      </h3>
                      <p className="text-xs text-tinta-suave tabular-nums">
                        Escuelita {formatearArs(etapa.precioEscuelita)} · Competencia{' '}
                        {formatearArs(etapa.precioCompetencia)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={procesandoId === etapa.id}
                        onClick={() => void handleCambiarPublicacion(etapa)}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                          etapa.publicada
                            ? 'border-borde bg-crema text-bosque hover:bg-arena'
                            : 'border-bosque bg-lima text-bosque hover:bg-lima-brillo'
                        }`}
                      >
                        {etapa.publicada ? (
                          <>
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                            <span>Despublicar</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            <span>Publicar</span>
                          </>
                        )}
                      </button>

                      <Link
                        to={`/organizador/etapas/${etapa.id}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-bosque px-4 py-2 text-xs font-bold text-lima transition hover:bg-bosque-suave"
                      >
                        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                        <span>Organizar</span>
                      </Link>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-borde pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <label
                      htmlFor={`org-${etapa.id}`}
                      className="text-xs font-semibold text-tinta-suave"
                    >
                      Organizador asignado:
                    </label>
                    <select
                      id={`org-${etapa.id}`}
                      value={etapa.organizadorId}
                      disabled={procesandoId === etapa.id}
                      onChange={(e) =>
                        void handleCambiarOrganizador(etapa.id, e.target.value)
                      }
                      className="min-h-11 rounded-xl border border-borde bg-crema px-3 text-base text-bosque outline-none focus:border-bosque sm:w-72"
                    >
                      {usuarios.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.nombre} ({u.rol})
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </LayoutAppShell>
  )
}
