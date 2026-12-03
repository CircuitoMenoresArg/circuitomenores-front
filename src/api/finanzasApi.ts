import { requestJson } from './clienteHttp'
import type {
  EstadoCuentaEscuelitaDto,
  PagoDto,
  RegistrarPagoDto,
  ResumenFinanzasEtapaDto,
} from '../types/finanzasDto'

export function obtenerResumenFinanzas(
  etapaId: string,
  signal?: AbortSignal,
): Promise<ResumenFinanzasEtapaDto> {
  return requestJson<ResumenFinanzasEtapaDto>(`/api/etapas/${etapaId}/finanzas/resumen`, {
    signal,
  })
}

export function obtenerMiEstadoCuenta(
  etapaId: string,
  signal?: AbortSignal,
): Promise<EstadoCuentaEscuelitaDto[]> {
  return requestJson<EstadoCuentaEscuelitaDto[]>(
    `/api/etapas/${etapaId}/finanzas/mi-escuelita`,
    { signal },
  )
}

export function listarPagos(
  etapaId: string,
  escuelitaId?: string,
  signal?: AbortSignal,
): Promise<PagoDto[]> {
  const qs = escuelitaId ? `?escuelitaId=${encodeURIComponent(escuelitaId)}` : ''
  return requestJson<PagoDto[]>(`/api/etapas/${etapaId}/pagos${qs}`, { signal })
}

export function registrarPago(etapaId: string, dto: RegistrarPagoDto): Promise<PagoDto> {
  return requestJson<PagoDto>(`/api/etapas/${etapaId}/pagos`, {
    method: 'POST',
    body: dto,
  })
}

export function eliminarPago(etapaId: string, pagoId: string): Promise<void> {
  return requestJson<void>(`/api/etapas/${etapaId}/pagos/${pagoId}`, {
    method: 'DELETE',
  })
}
