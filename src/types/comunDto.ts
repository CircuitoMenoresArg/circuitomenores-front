export interface ProblemDetailsDto {
  status?: number
  title?: string
  detail?: string
  instance?: string
  errors?: Record<string, string[]>
}

export type RolUsuario = 'SuperAdmin' | 'Profesor'
export type EstadoEtapa =
  | 'Borrador'
  | 'InscripcionAbierta'
  | 'InscripcionCerrada'
  | 'EnCurso'
  | 'Finalizada'
export type TipoJornada = 'SabadoZonas' | 'DomingoLlaves'
export type MetodoPago = 'Efectivo' | 'Transferencia'
export type EstadoPartido = 'Programado' | 'Finalizado' | 'Walkover' | 'Retiro'
export type InstanciaLlave =
  | 'Dieciseisavos'
  | 'Octavos'
  | 'Cuartos'
  | 'Semifinal'
  | 'Final'

export const RolUsuarioNum = {
  SuperAdmin: 1,
  Profesor: 2,
} as const

export const EstadoEtapaNum = {
  Borrador: 1,
  InscripcionAbierta: 2,
  InscripcionCerrada: 3,
  EnCurso: 4,
  Finalizada: 5,
} as const

export const TipoJornadaNum = {
  SabadoZonas: 1,
  DomingoLlaves: 2,
} as const

export const MetodoPagoNum = {
  Efectivo: 1,
  Transferencia: 2,
} as const

export const EstadoPartidoNum = {
  Programado: 1,
  Finalizado: 2,
  Walkover: 3,
  Retiro: 4,
} as const

export const ETIQUETA_ROL_USUARIO: Record<RolUsuario, string> = {
  SuperAdmin: 'SuperAdmin',
  Profesor: 'Profesor',
}

export const ETIQUETA_ESTADO_ETAPA: Record<EstadoEtapa, string> = {
  Borrador: 'Borrador',
  InscripcionAbierta: 'Inscripción abierta',
  InscripcionCerrada: 'Inscripción cerrada',
  EnCurso: 'En curso',
  Finalizada: 'Finalizada',
}

export const ETIQUETA_TIPO_JORNADA: Record<TipoJornada, string> = {
  SabadoZonas: 'Sábado · Zonas',
  DomingoLlaves: 'Domingo · Llaves',
}

export const ETIQUETA_METODO_PAGO: Record<MetodoPago, string> = {
  Efectivo: 'Efectivo',
  Transferencia: 'Transferencia',
}

export const ETIQUETA_ESTADO_PARTIDO: Record<EstadoPartido, string> = {
  Programado: 'Programado',
  Finalizado: 'Finalizado',
  Walkover: 'W.O.',
  Retiro: 'Retiro',
}

export const ORDEN_INSTANCIA_LLAVE: Record<InstanciaLlave, number> = {
  Dieciseisavos: 0,
  Octavos: 1,
  Cuartos: 2,
  Semifinal: 3,
  Final: 4,
}

export const ETIQUETA_INSTANCIA_LLAVE: Record<InstanciaLlave, string> = {
  Dieciseisavos: 'Dieciseisavos',
  Octavos: 'Octavos',
  Cuartos: 'Cuartos',
  Semifinal: 'Semifinal',
  Final: 'Final',
}

export const TRANSICIONES_ESTADO_ETAPA: Record<EstadoEtapa, EstadoEtapa[]> = {
  Borrador: ['InscripcionAbierta'],
  InscripcionAbierta: ['InscripcionCerrada'],
  InscripcionCerrada: ['InscripcionAbierta', 'EnCurso'],
  EnCurso: ['Finalizada'],
  Finalizada: [],
}
