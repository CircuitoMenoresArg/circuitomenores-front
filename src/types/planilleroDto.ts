import type { EstadoPartido } from './comunDto'
import type { LlaveDetalleDto } from './llaveDto'
import type { PartidoZonaDto, SetPartidoDto, TablaZonaDto } from './zonaDto'

export interface PlanilleroSedeInfoDto {
  etapaSedeId: string
  etapaId: string
  etapaNombre: string
  nombreComplejo: string
  estadoEtapa: string
  habilitado: boolean
}

export interface PlanilleroLoginRequestDto {
  etapaSedeId: string
  pin: string
}

export interface PlanilleroLoginResponseDto {
  accessToken: string
  expiresAtUtc: string
  etapaId: string
  etapaSedeId: string
  etapaNombre: string
  nombreComplejo: string
}

export interface SesionPlanilleroDto {
  accessToken: string
  expiresAtUtc: string
  etapaId: string
  etapaSedeId: string
  etapaNombre: string
  nombreComplejo: string
}

export interface SetPartidoInputDto {
  numeroSet: number
  gamesPareja1: number
  gamesPareja2: number
  tiebreakPareja1?: number | null
  tiebreakPareja2?: number | null
  esSuperTiebreak?: boolean
}

export interface CargarResultadoPartidoDto {
  estado: number
  ganadorDeclaradoId?: string | null
  sets?: SetPartidoInputDto[] | null
  observacion?: string | null
  concurrencyToken?: string | null
  forzarResetLlave?: boolean
}

export interface ResultadoPartidoCargadoDto {
  partido: PartidoZonaDto
  tablaZona: TablaZonaDto | null
  llaveActualizada?: LlaveDetalleDto | null
  partidosReseteados?: string[] | null
}

export interface PartidoPlanilleroDto {
  id: string
  etapaCategoriaId: string
  categoriaNombre: string
  tipoFormato: string
  zonaId: string | null
  zonaNombre: string | null
  instanciaLlave?: string | null
  pareja1Id: string | null
  pareja1Nombre: string | null
  escuelita1Nombre: string | null
  pareja2Id: string | null
  pareja2Nombre: string | null
  escuelita2Nombre: string | null
  etapaSedeJornadaId: string
  fechaJornada: string
  numeroCancha: number | null
  fechaHoraProgramada: string | null
  estado: EstadoPartido | string
  parejaGanadoraId: string | null
  observacion: string | null
  puedeEditar: boolean
  concurrencyToken: string
  sets: SetPartidoDto[]
}

export interface ResultadoPlanilleroCargadoDto {
  partido: PartidoPlanilleroDto
  tablaZona: TablaZonaDto | null
  llaveActualizada?: LlaveDetalleDto | null
}
