import { useEffect, useState, type FormEvent } from 'react'
import { Building2, Pencil } from 'lucide-react'
import {
  actualizarEscuelita,
  crearEscuelita,
  listarEscuelitas,
} from '../api/escuelitasApi'
import { listarUsuarios } from '../api/usuariosApi'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { LayoutAppShell } from '../components/LayoutAppShell'
import type { EscuelitaDto } from '../types/escuelitaDto'
import type { UsuarioDto } from '../types/usuarioDto'

export function AdminEscuelitasPage() {
  const [escuelitas, setEscuelitas] = useState<EscuelitaDto[]>([])
  const [profesores, setProfesores] = useState<UsuarioDto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [nombre, setNombre] = useState('')
  const [localidad, setLocalidad] = useState('')
  const [profesorId, setProfesorId] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function cargarDatos() {
    setCargando(true)
    setError(null)
    try {
      const [listaEscuelitas, listaUsuarios] = await Promise.all([
        listarEscuelitas(),
        listarUsuarios(),
      ])
      setEscuelitas(listaEscuelitas)
      const activos = listaUsuarios.filter((u) => u.activo)
      setProfesores(activos)
      if (!profesorId && activos.length > 0) {
        const primerProfe = activos.find((u) => u.rol === 'Profesor') || activos[0]
        setProfesorId(primerProfe.id)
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

  function limpiarFormulario() {
    setEditandoId(null)
    setNombre('')
    setLocalidad('')
    if (profesores.length > 0) {
      const primerProfe = profesores.find((u) => u.rol === 'Profesor') || profesores[0]
      setProfesorId(primerProfe.id)
    }
  }

  function iniciarEdicion(esc: EscuelitaDto) {
    setEditandoId(esc.id)
    setNombre(esc.nombre)
    setLocalidad(esc.localidad)
    setProfesorId(esc.profesorId)
    setError(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!nombre.trim() || !localidad.trim() || !profesorId) {
      setError(new Error('Completá nombre, localidad y profesor responsable.'))
      return
    }

    setGuardando(true)
    try {
      const payload = {
        nombre: nombre.trim(),
        localidad: localidad.trim(),
        profesorId,
      }

      if (editandoId) {
        const actualizada = await actualizarEscuelita(editandoId, payload)
        setEscuelitas((prev) =>
          prev.map((item) => (item.id === editandoId ? actualizada : item)),
        )
      } else {
        const creada = await crearEscuelita(payload)
        setEscuelitas((prev) => [creada, ...prev])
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
      titulo="Escuelitas del Circuito"
      subtitulo="Alta y edición de escuelitas con su profesor responsable."
    >
      <div className="space-y-6">
        {Boolean(error) && (
          <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
        )}

        <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-bosque">
              <Building2 className="h-5 w-5 text-terracota" aria-hidden="true" />
              {editandoId ? 'Editar escuelita' : 'Nueva escuelita'}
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
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <div>
              <label
                htmlFor="escuelita-nombre"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Nombre de la escuelita
              </label>
              <input
                id="escuelita-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Club El Bosquecito"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="escuelita-localidad"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Localidad
              </label>
              <input
                id="escuelita-localidad"
                type="text"
                required
                value={localidad}
                onChange={(e) => setLocalidad(e.target.value)}
                placeholder="Lomas de Zamora"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="escuelita-profesor"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Profesor responsable
              </label>
              <select
                id="escuelita-profesor"
                required
                value={profesorId}
                onChange={(e) => setProfesorId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              >
                <option value="">Seleccioná un profesor...</option>
                {profesores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} ({p.rol})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 flex justify-end pt-1">
              <button
                type="submit"
                disabled={guardando}
                className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-papel transition hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
              >
                {guardando
                  ? 'Guardando...'
                  : editandoId
                    ? 'Guardar cambios'
                    : 'Crear escuelita'}
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-bosque">
            Escuelitas registradas ({escuelitas.length})
          </h2>

          {cargando ? (
            <p className="text-sm text-tinta-suave">Cargando escuelitas...</p>
          ) : escuelitas.length === 0 ? (
            <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
              Todavía no hay escuelitas cargadas.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {escuelitas.map((esc) => (
                <article
                  key={esc.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-borde bg-papel p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <h3 className="truncate text-base font-bold text-bosque">
                      {esc.nombre}
                    </h3>
                    <p className="text-xs font-medium text-tinta-suave">
                      {esc.localidad}
                    </p>
                    <p className="text-xs text-bosque">
                      Profe: <strong>{esc.profesorNombre}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => iniciarEdicion(esc)}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3 py-1.5 text-xs font-semibold text-bosque transition hover:bg-arena cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Editar</span>
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </LayoutAppShell>
  )
}
