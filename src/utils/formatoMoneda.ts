const formateadorArs = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

const formateadorArsDecimales = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatearArs(monto: number): string {
  const tieneCentavos = Math.abs(monto % 1) > 0.001
  return tieneCentavos ? formateadorArsDecimales.format(monto) : formateadorArs.format(monto)
}

export function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return '—'
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (soloFecha) {
    const [, anio, mes, dia] = soloFecha
    return `${dia}/${mes}/${anio}`
  }

  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return fecha.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function formatearFechaHora(iso: string | null | undefined): string {
  if (!iso) return '—'
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatearHora(timeOnly: string | null | undefined): string {
  if (!timeOnly) return ''
  const match = /^(\d{2}:\d{2})/.exec(timeOnly.trim())
  return match ? match[1] : timeOnly
}

export function asegurarTimeOnly(valor: string): string {
  const limpio = valor.trim()
  if (/^\d{2}:\d{2}:\d{2}$/.test(limpio)) return limpio
  if (/^\d{2}:\d{2}$/.test(limpio)) return `${limpio}:00`
  return limpio
}

export function construirUrlPlanillero(sedeId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:5173'
  return `${origin}/planillero/${sedeId}`
}

export function construirUrlWhatsApp(mensaje: string): string {
  return `https://wa.me/?text=${encodeURIComponent(mensaje)}`
}
