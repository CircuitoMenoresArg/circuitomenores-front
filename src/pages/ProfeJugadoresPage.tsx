import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Pencil, Search, UserPlus } from 'lucide-react'
import { getCategorias } from '../api/categoriasApi'
import { listarEscuelitas } from '../api/escuelitasApi'
import { actualizarJugador, crearJugador, listarJugadores } from '../api/jugadoresApi'
import { useAuth } from '../auth/authContextBase'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { LayoutAppShell } from '../components/LayoutAppShell'
import { SkeletonListaTarjetas } from '../components/SkeletonBloques'
import { useToast } from '../components/toastContextBase'
import type { CategoriaDto } from '../types/categoriaDto'
import type { EscuelitaDto } from '../types/escuelitaDto'
import type { JugadorDto } from '../types/jugadorDto'
import { formatearFecha } from '../utils/formatoMoneda'

export function ProfeJugadoresPage() {
  const { usuario } = useAuth()
  const { mostrarToast } = useToast()
  const [misEscuelitas, setMisEscuelitas] = useState<EscuelitaDto[]>([])
  const [categorias, setCategorias] = useState<CategoriaDto[]>([])
  const [escuelitaId, setEscuelitaId] = useState('')
  const [jugadores, setJugadores] = useState<JugadorDto[]>([])
  const [buscar, setBuscar] = useState('')
  const [filtroCategoriaId, setFiltroCategoriaId] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [dni, setDni] = useState('')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [categoriaHabitualId, setCategoriaHabitualId] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function cargarInicial() {
      setCargando(true)
      setError(null)
      try {
        const [todas, listaCategorias] = await Promise.all([
          listarEscuelitas(controller.signal),
          getCategorias(controller.signal),
        ])
        setCategorias(listaCategorias.slice().sort((a, b) => a.orden - b.orden))
        const propias = todas.filter((e) => e.profesorId === usuario?.id)
        setMisEscuelitas(propias)
        if (propias.length > 0) {
          setEscuelitaId(propias[0].id)
        } else {
          setCargando(false)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
        setCargando(false)
      }
    }
    void cargarInicial()
    return () => controller.abort()
  }, [usuario?.id])

  const busquedaEsDni = /^\d+$/.test(buscar.trim())
  const buscarRemoto = busquedaEsDni ? '' : buscar.trim()

  useEffect(() => {
    if (!escuelitaId) return
    const controller = new AbortController()
    async function cargarJugadores() {
      setCargando(true)
      setError(null)
      try {
        const lista = await listarJugadores(
          {
            escuelitaId,
            buscar: buscarRemoto || undefined,
            categoriaId: filtroCategoriaId || undefined,
          },
          controller.signal,
        )
        setJugadores(lista)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      } finally {
        setCargando(false)
      }
    }
    void cargarJugadores()
    return () => controller.abort()
  }, [escuelitaId, buscarRemoto, filtroCategoriaId])

  const jugadoresVisibles = useMemo(() => {
    const q = buscar.trim()
    if (!busquedaEsDni || !q) return jugadores
    return jugadores.filter((j) => (j.dni ?? '').includes(q))
  }, [jugadores, buscar, busquedaEsDni])

  function limpiarFormulario() {
    setEditandoId(null)
    setNombre('')
    setApellido('')
    setDni('')
    setFechaNacimiento('')
    setCategoriaHabitualId('')
  }

  function iniciarEdicion(jugador: JugadorDto) {
    setEditandoId(jugador.id)
    setNombre(jugador.nombre)
    setApellido(jugador.apellido)
    setDni(jugador.dni ?? '')
    setFechaNacimiento(jugador.fechaNacimiento ?? '')
    setCategoriaHabitualId(jugador.categoriaHabitualId ?? '')
    setError(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!escuelitaId) return
    setError(null)

    if (!nombre.trim() || !apellido.trim()) {
      setError(new Error('Completá nombre y apellido del jugador.'))
      return
    }

    setGuardando(true)
    try {
      const payload = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        dni: dni.trim() ? dni.trim() : null,
        fechaNacimiento: fechaNacimiento ? fechaNacimiento : null,
        escuelitaId,
        categoriaHabitualId: categoriaHabitualId || null,
      }

      if (editandoId) {
        const actualizado = await actualizarJugador(editandoId, payload)
        setJugadores((prev) => {
          if (
            filtroCategoriaId &&
            actualizado.categoriaHabitualId !== filtroCategoriaId
          ) {
            return prev.filter((j) => j.id !== editandoId)
          }
          return prev.map((j) => (j.id === editandoId ? actualizado : j))
        })
        mostrarToast('Alumno actualizado correctamente')
      } else {
        const creado = await crearJugador(payload)
        if (!filtroCategoriaId || creado.categoriaHabitualId === filtroCategoriaId) {
          setJugadores((prev) => [creado, ...prev])
        }
        mostrarToast('Alumno agregado al padrón')
      }
      limpiarFormulario()
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <LayoutAppShell
      titulo="Mis Jugadores"
      subtitulo="Administrá la nómina de alumnos de tu escuelita."
    >
      <div className="space-y-6">
        {Boolean(error) && (
          <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
        )}

        {!cargando && misEscuelitas.length === 0 ? (
          <div className="rounded-2xl border border-borde bg-papel p-6 text-center space-y-2">
            <h2 className="font-display text-lg font-bold text-bosque">
              Sin escuelita asignada
            </h2>
            <p className="text-sm text-tinta-suave">
              Todavía no tenés una escuelita vinculada a tu usuario. Pedile al
              administrador que te asigne como profesor responsable.
            </p>
          </div>
        ) : (
          <>
            {misEscuelitas.length > 1 && (
              <div className="rounded-2xl border border-borde bg-papel p-4">
                <label
                  htmlFor="select-mi-escuelita"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Escuelita activa
                </label>
                <select
                  id="select-mi-escuelita"
                  value={escuelitaId}
                  onChange={(e) => setEscuelitaId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque sm:max-w-sm"
                >
                  {misEscuelitas.map((esc) => (
                    <option key={esc.id} value={esc.id}>
                      {esc.nombre} ({esc.localidad})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-bosque">
                  <UserPlus className="h-5 w-5 text-terracota" aria-hidden="true" />
                  {editandoId ? 'Editar jugador' : 'Nuevo jugador'}
                </h2>
                {editandoId && (
                  <button
                    type="button"
                    onClick={limpiarFormulario}
                    className="text-xs font-semibold text-tinta-suave underline cursor-pointer"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                <div>
                  <label
                    htmlFor="jugador-nombre"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Nombre
                  </label>
                  <input
                    id="jugador-nombre"
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Mateo"
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                  />
                </div>

                <div>
                  <label
                    htmlFor="jugador-apellido"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Apellido
                  </label>
                  <input
                    id="jugador-apellido"
                    type="text"
                    required
                    value={apellido}
                    onChange={(e) => setApellido(e.target.value)}
                    placeholder="Gómez"
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                  />
                </div>

                <div>
                  <label
                    htmlFor="jugador-dni"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    DNI
                  </label>
                  <input
                    id="jugador-dni"
                    type="text"
                    inputMode="numeric"
                    value={dni}
                    onChange={(e) => setDni(e.target.value)}
                    placeholder="48123456"
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
                  />
                </div>

                <div>
                  <label
                    htmlFor="jugador-fecha"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Fecha de nacimiento
                  </label>
                  <input
                    id="jugador-fecha"
                    type="date"
                    value={fechaNacimiento}
                    onChange={(e) => setFechaNacimiento(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque tabular-nums outline-none focus:border-bosque"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="jugador-categoria"
                    className="mb-1 block text-xs font-semibold text-bosque"
                  >
                    Categoría habitual (opcional)
                  </label>
                  <select
                    id="jugador-categoria"
                    value={categoriaHabitualId}
                    onChange={(e) => setCategoriaHabitualId(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                  >
                    <option value="">Sin categoría asignada</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={guardando}
                    className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-papel transition hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
                  >
                    {guardando
                      ? 'Guardando...'
                      : editandoId
                        ? 'Guardar cambios'
                        : 'Agregar jugador'}
                  </button>
                </div>
              </form>
            </section>

            <section className="space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-lg font-bold text-bosque">
                  Alumnos ({jugadoresVisibles.length})
                </h2>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <select
                    aria-label="Filtrar alumnos por categoría"
                    value={filtroCategoriaId}
                    onChange={(e) => setFiltroCategoriaId(e.target.value)}
                    className="min-h-11 rounded-xl border border-borde bg-papel px-3 text-sm font-semibold text-bosque outline-none focus:border-bosque"
                  >
                    <option value="">Todas las categorías</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>

                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-tinta-suave"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={buscar}
                      onChange={(e) => setBuscar(e.target.value)}
                      placeholder="Buscar por nombre o DNI..."
                      aria-label="Buscar jugadores"
                      className="min-h-11 w-full rounded-xl border border-borde bg-papel pr-3.5 pl-10 text-base text-bosque outline-none focus:border-bosque"
                    />
                  </div>
                </div>
              </div>

              {cargando ? (
                <SkeletonListaTarjetas cantidad={4} />
              ) : jugadoresVisibles.length === 0 ? (
                <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
                  No se encontraron alumnos en tu escuelita.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {jugadoresVisibles.map((j) => (
                    <article
                      key={j.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-borde bg-papel p-4"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-bold text-bosque">
                            {j.nombre} {j.apellido}
                          </h3>
                          {j.categoriaHabitualNombre ? (
                            <span className="inline-flex rounded-full bg-bosque px-2.5 py-0.5 text-xs font-bold text-lima">
                              {j.categoriaHabitualNombre}
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-arena px-2.5 py-0.5 text-xs font-semibold text-tinta-suave">
                              Sin categoría
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-tinta-suave tabular-nums">
                          {j.dni ? `DNI ${j.dni}` : 'DNI sin cargar'} ·{' '}
                          {j.fechaNacimiento
                            ? `Nac. ${formatearFecha(j.fechaNacimiento)}`
                            : 'Fecha sin cargar'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => iniciarEdicion(j)}
                        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3 py-1.5 text-xs font-semibold text-bosque hover:bg-arena cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </LayoutAppShell>
  )
}
