import type { RolUsuario } from './comunDto'

export interface UsuarioDto {
  id: string
  nombre: string
  email: string
  rol: RolUsuario | string
  activo: boolean
  createdAtUtc: string
}

export interface CrearUsuarioDto {
  nombre: string
  email: string
  password: string
  rol: number
}

export interface CambiarEstadoUsuarioDto {
  activo: boolean
}

export interface ResetearPasswordUsuarioDto {
  nuevoPassword: string
}
