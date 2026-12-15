import { describe, expect, it } from 'vitest'
import type { PartidoHorarioDto } from '../types/horarioDto'
import {
  buscarCanchaLibre,
  calcularAsignacionBloque,
  construirFechaHoraArgentinaIso,
  extraerHoraLocalHHmm,
  type JornadaDisponible,
} from './asignacionHorarios'
import { formatearDiaHoraCorto } from './formatoMoneda'

const JORNADA_BASE: JornadaDisponible = {
  id: 'jor-1',
  sedeId: 'sede-1',
  sedeNombre: 'Vida Viva',
  fecha: '2026-12-12',
  tipoJornada: 'SabadoZonas',
  cantidadCanchas: 2,
  horaInicio: '09:00:00',
  horaInicioBreak: '13:00:00',
  horaFinBreak: '14:00:00',
  duracionTurnoMinutos: 40,
  cerrada: false,
}

function crearPartido(
  id: string,
  pareja1Id: string,
  pareja2Id: string,
  extra: Partial<PartidoHorarioDto> = {},
): PartidoHorarioDto {
  return {
    partidoId: id,
    etapaCategoriaId: 'ecat-1',
    categoriaNombre: 'D5',
    tipoFormato: 'Escuelita4Games',
    zonaId: 'zona-a',
    zonaNombre: 'Zona A',
    pareja1Id,
    pareja1Nombre: `Pareja ${pareja1Id}`,
    pareja2Id,
    pareja2Nombre: `Pareja ${pareja2Id}`,
    etapaSedeId: null,
    sedeNombre: null,
    etapaSedeJornadaId: null,
    fechaJornada: null,
    numeroCancha: null,
    fechaHoraProgramada: null,
    estado: 'Programado',
    parejaGanadoraId: null,
    concurrencyToken: `tok-${id}`,
    ...extra,
  }
}

describe('asignacionHorarios', () => {
  it('convierte fechas y horas con offset -03:00 de manera determinista', () => {
    const iso = construirFechaHoraArgentinaIso('2026-12-12', '10:40')
    expect(iso).toBe('2026-12-12T10:40:00-03:00')
    expect(extraerHoraLocalHHmm(iso)).toBe('10:40')
    expect(extraerHoraLocalHHmm('2026-12-12T13:40:00Z')).toBe('10:40')
    expect(formatearDiaHoraCorto(iso)).toBe('sáb 12, 10:40')
    expect(formatearDiaHoraCorto('2026-12-13T11:00:00Z')).toBe('dom 13, 08:00')
    expect(formatearDiaHoraCorto(null)).toBe('A confirmar')
  })

  it('buscarCanchaLibre devuelve el primer cupo libre y null cuando está lleno', () => {
    const inicio = construirFechaHoraArgentinaIso('2026-12-12', '09:00')
    const p1 = crearPartido('p1', 'a', 'b', {
      etapaSedeJornadaId: 'jor-1',
      numeroCancha: 1,
      fechaHoraProgramada: inicio,
    })
    const p2 = crearPartido('p2', 'c', 'd', {
      etapaSedeJornadaId: 'jor-1',
      numeroCancha: 2,
      fechaHoraProgramada: inicio,
    })

    expect(
      buscarCanchaLibre({
        jornada: JORNADA_BASE,
        inicioIso: inicio,
        partidosExistentes: [p1],
      }),
    ).toBe(2)

    expect(
      buscarCanchaLibre({
        jornada: JORNADA_BASE,
        inicioIso: inicio,
        partidosExistentes: [p1, p2],
      }),
    ).toBeNull()

    expect(
      buscarCanchaLibre({
        jornada: JORNADA_BASE,
        inicioIso: inicio,
        partidosExistentes: [p1, p2],
        excluirPartidoId: 'p1',
      }),
    ).toBe(1)
  })

  it('calcularAsignacionBloque respeta horaDesde, saltea break y usa cupos simultáneos sin solapar parejas', () => {
    const p1 = crearPartido('p1', 'par-1', 'par-2')
    const p2 = crearPartido('p2', 'par-3', 'par-4')
    const p3 = crearPartido('p3', 'par-1', 'par-3')

    const { asignaciones, sinLugar } = calcularAsignacionBloque({
      partidosObjetivo: [p1, p2, p3],
      partidosExistentes: [],
      jornada: JORNADA_BASE,
      horaDesdeHHmm: '12:20',
    })

    expect(sinLugar).toHaveLength(0)
    expect(asignaciones).toHaveLength(3)

    // p1 y p2 arrancan juntos a las 12:20 en cupos 1 y 2
    expect(extraerHoraLocalHHmm(asignaciones[0].fechaHoraProgramada)).toBe('12:20')
    expect(asignaciones[0].numeroCancha).toBe(1)
    expect(extraerHoraLocalHHmm(asignaciones[1].fechaHoraProgramada)).toBe('12:20')
    expect(asignaciones[1].numeroCancha).toBe(2)

    // 13:00 y 13:40 caen dentro del break 13:00-14:00, por lo que p3 pasa a 14:20
    expect(extraerHoraLocalHHmm(asignaciones[2].fechaHoraProgramada)).toBe('14:20')
  })
})
