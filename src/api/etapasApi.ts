import { requestJson } from './clienteHttp'
import type {
  ActualizarPreciosDto,
  CambiarEstadoEtapaDto,
  CambiarOrganizadorDto,
  CambiarPublicacionDto,
  CrearEtapaDto,
  EtapaDetalleDto,
  EtapaResumenDto,
} from '../types/etapaDto'

export function listarEtapas(signal?: AbortSignal): Promise<EtapaResumenDto[]> {
  return requestJson<EtapaResumenDto[]>('/api/etapas', { signal })
}

export function obtenerEtapaDetalle(
  etapaId: string,
  signal?: AbortSignal,
): Promise<EtapaDetalleDto> {
  return requestJson<EtapaDetalleDto>(`/api/etapas/${etapaId}`, { signal })
}

export function crearEtapa(dto: CrearEtapaDto): Promise<EtapaDetalleDto> {
  return requestJson<EtapaDetalleDto>('/api/etapas', {
    method: 'POST',
    body: dto,
  })
}

export function cambiarOrganizadorEtapa(
  etapaId: string,
  dto: CambiarOrganizadorDto,
): Promise<EtapaResumenDto> {
  return requestJson<EtapaResumenDto>(`/api/etapas/${etapaId}/organizador`, {
    method: 'PATCH',
    body: dto,
  })
}

export function cambiarPublicacionEtapa(
  etapaId: string,
  dto: CambiarPublicacionDto,
): Promise<EtapaResumenDto> {
  return requestJson<EtapaResumenDto>(`/api/etapas/${etapaId}/publicacion`, {
    method: 'PATCH',
    body: dto,
  })
}

export function actualizarPreciosEtapa(
  etapaId: string,
  dto: ActualizarPreciosDto,
): Promise<EtapaResumenDto> {
  return requestJson<EtapaResumenDto>(`/api/etapas/${etapaId}/precios`, {
    method: 'PUT',
    body: dto,
  })
}

export function cambiarEstadoEtapa(
  etapaId: string,
  dto: CambiarEstadoEtapaDto,
): Promise<EtapaResumenDto> {
  return requestJson<EtapaResumenDto>(`/api/etapas/${etapaId}/estado`, {
    method: 'PATCH',
    body: dto,
  })
}
