export interface CategoriaDto {
  id: string
  nombre: string
  tipoFormato: 'Escuelita4Games' | 'Competencia6Games' | string
  orden: number
}
