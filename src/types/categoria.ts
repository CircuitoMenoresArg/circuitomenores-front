export interface CategoriaDto {
  id: string
  nombre: string
  tipoFormato: 'Escuelita4Games' | 'Competencia6Games' | string
  orden: number
}

export interface HealthResponse {
  status: string
  service: string
  timestamp: string
}
