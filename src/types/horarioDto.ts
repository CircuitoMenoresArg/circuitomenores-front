import type { EstadoPartido } from './comunDto'

export interface GenerarGrilladoDto {
  jornadaIds: string[]
  etapaCategoriaIds?: string[] | null
  descansoTurnos?: number
  permitirSeguidos?: boolean
  reprogramarExistentes?: boolean
  tipoJornada?: number
}

export interface TurnoGeneradoDto {
  partidoId: string
  jornadaId: string
  sedeNombre: string
  numeroCancha: number
  inicio: string
  fin: string
  sinDescanso: boolean
}

export interface GrilladoGeneradoDto {
  totalAsignados: number
  totalSinDescanso: number
  turnos: TurnoGeneradoDto[]
  sinAsignar: string[]
}

export interface AsignarHorarioPartidoDto {
  etapaSedeJornadaId: string
  numeroCancha: number
  fechaHoraProgramada: string
  concurrencyToken?: string | null
}

export interface PartidoHorarioDto {
  partidoId: string
  etapaCategoriaId: string
  categoriaNombre: string
  tipoFormato: string
  zonaId: string | null
  zonaNombre: string | null
  pareja1Id: string | null
  pareja1Nombre: string | null
  pareja2Id: string | null
  pareja2Nombre: string | null
  etapaSedeId: string | null
  sedeNombre: string | null
  etapaSedeJornadaId: string | null
  fechaJornada: string | null
  numeroCancha: number | null
  fechaHoraProgramada: string | null
  estado: EstadoPartido | string
  parejaGanadoraId: string | null
  concurrencyToken: string
  instanciaLlave?: string | null
  ordenEnLlave?: number | null
}
