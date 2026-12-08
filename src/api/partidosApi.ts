import { requestJson } from './clienteHttp'
import type {
  CargarResultadoPartidoDto,
  ResultadoPartidoCargadoDto,
} from '../types/planilleroDto'

export function cargarResultadoOrganizador(
  etapaId: string,
  partidoId: string,
  dto: CargarResultadoPartidoDto,
): Promise<ResultadoPartidoCargadoDto> {
  return requestJson<ResultadoPartidoCargadoDto>(
    `/api/etapas/${etapaId}/partidos/${partidoId}/resultado`,
    {
      method: 'PUT',
      body: dto,
    },
  )
}

export interface DeshacerResultadoOpciones {
  concurrencyToken?: string | null
  forzarResetLlave?: boolean
}

export function deshacerResultadoOrganizador(
  etapaId: string,
  partidoId: string,
  opciones: DeshacerResultadoOpciones = {},
): Promise<ResultadoPartidoCargadoDto> {
  const params = new URLSearchParams()
  if (opciones.concurrencyToken) {
    params.set('concurrencyToken', opciones.concurrencyToken)
  }
  if (opciones.forzarResetLlave) {
    params.set('forzarResetLlave', 'true')
  }
  const qs = params.toString()
  return requestJson<ResultadoPartidoCargadoDto>(
    `/api/etapas/${etapaId}/partidos/${partidoId}/resultado${qs ? `?${qs}` : ''}`,
    {
      method: 'DELETE',
    },
  )
}
