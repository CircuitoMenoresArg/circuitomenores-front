import { requestJson } from './clienteHttp'
import type {
  EditarEtiquetasLlaveDto,
  GenerarLlaveDto,
  LlaveDetalleDto,
  PromocionResultadoDto,
  PromoverParejaDto,
} from '../types/llaveDto'

export function obtenerLlave(
  etapaId: string,
  etapaCategoriaId: string,
  signal?: AbortSignal,
): Promise<LlaveDetalleDto> {
  return requestJson<LlaveDetalleDto>(
    `/api/etapas/${etapaId}/categorias/${etapaCategoriaId}/llaves`,
    { signal },
  )
}

export function generarLlave(
  etapaId: string,
  etapaCategoriaId: string,
  dto: GenerarLlaveDto = {},
): Promise<LlaveDetalleDto> {
  return requestJson<LlaveDetalleDto>(
    `/api/etapas/${etapaId}/categorias/${etapaCategoriaId}/llaves/generar`,
    {
      method: 'POST',
      body: dto,
    },
  )
}

export function editarEtiquetasLlave(
  etapaId: string,
  etapaCategoriaId: string,
  dto: EditarEtiquetasLlaveDto,
): Promise<LlaveDetalleDto> {
  return requestJson<LlaveDetalleDto>(
    `/api/etapas/${etapaId}/categorias/${etapaCategoriaId}/llaves/etiquetas`,
    {
      method: 'PUT',
      body: dto,
    },
  )
}

export function resolverEtiquetasLlave(
  etapaId: string,
  etapaCategoriaId: string,
): Promise<LlaveDetalleDto> {
  return requestJson<LlaveDetalleDto>(
    `/api/etapas/${etapaId}/categorias/${etapaCategoriaId}/llaves/resolver`,
    {
      method: 'POST',
    },
  )
}

export function promoverPareja(
  etapaId: string,
  dto: PromoverParejaDto,
): Promise<PromocionResultadoDto> {
  return requestJson<PromocionResultadoDto>(`/api/etapas/${etapaId}/llaves/promover`, {
    method: 'POST',
    body: dto,
  })
}
