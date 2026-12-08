import type { EstadoPartido, InstanciaLlave } from './comunDto'
import type { FilaTablaZonaDto, SetPartidoDto } from './zonaDto'

export interface PublicEtapaResumenDto {
  id: string
  nombre: string
  anio: number
  numeroEtapa: number
  estado: string
}

export interface PublicCategoriaEtapaDto {
  id: string
  categoriaId: string
  nombre: string
  tipoFormato: string
  orden: number
  cantidadZonas: number
  estado: string
}

export interface PublicJornadaDto {
  id: string
  fecha: string
  tipoJornada: string
  horaInicio: string
  horaInicioBreak: string | null
  horaFinBreak: string | null
  duracionTurnoMinutos: number
}

export interface PublicSedeDto {
  id: string
  nombreComplejo: string
  direccion: string
  jornadas: PublicJornadaDto[]
}

export interface PublicEtapaDetalleDto {
  id: string
  nombre: string
  anio: number
  numeroEtapa: number
  estado: string
  categorias: PublicCategoriaEtapaDto[]
  sedes: PublicSedeDto[]
}

export interface PublicPartidoDto {
  id: string
  etapaCategoriaId: string
  categoriaNombre: string
  tipoFormato: string
  zonaId: string | null
  zonaNombre: string | null
  instanciaLlave: InstanciaLlave | string | null
  ordenEnLlave: number | null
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
  etapaSedeId: string | null
  sedeNombre: string | null
  sedeDireccion: string | null
  fechaJornada: string | null
  numeroCancha: number | null
  fechaHoraProgramada: string | null
  estado: EstadoPartido | string
  parejaGanadoraId: string | null
  sets: SetPartidoDto[]
}

export interface PublicZonaDto {
  id: string
  nombre: string
  cerrada: boolean
  tabla: FilaTablaZonaDto[]
  zonaCompleta: boolean
  partidos: PublicPartidoDto[]
}

export interface PublicLlaveDto {
  etapaCategoriaId: string
  categoriaNombre: string
  tipoFormato: string
  estadoCategoria: string
  tamanoCuadro: number
  cantidadByes: number
  partidos: PublicPartidoDto[]
}

export interface PublicParejaBusquedaDto {
  parejaId: string
  etapaCategoriaId: string
  categoriaNombre: string
  categoriaLlaveNombre: string | null
  zonaNombre: string | null
  posicionEnZona: number | null
  parejaNombre: string
  escuelita1Nombre: string
  escuelita2Nombre: string
  partidos: PublicPartidoDto[]
}

export interface PublicBusquedaResultadoDto {
  query: string | null
  totalParejas: number
  parejas: PublicParejaBusquedaDto[]
}

export interface EventoActualizacionCategoriaDto {
  etapaId: string
  etapaCategoriaId: string
  tipoEvento: string
  timestampUtc: string
}
