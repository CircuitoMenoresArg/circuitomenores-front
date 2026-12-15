import { requestJson } from './clienteHttp'
import type { GuardarJugadorDto, JugadorDto } from '../types/jugadorDto'

export interface FiltrosJugadores {
  escuelitaId?: string
  buscar?: string
  categoriaId?: string
}

export function listarJugadores(
  filtros: FiltrosJugadores = {},
  signal?: AbortSignal,
): Promise<JugadorDto[]> {
  const params = new URLSearchParams()
  if (filtros.escuelitaId) {
    params.set('escuelitaId', filtros.escuelitaId)
  }
  if (filtros.buscar && filtros.buscar.trim()) {
    params.set('buscar', filtros.buscar.trim())
  }
  if (filtros.categoriaId) {
    params.set('categoriaId', filtros.categoriaId)
  }
  const qs = params.toString()
  return requestJson<JugadorDto[]>(`/api/jugadores${qs ? `?${qs}` : ''}`, { signal })
}

export function crearJugador(dto: GuardarJugadorDto): Promise<JugadorDto> {
  return requestJson<JugadorDto>('/api/jugadores', {
    method: 'POST',
    body: dto,
  })
}

export function actualizarJugador(
  jugadorId: string,
  dto: GuardarJugadorDto,
): Promise<JugadorDto> {
  return requestJson<JugadorDto>(`/api/jugadores/${jugadorId}`, {
    method: 'PUT',
    body: dto,
  })
}
