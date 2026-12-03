import type { EstadoPartido } from './comunDto'

export interface GenerarZonasDto {
  cantidadZonas?: number | null
  regenerarSiExisten?: boolean
}

export interface AsignacionZonaDto {
  zonaId: string
  parejasIds: string[]
}

export interface ReubicarParejasZonasDto {
  zonas: AsignacionZonaDto[]
}

export interface CerrarZonaDto {
  ordenManualParejas?: string[] | null
  motivoDesempateManual?: string | null
  concurrencyToken?: string | null
}

export interface SetPartidoDto {
  numeroSet: number
  gamesPareja1: number
  gamesPareja2: number
  tiebreakPareja1: number | null
  tiebreakPareja2: number | null
  esSuperTiebreak: boolean
}

export interface ParejaResumenZonaDto {
  id: string
  jugador1Nombre: string
  escuelita1Nombre: string
  jugador2Nombre: string
  escuelita2Nombre: string
  posicionEnZona: number | null
}

export interface PartidoZonaDto {
  id: string
  etapaCategoriaId: string
  zonaId: string | null
  pareja1Id: string | null
  pareja1Nombre: string | null
  pareja2Id: string | null
  pareja2Nombre: string | null
  etapaSedeJornadaId: string | null
  sedeNombre: string | null
  numeroCancha: number | null
  fechaHoraProgramada: string | null
  estado: EstadoPartido | string
  parejaGanadoraId: string | null
  observacion: string | null
  concurrencyToken: string
  sets: SetPartidoDto[]
}

export interface FilaTablaZonaDto {
  posicion: number
  parejaId: string
  parejaNombre: string
  pj: number
  pg: number
  pp: number
  sf: number
  sc: number
  difSets: number
  gf: number
  gc: number
  difGames: number
  empatePendiente: boolean
}

export interface TablaZonaDto {
  filas: FilaTablaZonaDto[]
  zonaCompleta: boolean
  requiereDesempate: boolean
  gruposEmpatados: string[][]
}

export interface ZonaDetalleDto {
  id: string
  etapaCategoriaId: string
  nombre: string
  cerrada: boolean
  desempateManualAplicado: boolean
  motivoDesempateManual: string | null
  concurrencyToken: string
  parejas: ParejaResumenZonaDto[]
  partidos: PartidoZonaDto[]
  tabla: TablaZonaDto
}
