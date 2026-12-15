export interface JugadorDto {
  id: string
  nombre: string
  apellido: string
  dni: string | null
  fechaNacimiento: string | null
  escuelitaId: string
  escuelitaNombre: string
  categoriaHabitualId?: string | null
  categoriaHabitualNombre?: string | null
}

export interface GuardarJugadorDto {
  nombre: string
  apellido: string
  dni: string | null
  fechaNacimiento: string | null
  escuelitaId: string
  categoriaHabitualId?: string | null
}
