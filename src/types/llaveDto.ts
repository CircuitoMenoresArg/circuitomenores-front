import type { EstadoPartido, InstanciaLlave } from './comunDto'
import type { SetPartidoDto } from './zonaDto'

export interface GenerarLlaveDto {
  cuposPorZona?: number | null
  subirSiguiente?: boolean
  regenerarSiExisten?: boolean
}

export interface AsignacionEtiquetaLlaveDto {
  partidoId: string
  etiquetaOrigen1: string | null
  etiquetaOrigen2: string | null
}

export interface EditarEtiquetasLlaveDto {
  partidos: AsignacionEtiquetaLlaveDto[]
}

export interface PromoverParejaDto {
  parejaId: string
  etapaCategoriaDestinoId: string
  cuposPorZonaOrigen?: number | null
  cuposPorZonaDestino?: number | null
  subirSiguiente?: boolean
}

export interface PartidoLlaveDto {
  id: string
  etapaCategoriaId: string
  instanciaLlave: InstanciaLlave | string
  ordenEnLlave: number
  etiquetaOrigen1: string | null
  etiquetaOrigen2: string | null
  esBye: boolean
  partidoSiguienteId: string | null
  slotSiguiente: number | null
  pareja1Id: string | null
  pareja1Nombre: string | null
  escuelita1Nombre: string | null
  pareja2Id: string | null
  pareja2Nombre: string | null
  escuelita2Nombre: string | null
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

export interface LlaveDetalleDto {
  etapaCategoriaId: string
  categoriaNombre: string
  tipoFormato: string
  estadoCategoria: string
  tamanoCuadro: number
  cantidadByes: number
  partidos: PartidoLlaveDto[]
}

export interface PromocionResultadoDto {
  parejaId: string
  etapaCategoriaOrigenId: string
  etapaCategoriaDestinoId: string
  llaveOrigen: LlaveDetalleDto
  llaveDestino: LlaveDetalleDto
}
