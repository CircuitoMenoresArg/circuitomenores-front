import { ETIQUETA_ESTADO_ETAPA, type EstadoEtapa } from '../types/comunDto'

export function BadgeEstadoEtapa({ estado }: { estado: string }) {
  const estilos: Record<string, string> = {
    Borrador: 'bg-arena text-bosque border-borde',
    InscripcionAbierta: 'bg-lima text-bosque border-bosque/20',
    InscripcionCerrada: 'bg-alerta-suave text-alerta border-alerta/25',
    EnCurso: 'bg-terracota-suave text-terracota border-terracota/25',
    Finalizada: 'bg-bosque text-crema border-bosque',
  }

  const etiqueta =
    ETIQUETA_ESTADO_ETAPA[estado as EstadoEtapa] || estado

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estilos[estado] || 'bg-arena text-bosque border-borde'}`}
    >
      {etiqueta}
    </span>
  )
}

export function BadgeSaldo({
  totalACobrar,
  saldoPendiente,
}: {
  totalACobrar: number
  saldoPendiente: number
}) {
  if (totalACobrar <= 0 && saldoPendiente <= 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-arena px-2.5 py-0.5 text-xs font-semibold text-tinta-suave">
        Sin cargo
      </span>
    )
  }

  if (saldoPendiente < 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-cancha-suave px-2.5 py-0.5 text-xs font-bold text-cancha">
        A favor
      </span>
    )
  }

  if (saldoPendiente === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-saldado-suave px-2.5 py-0.5 text-xs font-bold text-saldado">
        Saldado
      </span>
    )
  }

  if (saldoPendiente < totalACobrar) {
    return (
      <span className="inline-flex items-center rounded-full bg-alerta-suave px-2.5 py-0.5 text-xs font-bold text-alerta">
        Parcial
      </span>
    )
  }

  return (
    <span className="inline-flex items-center rounded-full bg-peligro-suave px-2.5 py-0.5 text-xs font-bold text-peligro">
      Pendiente
    </span>
  )
}
