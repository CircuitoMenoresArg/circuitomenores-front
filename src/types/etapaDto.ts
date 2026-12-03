import type { EstadoEtapa } from './comunDto'

export interface EtapaResumenDto {
  id: string
  nombre: string
  anio: number
  numeroEtapa: number
  organizadorId: string
  organizadorNombre: string
  precioEscuelita: number
  precioCompetencia: number
  estado: EstadoEtapa | string
  publicada: boolean
  createdAtUtc: string
}

export interface EtapaCategoriaDto {
  id: string
  categoriaId: string
  categoriaNombre: string
  tipoFormato: string
  orden: number
  cantidadZonas: number
  estado: string
}

export interface EtapaDetalleDto extends EtapaResumenDto {
  categorias: EtapaCategoriaDto[]
}

export interface CrearEtapaDto {
  nombre: string
  anio: number
  numeroEtapa: number
  organizadorId: string
  precioEscuelita: number
  precioCompetencia: number
}

export interface CambiarOrganizadorDto {
  organizadorId: string
}

export interface CambiarPublicacionDto {
  publicada: boolean
}

export interface ActualizarPreciosDto {
  precioEscuelita: number
  precioCompetencia: number
}

export interface CambiarEstadoEtapaDto {
  estado: number
}
