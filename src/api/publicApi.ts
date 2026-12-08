import { requestJson } from './clienteHttp'
import type {
  PublicBusquedaResultadoDto,
  PublicEtapaDetalleDto,
  PublicEtapaResumenDto,
  PublicLlaveDto,
  PublicPartidoDto,
  PublicZonaDto,
} from '../types/publicDto'

export interface FiltrosHorariosPublicos {
  sedeId?: string
  jornadaId?: string
  etapaCategoriaId?: string
  tipoJornada?: number
}

export interface FiltrosBusquedaPublica {
  q?: string
  escuelitaId?: string
  etapaCategoriaId?: string
}

export function listarEtapasPublicas(
  signal?: AbortSignal,
): Promise<PublicEtapaResumenDto[]> {
  return requestJson<PublicEtapaResumenDto[]>('/api/public/etapas', {
    signal,
    sinAuth: true,
    ignorar401Global: true,
  })
}

export function obtenerEtapaPublica(
  etapaId: string,
  signal?: AbortSignal,
): Promise<PublicEtapaDetalleDto> {
  return requestJson<PublicEtapaDetalleDto>(`/api/public/etapas/${etapaId}`, {
    signal,
    sinAuth: true,
    ignorar401Global: true,
  })
}

export function obtenerZonasPublicas(
  etapaId: string,
  etapaCategoriaId: string,
  signal?: AbortSignal,
): Promise<PublicZonaDto[]> {
  return requestJson<PublicZonaDto[]>(
    `/api/public/etapas/${etapaId}/categorias/${etapaCategoriaId}/zonas`,
    {
      signal,
      sinAuth: true,
      ignorar401Global: true,
    },
  )
}

export function obtenerLlavePublica(
  etapaId: string,
  etapaCategoriaId: string,
  signal?: AbortSignal,
): Promise<PublicLlaveDto> {
  return requestJson<PublicLlaveDto>(
    `/api/public/etapas/${etapaId}/categorias/${etapaCategoriaId}/llaves`,
    {
      signal,
      sinAuth: true,
      ignorar401Global: true,
    },
  )
}

export function obtenerHorariosPublicos(
  etapaId: string,
  filtros: FiltrosHorariosPublicos = {},
  signal?: AbortSignal,
): Promise<PublicPartidoDto[]> {
  const params = new URLSearchParams()
  if (filtros.sedeId) params.set('sedeId', filtros.sedeId)
  if (filtros.jornadaId) params.set('jornadaId', filtros.jornadaId)
  if (filtros.etapaCategoriaId) params.set('etapaCategoriaId', filtros.etapaCategoriaId)
  if (filtros.tipoJornada) params.set('tipoJornada', String(filtros.tipoJornada))
  const qs = params.toString()

  return requestJson<PublicPartidoDto[]>(
    `/api/public/etapas/${etapaId}/horarios${qs ? `?${qs}` : ''}`,
    {
      signal,
      sinAuth: true,
      ignorar401Global: true,
    },
  )
}

export function buscarEnEtapaPublica(
  etapaId: string,
  filtros: FiltrosBusquedaPublica = {},
  signal?: AbortSignal,
): Promise<PublicBusquedaResultadoDto> {
  const params = new URLSearchParams()
  if (filtros.q?.trim()) params.set('q', filtros.q.trim())
  if (filtros.escuelitaId) params.set('escuelitaId', filtros.escuelitaId)
  if (filtros.etapaCategoriaId) params.set('etapaCategoriaId', filtros.etapaCategoriaId)
  const qs = params.toString()

  return requestJson<PublicBusquedaResultadoDto>(
    `/api/public/etapas/${etapaId}/buscar${qs ? `?${qs}` : ''}`,
    {
      signal,
      sinAuth: true,
      ignorar401Global: true,
    },
  )
}
