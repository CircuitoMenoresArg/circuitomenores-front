import type { TipoJornada } from './comunDto'

export interface JornadaDto {
  id: string
  fecha: string
  tipoJornada: TipoJornada | string
  cantidadCanchas: number
  horaInicio: string
  horaInicioBreak: string | null
  horaFinBreak: string | null
  duracionTurnoMinutos: number
  cerrada: boolean
}

export interface SedeDto {
  id: string
  etapaId: string
  nombreComplejo: string
  direccion: string
  jornadas: JornadaDto[]
}

export interface SedeConPinDto {
  sede: SedeDto
  pinPlanillero: string
}

export interface PinRotadoDto {
  sedeId: string
  pinPlanillero: string
}

export interface CrearSedeDto {
  nombreComplejo: string
  direccion: string
}

export interface ActualizarSedeDto {
  nombreComplejo: string
  direccion: string
}

export interface GuardarJornadaDto {
  fecha: string
  tipoJornada: number
  cantidadCanchas: number
  horaInicio: string
  horaInicioBreak: string | null
  horaFinBreak: string | null
  duracionTurnoMinutos: number
}
