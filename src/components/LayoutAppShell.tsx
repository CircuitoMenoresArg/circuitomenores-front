import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Building2, CalendarDays, LogOut, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../auth/authContextBase'
import { LogoMarca } from './LogoMarca'

interface NavItem {
  to: string
  etiqueta: string
  icono: ReactNode
}

export function LayoutAppShell({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string
  subtitulo?: string
  children: ReactNode
}) {
  const { usuario, cerrarSesion } = useAuth()
  const navigate = useNavigate()

  const esSuperAdmin = usuario?.rol === 'SuperAdmin'

  const items: NavItem[] = esSuperAdmin
    ? [
        {
          to: '/admin/etapas',
          etiqueta: 'Etapas',
          icono: <CalendarDays className="h-5 w-5" aria-hidden="true" />,
        },
        {
          to: '/admin/escuelitas',
          etiqueta: 'Escuelitas',
          icono: <Building2 className="h-5 w-5" aria-hidden="true" />,
        },
        {
          to: '/admin/usuarios',
          etiqueta: 'Usuarios',
          icono: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
        },
      ]
    : [
        {
          to: '/profe/etapas',
          etiqueta: 'Etapas',
          icono: <CalendarDays className="h-5 w-5" aria-hidden="true" />,
        },
        {
          to: '/profe/jugadores',
          etiqueta: 'Mis Jugadores',
          icono: <Users className="h-5 w-5" aria-hidden="true" />,
        },
      ]

  function handleSalir() {
    cerrarSesion(false)
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-crema text-bosque md:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:justify-between bg-bosque text-crema border-r border-bosque-suave p-5">
        <div className="space-y-7">
          <div className="flex items-center gap-3">
            <LogoMarca size="md" />
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wider text-lima uppercase">
                Zona Sur
              </p>
              <p className="font-display text-base font-bold leading-tight text-papel">
                Circuito Pádel
              </p>
            </div>
          </div>

          <nav aria-label="Navegación principal" className="space-y-1.5">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-lima text-bosque'
                      : 'text-crema/90 hover:bg-bosque-suave hover:text-papel'
                  }`
                }
              >
                {item.icono}
                <span>{item.etiqueta}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-3 border-t border-bosque-suave pt-4">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-bosque-suave px-2.5 py-0.5 text-xs font-semibold text-lima">
              {usuario?.rol}
            </span>
            <p className="mt-1.5 truncate text-sm font-semibold text-papel">
              {usuario?.nombre}
            </p>
            <p className="truncate text-xs text-arena/80">{usuario?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSalir}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-bosque-suave bg-bosque-suave/60 px-3 py-2 text-sm font-semibold text-crema transition hover:bg-bosque-suave cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header Mobile */}
        <header className="sticky top-0 z-30 border-b border-borde bg-papel/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <LogoMarca size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-tinta-suave">
                  {usuario?.nombre} · {usuario?.rol}
                </p>
                <p className="truncate font-display text-base font-bold text-bosque">
                  Circuito Zona Sur
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSalir}
              aria-label="Cerrar sesión"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borde bg-crema px-3 py-2 text-xs font-semibold text-bosque hover:bg-arena cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-24 md:px-8 md:py-8">
          <div className="mb-6 border-b border-borde pb-4">
            <h1 className="font-display text-2xl font-bold tracking-tight text-bosque sm:text-3xl">
              {titulo}
            </h1>
            {subtitulo && (
              <p className="mt-1 text-sm text-tinta-suave">{subtitulo}</p>
            )}
          </div>

          {children}
        </main>
      </div>

      {/* Bottom Nav Mobile */}
      <nav
        aria-label="Menú inferior"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-borde bg-papel px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div
          className={`mx-auto grid max-w-md gap-1.5 ${
            items.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-lima-suave text-bosque'
                    : 'text-tinta-suave hover:bg-crema'
                }`
              }
            >
              {item.icono}
              <span className="truncate">{item.etiqueta}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
