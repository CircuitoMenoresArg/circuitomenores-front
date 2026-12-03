import { requestJson } from './clienteHttp'
import type {
  CerrarZonaDto,
  GenerarZonasDto,
  ReubicarParejasZonasDto,
  ZonaDetalleDto,
} from '../types/zonaDto'

export function listarZonasCategoria(
  etapaId: string,
  etapaCategoriaId: string,
  signal?: AbortSignal,
): Promise<ZonaDetalleDto[]> {
  return requestJson<ZonaDetalleDto[]>(
    `/api/etapas/${etapaId}/categorias/${etapaCategoriaId}/zonas`,
    { signal },
  )
}

export function generarZonas(
  etapaId: string,
  etapaCategoriaId: string,
  dto: GenerarZonasDto,
): Promise<ZonaDetalleDto[]> {
  return requestJson<ZonaDetalleDto[]>(
    `/api/etapas/${etapaId}/categorias/${etapaCategoriaId}/zonas/generar`,
    {
      method: 'POST',
      body: dto,
    },
  )
}

export function reubicarParejasZonas(
  etapaId: string,
  etapaCategoriaId: string,
  dto: ReubicarParejasZonasDto,
): Promise<ZonaDetalleDto[]> {
  return requestJson<ZonaDetalleDto[]>(
    `/api/etapas/${etapaId}/categorias/${etapaCategoriaId}/zonas/reubicar`,
    {
      method: 'PUT',
      body: dto,
    },
  )
}

export function cerrarZona(
  etapaId: string,
  zonaId: string,
  dto: CerrarZonaDto = {},
): Promise<ZonaDetalleDto> {
  return requestJson<ZonaDetalleDto>(`/api/etapas/${etapaId}/zonas/${zonaId}/cerrar`, {
    method: 'POST',
    body: dto,
  })
}

export function reabrirZona(etapaId: string, zonaId: string): Promise<ZonaDetalleDto> {
  return requestJson<ZonaDetalleDto>(`/api/etapas/${etapaId}/zonas/${zonaId}/reabrir`, {
    method: 'POST',
  })
}
