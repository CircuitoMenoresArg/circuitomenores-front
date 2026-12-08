import type { RolUsuario } from './comunDto'

export interface LoginRequestDto {
  email: string
  password: string
}

export interface UsuarioAutenticadoDto {
  id: string
  nombre: string
  email: string
  rol: RolUsuario | string
}

export interface LoginResponseDto {
  accessToken: string
  expiresAtUtc: string
  usuario: UsuarioAutenticadoDto
}

export interface CambiarMiPasswordDto {
  passwordActual: string
  nuevoPassword: string
}
