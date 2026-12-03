import type { MetodoPago } from './comunDto'

export interface PagoDto {
  id: string
  etapaId: string
  escuelitaId: string
  escuelitaNombre: string
  monto: number
  metodoPago: MetodoPago | string
  fechaPago: string
  observacion: string | null
  registradoPorId: string
  createdAtUtc: string
}

export interface RegistrarPagoDto {
  escuelitaId: string
  monto: number
  metodoPago: number
  fechaPago?: string | null
  observacion?: string | null
}

export interface ResumenEscuelitaDto {
  escuelitaId: string
  escuelitaNombre: string
  cantidadAlumnos: number
  totalACobrar: number
  pagadoEfectivo: number
  pagadoTransferencia: number
  totalPagado: number
  saldoPendiente: number
}

export interface ResumenFinanzasEtapaDto {
  etapaId: string
  totalACobrar: number
  pagadoEfectivo: number
  pagadoTransferencia: number
  totalPagado: number
  saldoPendiente: number
  escuelitas: ResumenEscuelitaDto[]
}

export interface AlumnoInscriptoDto {
  jugadorId: string
  jugadorNombre: string
  categoriaNombre: string
  arancel: number
}

export interface EstadoCuentaEscuelitaDto {
  etapaId: string
  escuelitaId: string
  escuelitaNombre: string
  cantidadAlumnos: number
  totalACobrar: number
  totalPagado: number
  saldoPendiente: number
  alumnos: AlumnoInscriptoDto[]
  pagos: PagoDto[]
}
