export interface ParejaDto {
  id: string
  etapaCategoriaId: string
  categoriaNombre: string
  tipoFormato: string
  jugador1Id: string
  jugador1Nombre: string
  escuelita1Id: string
  escuelita1Nombre: string
  precioJugador1: number
  jugador2Id: string
  jugador2Nombre: string
  escuelita2Id: string
  escuelita2Nombre: string
  precioJugador2: number
  zonaId: string | null
  posicionEnZona: number | null
  createdAtUtc: string
}

export interface InscribirParejaDto {
  etapaCategoriaId: string
  jugador1Id: string
  jugador2Id: string
}

export interface ReemplazarJugadorParejaDto {
  jugadorSalienteId: string
  jugadorEntranteId: string
}
