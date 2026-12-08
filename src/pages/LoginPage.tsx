import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { useAuth } from '../auth/authContextBase'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { LogoMarca } from '../components/LogoMarca'

export function LoginPage() {
  const { usuario, cargando, sesionExpirada, iniciarSesion, limpiarAvisoExpiracion } =
    useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const mostrarAvisoExpirada =
    searchParams.get('motivo') === 'sesion-expirada' || sesionExpirada

  useEffect(() => {
    if (!cargando && usuario) {
      navigate(usuario.rol === 'SuperAdmin' ? '/admin/etapas' : '/profe/etapas', {
        replace: true,
      })
    }
  }, [cargando, usuario, navigate])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    limpiarAvisoExpiracion()

    if (!email.trim() || !password) {
      setError(new Error('Completá tu correo electrónico y contraseña.'))
      return
    }

    setEnviando(true)
    try {
      const autenticado = await iniciarSesion(email, password)
      navigate(autenticado.rol === 'SuperAdmin' ? '/admin/etapas' : '/profe/etapas', {
        replace: true,
      })
    } catch (err) {
      setError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-crema px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <LogoMarca size="lg" />
          <span className="mt-4 inline-flex items-center rounded-full bg-arena px-3 py-1 text-xs font-semibold text-bosque">
            Zona Sur · Gestión del Circuito
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-bosque">
            Circuito de Menores de Pádel
          </h1>
          <p className="mt-1.5 text-sm text-tinta-suave">
            Ingresá con tu cuenta de profesor, organizador o administrador.
          </p>
        </div>

        <div className="rounded-2xl border border-borde bg-papel p-6 shadow-xs">
          {mostrarAvisoExpirada && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-alerta/40 bg-alerta-suave px-3.5 py-2.5 text-sm font-medium text-alerta"
            >
              Tu sesión expiró. Volvé a iniciar sesión para continuar.
            </div>
          )}

          {Boolean(error) && (
            <div className="mb-4">
              <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold text-bosque"
              >
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="profe@escuelita.com"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none transition focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold text-bosque"
              >
                Contraseña
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none transition focus:border-bosque"
              />
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-bosque px-4 py-3 text-sm font-bold text-papel transition hover:bg-bosque-suave cursor-pointer disabled:opacity-60"
            >
              <LockKeyhole className="h-4 w-4 text-lima" aria-hidden="true" />
              <span>{enviando ? 'Ingresando...' : 'Ingresar al Circuito'}</span>
            </button>
          </form>
        </div>

        <div className="flex flex-col items-center gap-2 text-center">
          <Link
            to="/"
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-borde bg-papel px-4 py-2 text-xs font-bold text-bosque hover:bg-arena"
          >
            ← Ver torneo público en vivo
          </Link>
          <p className="text-xs text-tinta-suave">
            Lectura de alto contraste optimizada para uso en cancha.
          </p>
        </div>
      </div>
    </div>
  )
}
