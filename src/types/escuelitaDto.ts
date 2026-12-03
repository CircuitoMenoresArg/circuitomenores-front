export interface EscuelitaDto {
  id: string
  nombre: string
  localidad: string
  profesorId: string
  profesorNombre: string
}

export interface GuardarEscuelitaDto {
  nombre: string
  localidad: string
  profesorId: string
}
