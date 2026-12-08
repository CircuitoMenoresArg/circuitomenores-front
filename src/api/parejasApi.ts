import { requestJson } from './clienteHttp'
import type {
  InscribirParejaDto,
  ParejaDto,
  ReemplazarJugadorParejaDto,
} from '../types/parejaDto'

export interface FiltrosParejas {
  etapaCategoriaId?: string
  escuelitaId?: string
}

export function listarParejas(
  etapaId: string,
  filtros: FiltrosParejas = {},
  signal?: AbortSignal,
): Promise<ParejaDto[]> {
  const params = new URLSearchParams()
  if (filtros.etapaCategoriaId) {
    params.set('etapaCategoriaId', filtros.etapaCategoriaId)
  }
  if (filtros.escuelitaId) {
    params.set('escuelitaId', filtros.escuelitaId)
  }
  const qs = params.toString()
  return requestJson<ParejaDto[]>(`/api/etapas/${etapaId}/parejas${qs ? `?${qs}` : ''}`, {
    signal,
  })
}

export function inscribirPareja(
  etapaId: string,
  dto: InscribirParejaDto,
): Promise<ParejaDto> {
  return requestJson<ParejaDto>(`/api/etapas/${etapaId}/parejas`, {
    method: 'POST',
    body: dto,
  })
}

export function eliminarPareja(etapaId: string, parejaId: string): Promise<void> {
  return requestJson<void>(`/api/etapas/${etapaId}/parejas/${parejaId}`, {
    method: 'DELETE',
  })
}

export function reemplazarJugadorPareja(
  etapaId: string,
  parejaId: string,
  dto: ReemplazarJugadorParejaDto,
): Promise<ParejaDto> {
  return requestJson<ParejaDto>(
    `/api/etapas/${etapaId}/parejas/${parejaId}/reemplazar-jugador`,
    {
      method: 'PATCH',
      body: dto,
    },
  )
}
