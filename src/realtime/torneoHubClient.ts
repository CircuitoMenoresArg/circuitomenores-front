import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr'
import { API_BASE_URL } from '../api/clienteHttp'
import type { EventoActualizacionCategoriaDto } from '../types/publicDto'

export type EstadoConexionRealtime =
  | 'desconectado'
  | 'conectando'
  | 'conectado'
  | 'reconectando'

export interface SuscripcionRealtimeCallbacks {
  onActualizacion: (evento: EventoActualizacionCategoriaDto) => void
  onEstadoCambio?: (estado: EstadoConexionRealtime) => void
}

/**
 * Conecta con TorneoHub y suscribe la vista pública al grupo de una categoría específica.
 * Devuelve una función cleanup segura aunque el componente se desmonte antes de completar la conexión.
 */
export function suscribirCategoriaTiempoReal(
  etapaCategoriaId: string,
  callbacks: SuscripcionRealtimeCallbacks,
): () => void {
  if (!etapaCategoriaId) {
    return () => {}
  }

  let activo = true
  callbacks.onEstadoCambio?.('conectando')

  const connection = new HubConnectionBuilder()
    .withUrl(`${API_BASE_URL}/hubs/torneo`)
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build()

  connection.on('ActualizacionCategoria', (evento: EventoActualizacionCategoriaDto) => {
    if (!activo) return
    if (evento?.etapaCategoriaId === etapaCategoriaId) {
      callbacks.onActualizacion(evento)
    }
  })

  connection.onreconnecting(() => {
    if (activo) callbacks.onEstadoCambio?.('reconectando')
  })

  connection.onreconnected(async () => {
    if (!activo) return
    try {
      await connection.invoke('SuscribirCategoria', etapaCategoriaId)
      if (activo) callbacks.onEstadoCambio?.('conectado')
    } catch {
      if (activo) callbacks.onEstadoCambio?.('desconectado')
    }
  })

  connection.onclose(() => {
    if (activo) callbacks.onEstadoCambio?.('desconectado')
  })

  async function iniciar() {
    try {
      await connection.start()
      if (!activo) {
        await connection.stop().catch(() => undefined)
        return
      }
      await connection.invoke('SuscribirCategoria', etapaCategoriaId)
      if (activo) callbacks.onEstadoCambio?.('conectado')
    } catch {
      if (activo) callbacks.onEstadoCambio?.('desconectado')
    }
  }

  void iniciar()

  return () => {
    activo = false
    callbacks.onEstadoCambio?.('desconectado')
    if (connection.state === HubConnectionState.Connected) {
      void connection
        .invoke('DesuscribirCategoria', etapaCategoriaId)
        .catch(() => undefined)
        .finally(() => {
          void connection.stop().catch(() => undefined)
        })
      return
    }
    void connection.stop().catch(() => undefined)
  }
}
