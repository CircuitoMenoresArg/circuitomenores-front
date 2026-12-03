import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import type { RolUsuario } from '../types/comunDto'
import { useAuth } from './authContextBase'

interface RutaProtegidaProps {
  children: ReactNode
  rolesPermitidos?: RolUsuario[]
}

export function RutaProtegida({ children, rolesPermitidos }: RutaProtegidaProps) {
  const { usuario, cargando, sesionExpirada } = useAuth()

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-crema px-4">
        <div className="rounded-2xl border border-borde bg-papel px-6 py-5 text-center">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-bosque border-t-lima" />
          <p className="text-sm font-medium text-bosque">Verificando sesión...</p>
        </div>
      </div>
    )
  }

  if (!usuario) {
    const destino = sesionExpirada ? '/login?motivo=sesion-expirada' : '/login'
    return <Navigate to={destino} replace />
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol as RolUsuario)) {
    const inicioPorRol = usuario.rol === 'SuperAdmin' ? '/admin/etapas' : '/profe/etapas'
    return <Navigate to={inicioPorRol} replace />
  }

  return <>{children}</>
}
