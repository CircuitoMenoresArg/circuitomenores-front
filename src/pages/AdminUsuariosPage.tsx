import { useEffect, useState, type FormEvent } from 'react'
import { KeyRound, UserPlus } from 'lucide-react'
import {
  cambiarEstadoUsuario,
  crearUsuario,
  listarUsuarios,
  resetearPasswordUsuario,
} from '../api/usuariosApi'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { CambiarPasswordModal } from '../components/CambiarPasswordModal'
import { LayoutAppShell } from '../components/LayoutAppShell'
import { RolUsuarioNum } from '../types/comunDto'
import type { UsuarioDto } from '../types/usuarioDto'

export function AdminUsuariosPage() {
  const [usuarios, setUsuarios] = useState<UsuarioDto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<unknown>(null)

  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState<number>(RolUsuarioNum.Profesor)
  const [guardando, setGuardando] = useState(false)
  const [actualizandoId, setActualizandoId] = useState<string | null>(null)
  const [usuarioAResetear, setUsuarioAResetear] = useState<UsuarioDto | null>(null)
  const [mensajeOk, setMensajeOk] = useState<string | null>(null)

  async function cargarUsuarios() {
    setCargando(true)
    setError(null)
    try {
      const lista = await listarUsuarios()
      setUsuarios(lista)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void cargarUsuarios()
  }, [])

  async function handleCrear(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!nombre.trim() || !email.trim() || password.length < 8) {
      setError(
        new Error('Completá nombre, email válido y contraseña de al menos 8 caracteres.'),
      )
      return
    }

    setGuardando(true)
    try {
      const creado = await crearUsuario({
        nombre: nombre.trim(),
        email: email.trim(),
        password,
        rol,
      })
      setUsuarios((prev) => [creado, ...prev])
      setNombre('')
      setEmail('')
      setPassword('')
      setRol(RolUsuarioNum.Profesor)
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  async function handleToggleEstado(u: UsuarioDto) {
    setError(null)
    setActualizandoId(u.id)
    try {
      const actualizado = await cambiarEstadoUsuario(u.id, { activo: !u.activo })
      setUsuarios((prev) =>
        prev.map((item) => (item.id === u.id ? actualizado : item)),
      )
    } catch (err) {
      setError(err)
    } finally {
      setActualizandoId(null)
    }
  }

  return (
    <LayoutAppShell
      titulo="Usuarios del Circuito"
      subtitulo="Alta de profesores y activación o suspensión de accesos."
    >
      <div className="space-y-6">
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

        <section className="rounded-2xl border border-borde bg-papel p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-bosque">
            <UserPlus className="h-5 w-5 text-terracota" aria-hidden="true" />
            Nuevo usuario
          </h2>

          <form
            onSubmit={(e) => void handleCrear(e)}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="usuario-nombre"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Nombre completo
              </label>
              <input
                id="usuario-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Profe Martín López"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="usuario-email"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Correo electrónico
              </label>
              <input
                id="usuario-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="martin@padel.com"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="usuario-password"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Contraseña inicial (mín. 8 caracteres)
              </label>
              <input
                id="usuario-password"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="usuario-rol"
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Rol
              </label>
              <select
                id="usuario-rol"
                value={rol}
                onChange={(e) => setRol(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
              >
                <option value={RolUsuarioNum.Profesor}>Profesor</option>
                <option value={RolUsuarioNum.SuperAdmin}>SuperAdmin</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex justify-end pt-1">
              <button
                type="submit"
                disabled={guardando}
                className="min-h-11 w-full rounded-xl bg-bosque px-5 py-2.5 text-sm font-bold text-papel transition hover:bg-bosque-suave sm:w-auto cursor-pointer disabled:opacity-50"
              >
                {guardando ? 'Creando...' : 'Crear usuario'}
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-bosque">
              Listado ({usuarios.length})
            </h2>
          </div>

          {cargando ? (
            <p className="text-sm text-tinta-suave">Cargando usuarios...</p>
          ) : usuarios.length === 0 ? (
            <div className="rounded-xl border border-borde bg-papel p-6 text-center text-sm text-tinta-suave">
              Todavía no hay usuarios registrados.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {usuarios.map((u) => (
                <article
                  key={u.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-borde bg-papel p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-bosque">
                        {u.nombre}
                      </h3>
                      <p className="truncate text-xs text-tinta-suave">{u.email}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded-full bg-arena px-2.5 py-0.5 text-xs font-semibold text-bosque">
                        {u.rol}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.activo
                            ? 'bg-saldado-suave text-saldado'
                            : 'bg-peligro-suave text-peligro'
                        }`}
                      >
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 border-t border-borde pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMensajeOk(null)
                        setUsuarioAResetear(u)
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3.5 py-1.5 text-xs font-bold text-bosque transition hover:bg-arena cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Resetear clave</span>
                    </button>
                    <button
                      type="button"
                      disabled={actualizandoId === u.id}
                      onClick={() => void handleToggleEstado(u)}
                      className={`min-h-10 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                        u.activo
                          ? 'border border-peligro/30 bg-peligro-suave text-peligro hover:bg-peligro hover:text-papel'
                          : 'bg-lima text-bosque hover:bg-lima-brillo'
                      }`}
                    >
                      {actualizandoId === u.id
                        ? 'Actualizando...'
                        : u.activo
                          ? 'Desactivar'
                          : 'Activar'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <CambiarPasswordModal
        abierto={Boolean(usuarioAResetear)}
        titulo={
          usuarioAResetear
            ? `Resetear clave · ${usuarioAResetear.nombre}`
            : 'Resetear clave'
        }
        subtitulo={usuarioAResetear?.email}
        requierePasswordActual={false}
        textoConfirmar="Guardar nueva clave"
        onGuardar={async ({ nuevoPassword }) => {
          if (!usuarioAResetear) return
          await resetearPasswordUsuario(usuarioAResetear.id, { nuevoPassword })
          const nombreReset = usuarioAResetear.nombre
          setUsuarioAResetear(null)
          setMensajeOk(`Contraseña reseteada correctamente para ${nombreReset}.`)
        }}
        onCerrar={() => setUsuarioAResetear(null)}
      />
    </LayoutAppShell>
  )
}
