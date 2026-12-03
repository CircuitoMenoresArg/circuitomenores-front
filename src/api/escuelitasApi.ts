import { requestJson } from './clienteHttp'
import type { EscuelitaDto, GuardarEscuelitaDto } from '../types/escuelitaDto'

export function listarEscuelitas(signal?: AbortSignal): Promise<EscuelitaDto[]> {
  return requestJson<EscuelitaDto[]>('/api/escuelitas', { signal })
}

export function crearEscuelita(dto: GuardarEscuelitaDto): Promise<EscuelitaDto> {
  return requestJson<EscuelitaDto>('/api/escuelitas', {
    method: 'POST',
    body: dto,
  })
}

export function actualizarEscuelita(
  escuelitaId: string,
  dto: GuardarEscuelitaDto,
): Promise<EscuelitaDto> {
  return requestJson<EscuelitaDto>(`/api/escuelitas/${escuelitaId}`, {
    method: 'PUT',
    body: dto,
  })
}
