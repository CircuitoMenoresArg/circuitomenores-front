import {
  ETIQUETA_INSTANCIA_LLAVE,
  ORDEN_INSTANCIA_LLAVE,
  type InstanciaLlave,
} from '../types/comunDto'
import type { SetPartidoDto } from '../types/zonaDto'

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

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']

export function formatearDiaHoraCorto(iso: string | null | undefined): string {
  if (!iso) return 'A confirmar'
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return 'A confirmar'
  const d = new Date(ms - 180 * 60_000)
  const diaSemana = DIAS_CORTOS[d.getUTCDay()] ?? ''
  const diaNumero = d.getUTCDate()
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return `${diaSemana} ${diaNumero}, ${hh}:${mm}`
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

export function construirUrlGoogleMaps(
  nombreComplejo?: string | null,
  direccion?: string | null,
): string {
  const consulta = [nombreComplejo, direccion]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`
}

export function formatearSets(sets: SetPartidoDto[]): string | null {
  if (!sets || sets.length === 0) return null
  return sets
    .slice()
    .sort((a, b) => a.numeroSet - b.numeroSet)
    .map((s) => {
      if (s.esSuperTiebreak && s.tiebreakPareja1 !== null && s.tiebreakPareja2 !== null) {
        return `ST ${s.tiebreakPareja1}-${s.tiebreakPareja2}`
      }
      if (s.tiebreakPareja1 !== null && s.tiebreakPareja2 !== null) {
        return `${s.gamesPareja1}-${s.gamesPareja2}(${Math.min(
          s.tiebreakPareja1,
          s.tiebreakPareja2,
        )})`
      }
      return `${s.gamesPareja1}-${s.gamesPareja2}`
    })
    .join(' · ')
}

export function etiquetaInstancia(instancia: string | null | undefined): string {
  if (!instancia) return ''
  return ETIQUETA_INSTANCIA_LLAVE[instancia as InstanciaLlave] || instancia
}

export interface GrupoRondaLlave<T> {
  instancia: string
  etiqueta: string
  partidos: T[]
}

export function agruparPartidosPorRonda<
  T extends { instanciaLlave: string | null; ordenEnLlave: number | null },
>(partidos: T[]): GrupoRondaLlave<T>[] {
  const mapa = new Map<string, T[]>()
  for (const partido of partidos) {
    if (!partido.instanciaLlave) continue
    const lista = mapa.get(partido.instanciaLlave)
    if (lista) {
      lista.push(partido)
    } else {
      mapa.set(partido.instanciaLlave, [partido])
    }
  }

  return Array.from(mapa.entries())
    .sort(([a], [b]) => {
      const oa = ORDEN_INSTANCIA_LLAVE[a as InstanciaLlave] ?? 99
      const ob = ORDEN_INSTANCIA_LLAVE[b as InstanciaLlave] ?? 99
      return oa - ob
    })
    .map(([instancia, lista]) => ({
      instancia,
      etiqueta: etiquetaInstancia(instancia),
      partidos: lista
        .slice()
        .sort((p1, p2) => (p1.ordenEnLlave ?? 0) - (p2.ordenEnLlave ?? 0)),
    }))
}
