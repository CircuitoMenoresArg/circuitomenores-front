import { requestJson } from './clienteHttp'
import type {
  CambiarMiPasswordDto,
  LoginRequestDto,
  LoginResponseDto,
  UsuarioAutenticadoDto,
} from '../types/authDto'

export function login(dto: LoginRequestDto, signal?: AbortSignal): Promise<LoginResponseDto> {
  return requestJson<LoginResponseDto>('/api/auth/login', {
    method: 'POST',
    body: dto,
    signal,
    sinAuth: true,
    ignorar401Global: true,
  })
}

export function getMe(signal?: AbortSignal): Promise<UsuarioAutenticadoDto> {
  return requestJson<UsuarioAutenticadoDto>('/api/auth/me', {
    signal,
    ignorar401Global: true,
  })
}

export function cambiarMiPassword(dto: CambiarMiPasswordDto): Promise<void> {
  return requestJson<void>('/api/auth/password', {
    method: 'PATCH',
    body: dto,
    ignorar401Global: true,
  })
}
