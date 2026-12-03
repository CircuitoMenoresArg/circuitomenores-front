import { createContext, useContext } from 'react'
import type { UsuarioAutenticadoDto } from '../types/authDto'

export interface AuthContextValue {
  usuario: UsuarioAutenticadoDto | null
  token: string | null
  cargando: boolean
  sesionExpirada: boolean
  iniciarSesion: (email: string, password: string) => Promise<UsuarioAutenticadoDto>
  cerrarSesion: (motivoExpirada?: boolean) => void
  limpiarAvisoExpiracion: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return ctx
}
