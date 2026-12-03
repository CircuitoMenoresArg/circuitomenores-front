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
