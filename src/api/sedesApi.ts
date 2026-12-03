import { requestJson } from './clienteHttp'
import type {
  ActualizarSedeDto,
  CrearSedeDto,
  GuardarJornadaDto,
  JornadaDto,
  PinRotadoDto,
  SedeConPinDto,
  SedeDto,
} from '../types/sedeDto'

export function listarSedes(etapaId: string, signal?: AbortSignal): Promise<SedeDto[]> {
  return requestJson<SedeDto[]>(`/api/etapas/${etapaId}/sedes`, { signal })
}

export function crearSede(etapaId: string, dto: CrearSedeDto): Promise<SedeConPinDto> {
  return requestJson<SedeConPinDto>(`/api/etapas/${etapaId}/sedes`, {
    method: 'POST',
    body: dto,
  })
}

export function actualizarSede(
  etapaId: string,
  sedeId: string,
  dto: ActualizarSedeDto,
): Promise<SedeDto> {
  return requestJson<SedeDto>(`/api/etapas/${etapaId}/sedes/${sedeId}`, {
    method: 'PUT',
    body: dto,
  })
}

export function rotarPinSede(etapaId: string, sedeId: string): Promise<PinRotadoDto> {
  return requestJson<PinRotadoDto>(`/api/etapas/${etapaId}/sedes/${sedeId}/rotar-pin`, {
    method: 'POST',
  })
}

export function crearJornada(
  etapaId: string,
  sedeId: string,
  dto: GuardarJornadaDto,
): Promise<JornadaDto> {
  return requestJson<JornadaDto>(`/api/etapas/${etapaId}/sedes/${sedeId}/jornadas`, {
    method: 'POST',
    body: dto,
  })
}

export function actualizarJornada(
  etapaId: string,
  sedeId: string,
  jornadaId: string,
  dto: GuardarJornadaDto,
): Promise<JornadaDto> {
  return requestJson<JornadaDto>(
    `/api/etapas/${etapaId}/sedes/${sedeId}/jornadas/${jornadaId}`,
    {
      method: 'PUT',
      body: dto,
    },
  )
}

export function cerrarJornada(
  etapaId: string,
  sedeId: string,
  jornadaId: string,
): Promise<JornadaDto> {
  return requestJson<JornadaDto>(
    `/api/etapas/${etapaId}/sedes/${sedeId}/jornadas/${jornadaId}/cerrar`,
    { method: 'POST' },
  )
}

export function reabrirJornada(
  etapaId: string,
  sedeId: string,
  jornadaId: string,
): Promise<JornadaDto> {
  return requestJson<JornadaDto>(
    `/api/etapas/${etapaId}/sedes/${sedeId}/jornadas/${jornadaId}/reabrir`,
    { method: 'POST' },
  )
}
