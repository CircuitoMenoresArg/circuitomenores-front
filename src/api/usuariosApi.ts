import { requestJson } from './clienteHttp'
import type {
  CambiarEstadoUsuarioDto,
  CrearUsuarioDto,
  ResetearPasswordUsuarioDto,
  UsuarioDto,
} from '../types/usuarioDto'

export function listarUsuarios(signal?: AbortSignal): Promise<UsuarioDto[]> {
  return requestJson<UsuarioDto[]>('/api/usuarios', { signal })
}

export function crearUsuario(dto: CrearUsuarioDto): Promise<UsuarioDto> {
  return requestJson<UsuarioDto>('/api/usuarios', {
    method: 'POST',
    body: dto,
  })
}

export function cambiarEstadoUsuario(
  usuarioId: string,
  dto: CambiarEstadoUsuarioDto,
): Promise<UsuarioDto> {
  return requestJson<UsuarioDto>(`/api/usuarios/${usuarioId}/estado`, {
    method: 'PATCH',
    body: dto,
  })
}

export function resetearPasswordUsuario(
  usuarioId: string,
  dto: ResetearPasswordUsuarioDto,
): Promise<void> {
  return requestJson<void>(`/api/usuarios/${usuarioId}/password`, {
    method: 'PATCH',
    body: dto,
  })
}
