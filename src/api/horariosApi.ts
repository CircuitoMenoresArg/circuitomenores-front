import { requestJson } from './clienteHttp'
import type {
  AsignarHorarioPartidoDto,
  GenerarGrilladoDto,
  GrilladoGeneradoDto,
  PartidoHorarioDto,
} from '../types/horarioDto'

export interface FiltrosHorarios {
  sedeId?: string
  jornadaId?: string
  etapaCategoriaId?: string
}

export function listarHorarios(
  etapaId: string,
  filtros: FiltrosHorarios = {},
  signal?: AbortSignal,
): Promise<PartidoHorarioDto[]> {
  const params = new URLSearchParams()
  if (filtros.sedeId) params.set('sedeId', filtros.sedeId)
  if (filtros.jornadaId) params.set('jornadaId', filtros.jornadaId)
  if (filtros.etapaCategoriaId) params.set('etapaCategoriaId', filtros.etapaCategoriaId)
  const qs = params.toString()

  return requestJson<PartidoHorarioDto[]>(
    `/api/etapas/${etapaId}/horarios${qs ? `?${qs}` : ''}`,
    { signal },
  )
}

export function generarGrillado(
  etapaId: string,
  dto: GenerarGrilladoDto,
): Promise<GrilladoGeneradoDto> {
  return requestJson<GrilladoGeneradoDto>(`/api/etapas/${etapaId}/horarios/generar`, {
    method: 'POST',
    body: dto,
  })
}

export function asignarHorarioManual(
  etapaId: string,
  partidoId: string,
  dto: AsignarHorarioPartidoDto,
): Promise<PartidoHorarioDto> {
  return requestJson<PartidoHorarioDto>(
    `/api/etapas/${etapaId}/partidos/${partidoId}/horario`,
    {
      method: 'PUT',
      body: dto,
    },
  )
}
