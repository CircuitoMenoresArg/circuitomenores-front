import type { PartidoHorarioDto } from '../types/horarioDto'
import type { JornadaDto } from '../types/sedeDto'

export type JornadaDisponible = JornadaDto & {
  sedeId: string
  sedeNombre: string
}

const OFFSET_ARGENTINA_MINUTOS = -180

export function extraerHoraLocalHHmm(iso: string | null | undefined): string {
  if (!iso) return ''
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return ''
  const d = new Date(ms + OFFSET_ARGENTINA_MINUTOS * 60_000)
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

export function construirFechaHoraArgentinaIso(
  fechaJornada: string,
  horaHHmm: string,
): string {
  const match = /^(\d{2}:\d{2})/.exec(horaHHmm.trim())
  const horaLimpia = match ? match[1] : horaHHmm.trim()
  return `${fechaJornada}T${horaLimpia}:00-03:00`
}

export function minutosDesdeMedianoche(hhmm: string): number {
  const partes = hhmm.trim().split(':')
  const horas = Number(partes[0] ?? 0)
  const minutos = Number(partes[1] ?? 0)
  if (Number.isNaN(horas) || Number.isNaN(minutos)) return 0
  return horas * 60 + minutos
}

export function formatearMinutosHHmm(totalMinutos: number): string {
  const hh = String(Math.floor(totalMinutos / 60)).padStart(2, '0')
  const mm = String(totalMinutos % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function seSolapan(
  iniA: number,
  finA: number,
  iniB: number,
  finB: number,
): boolean {
  return iniA < finB && finA > iniB
}

export function buscarCanchaLibre(params: {
  jornada: JornadaDisponible
  inicioIso: string
  partidosExistentes: PartidoHorarioDto[]
  excluirPartidoId?: string
}): number | null {
  const { jornada, inicioIso, partidosExistentes, excluirPartidoId } = params
  const inicioMs = Date.parse(inicioIso)
  if (Number.isNaN(inicioMs)) return null
  const duracionMs = Math.max(1, jornada.duracionTurnoMinutos) * 60_000
  const finMs = inicioMs + duracionMs

  const canchasOcupadas = new Set<number>()
  for (const otro of partidosExistentes) {
    if (otro.partidoId === excluirPartidoId) continue
    if (otro.etapaSedeJornadaId !== jornada.id) continue
    if (otro.numeroCancha === null || !otro.fechaHoraProgramada) continue

    const otroIni = Date.parse(otro.fechaHoraProgramada)
    if (Number.isNaN(otroIni)) continue
    const otroFin = otroIni + duracionMs

    if (seSolapan(inicioMs, finMs, otroIni, otroFin)) {
      canchasOcupadas.add(otro.numeroCancha)
    }
  }

  for (let cancha = 1; cancha <= jornada.cantidadCanchas; cancha++) {
    if (!canchasOcupadas.has(cancha)) {
      return cancha
    }
  }

  return null
}

interface SlotOcupado {
  partidoId: string
  jornadaId: string | null
  numeroCancha: number | null
  inicioMs: number
  finMs: number
  pareja1Id: string | null
  pareja2Id: string | null
}

function compartePareja(
  partido: PartidoHorarioDto,
  ocupado: SlotOcupado,
): boolean {
  const parejasPartido = [partido.pareja1Id, partido.pareja2Id].filter(
    (id): id is string => Boolean(id),
  )
  if (parejasPartido.length === 0) return false
  return parejasPartido.some(
    (id) => id === ocupado.pareja1Id || id === ocupado.pareja2Id,
  )
}

export interface AsignacionBloqueItem {
  partido: PartidoHorarioDto
  numeroCancha: number
  fechaHoraProgramada: string
}

export function calcularAsignacionBloque(params: {
  partidosObjetivo: PartidoHorarioDto[]
  partidosExistentes: PartidoHorarioDto[]
  jornada: JornadaDisponible
  horaDesdeHHmm: string
}): {
  asignaciones: AsignacionBloqueItem[]
  sinLugar: PartidoHorarioDto[]
} {
  const { partidosObjetivo, partidosExistentes, jornada, horaDesdeHHmm } = params
  const duracionMin = Math.max(1, jornada.duracionTurnoMinutos)
  const duracionMs = duracionMin * 60_000

  const idsObjetivo = new Set(partidosObjetivo.map((p) => p.partidoId))

  const ocupados: SlotOcupado[] = []
  for (const p of partidosExistentes) {
    if (idsObjetivo.has(p.partidoId)) continue
    if (!p.fechaHoraProgramada) continue
    const ini = Date.parse(p.fechaHoraProgramada)
    if (Number.isNaN(ini)) continue
    ocupados.push({
      partidoId: p.partidoId,
      jornadaId: p.etapaSedeJornadaId,
      numeroCancha: p.numeroCancha,
      inicioMs: ini,
      finMs: ini + duracionMs,
      pareja1Id: p.pareja1Id,
      pareja2Id: p.pareja2Id,
    })
  }

  const breakIni = jornada.horaInicioBreak
    ? minutosDesdeMedianoche(jornada.horaInicioBreak)
    : null
  const breakFin = jornada.horaFinBreak
    ? minutosDesdeMedianoche(jornada.horaFinBreak)
    : null

  const horaInicioJornadaMin = minutosDesdeMedianoche(jornada.horaInicio)
  const horaDesdeMin = Math.max(
    horaInicioJornadaMin,
    minutosDesdeMedianoche(horaDesdeHHmm),
  )

  const franjas: Array<{ horaHHmm: string; iso: string; inicioMs: number; finMs: number }> =
    []

  for (
    let min = horaDesdeMin;
    min <= 23 * 60 && min + duracionMin <= 24 * 60;
    min += duracionMin
  ) {
    if (
      breakIni !== null &&
      breakFin !== null &&
      seSolapan(min, min + duracionMin, breakIni, breakFin)
    ) {
      continue
    }
    const horaHHmm = formatearMinutosHHmm(min)
    const iso = construirFechaHoraArgentinaIso(jornada.fecha, horaHHmm)
    const inicioMs = Date.parse(iso)
    if (Number.isNaN(inicioMs)) continue
    franjas.push({
      horaHHmm,
      iso,
      inicioMs,
      finMs: inicioMs + duracionMs,
    })
  }

  const asignaciones: AsignacionBloqueItem[] = []
  const sinLugar: PartidoHorarioDto[] = []

  function primeraCanchaLibreEnFranja(inicioMs: number, finMs: number): number | null {
    const canchasOcupadas = new Set<number>()
    for (const o of ocupados) {
      if (o.jornadaId !== jornada.id || o.numeroCancha === null) continue
      if (seSolapan(inicioMs, finMs, o.inicioMs, o.finMs)) {
        canchasOcupadas.add(o.numeroCancha)
      }
    }
    for (let c = 1; c <= jornada.cantidadCanchas; c++) {
      if (!canchasOcupadas.has(c)) return c
    }
    return null
  }

  function parejaDisponibleEnFranja(
    partido: PartidoHorarioDto,
    inicioMs: number,
    finMs: number,
    conDescanso: boolean,
  ): boolean {
    const margen = conDescanso ? duracionMs : 0
    const iniConMargen = inicioMs - margen
    const finConMargen = finMs + margen

    for (const o of ocupados) {
      if (!compartePareja(partido, o)) continue
      if (seSolapan(iniConMargen, finConMargen, o.inicioMs, o.finMs)) {
        return false
      }
    }
    return true
  }

  for (const partido of partidosObjetivo) {
    let asignado: {
      numeroCancha: number
      iso: string
      inicioMs: number
      finMs: number
    } | null = null

    for (const conDescanso of [true, false]) {
      for (const franja of franjas) {
        const canchaLibre = primeraCanchaLibreEnFranja(franja.inicioMs, franja.finMs)
        if (canchaLibre === null) continue
        if (
          !parejaDisponibleEnFranja(partido, franja.inicioMs, franja.finMs, conDescanso)
        ) {
          continue
        }
        asignado = {
          numeroCancha: canchaLibre,
          iso: franja.iso,
          inicioMs: franja.inicioMs,
          finMs: franja.finMs,
        }
        break
      }
      if (asignado) break
    }

    if (!asignado) {
      sinLugar.push(partido)
      continue
    }

    ocupados.push({
      partidoId: partido.partidoId,
      jornadaId: jornada.id,
      numeroCancha: asignado.numeroCancha,
      inicioMs: asignado.inicioMs,
      finMs: asignado.finMs,
      pareja1Id: partido.pareja1Id,
      pareja2Id: partido.pareja2Id,
    })

    asignaciones.push({
      partido,
      numeroCancha: asignado.numeroCancha,
      fechaHoraProgramada: asignado.iso,
    })
  }

  return { asignaciones, sinLugar }
}
