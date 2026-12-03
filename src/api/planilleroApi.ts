import { requestJson } from './clienteHttp'
import type {
  CargarResultadoPartidoDto,
  PartidoPlanilleroDto,
  PlanilleroLoginRequestDto,
  PlanilleroLoginResponseDto,
  PlanilleroSedeInfoDto,
  ResultadoPlanilleroCargadoDto,
} from '../types/planilleroDto'

export interface FiltrosPartidosPlanillero {
  jornadaId?: string
  numeroCancha?: number
  estado?: string
}

export function obtenerInfoSedePlanillero(
  etapaSedeId: string,
  signal?: AbortSignal,
): Promise<PlanilleroSedeInfoDto> {
  return requestJson<PlanilleroSedeInfoDto>(`/api/auth/planillero/${etapaSedeId}`, {
    signal,
    sinAuth: true,
    ignorar401Global: true,
  })
}

export function loginPlanillero(
  dto: PlanilleroLoginRequestDto,
): Promise<PlanilleroLoginResponseDto> {
  return requestJson<PlanilleroLoginResponseDto>('/api/auth/planillero', {
    method: 'POST',
    body: dto,
    sinAuth: true,
    ignorar401Global: true,
  })
}

export function listarPartidosPlanillero(
  filtros: FiltrosPartidosPlanillero = {},
  signal?: AbortSignal,
): Promise<PartidoPlanilleroDto[]> {
  const params = new URLSearchParams()
  if (filtros.jornadaId) params.set('jornadaId', filtros.jornadaId)
  if (filtros.numeroCancha !== undefined) {
    params.set('numeroCancha', String(filtros.numeroCancha))
  }
  if (filtros.estado) params.set('estado', filtros.estado)
  const qs = params.toString()

  return requestJson<PartidoPlanilleroDto[]>(
    `/api/planillero/partidos${qs ? `?${qs}` : ''}`,
    {
      signal,
      authScope: 'planillero',
    },
  )
}

export function cargarResultadoPlanillero(
  partidoId: string,
  dto: CargarResultadoPartidoDto,
): Promise<ResultadoPlanilleroCargadoDto> {
  return requestJson<ResultadoPlanilleroCargadoDto>(
    `/api/planillero/partidos/${partidoId}/resultado`,
    {
      method: 'PUT',
      body: dto,
      authScope: 'planillero',
    },
  )
}
