import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EtapaCategoriaDto } from '../types/etapaDto'
import type { PartidoHorarioDto } from '../types/horarioDto'
import type { SedeDto } from '../types/sedeDto'
import { OrganizadorHorariosTab } from './OrganizadorHorariosTab'

const CATEGORIAS: EtapaCategoriaDto[] = [
  {
    id: 'ecat-d5',
    categoriaId: 'cat-d5',
    categoriaNombre: 'D5',
    tipoFormato: 'Escuelita4Games',
    orden: 1,
    cantidadZonas: 2,
    estado: 'ZonasGeneradas',
  },
  {
    id: 'ecat-ca',
    categoriaId: 'cat-ca',
    categoriaNombre: 'Competencia A',
    tipoFormato: 'Competencia6Games',
    orden: 2,
    cantidadZonas: 1,
    estado: 'ZonasGeneradas',
  },
]

const SEDES: SedeDto[] = [
  {
    id: 'sede-1',
    etapaId: 'etapa-1',
    nombreComplejo: 'Vida Viva',
    direccion: 'Av. Calchaquí 1200',
    jornadas: [
      {
        id: 'jor-sab',
        fecha: '2026-12-12',
        tipoJornada: 'SabadoZonas',
        cantidadCanchas: 3,
        horaInicio: '09:00:00',
        horaInicioBreak: null,
        horaFinBreak: null,
        duracionTurnoMinutos: 40,
        cerrada: false,
      },
    ],
  },
]

const PARTIDOS_INICIALES: PartidoHorarioDto[] = [
  {
    partidoId: 'p-d5-1',
    etapaCategoriaId: 'ecat-d5',
    categoriaNombre: 'D5',
    tipoFormato: 'Escuelita4Games',
    zonaId: 'zona-a',
    zonaNombre: 'Zona A',
    pareja1Id: 'par-1',
    pareja1Nombre: 'Gómez / Pereyra',
    pareja2Id: 'par-2',
    pareja2Nombre: 'Díaz / Ruiz',
    etapaSedeId: null,
    sedeNombre: null,
    etapaSedeJornadaId: null,
    fechaJornada: null,
    numeroCancha: null,
    fechaHoraProgramada: null,
    estado: 'Programado',
    parejaGanadoraId: null,
    concurrencyToken: 'tok-1',
  },
  {
    partidoId: 'p-d5-2',
    etapaCategoriaId: 'ecat-d5',
    categoriaNombre: 'D5',
    tipoFormato: 'Escuelita4Games',
    zonaId: 'zona-b',
    zonaNombre: 'Zona B',
    pareja1Id: 'par-3',
    pareja1Nombre: 'Sosa / Benítez',
    pareja2Id: 'par-4',
    pareja2Nombre: 'Rojas / Medina',
    etapaSedeId: null,
    sedeNombre: null,
    etapaSedeJornadaId: null,
    fechaJornada: null,
    numeroCancha: null,
    fechaHoraProgramada: null,
    estado: 'Programado',
    parejaGanadoraId: null,
    concurrencyToken: 'tok-2',
  },
  {
    partidoId: 'p-ca-1',
    etapaCategoriaId: 'ecat-ca',
    categoriaNombre: 'Competencia A',
    tipoFormato: 'Competencia6Games',
    zonaId: 'zona-ca',
    zonaNombre: 'Zona A',
    pareja1Id: 'par-5',
    pareja1Nombre: 'Luna / Vera',
    pareja2Id: 'par-6',
    pareja2Nombre: 'Molina / Paz',
    etapaSedeId: 'sede-1',
    sedeNombre: 'Vida Viva',
    etapaSedeJornadaId: 'jor-sab',
    fechaJornada: '2026-12-12',
    numeroCancha: 1,
    fechaHoraProgramada: '2026-12-12T09:00:00-03:00',
    estado: 'Programado',
    parejaGanadoraId: null,
    concurrencyToken: 'tok-3',
  },
]

describe('OrganizadorHorariosTab (Opción B sin número de cancha)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asigna un bloque de categoría desde una hora elegida sin mostrar número de cancha y permite editar solo sede y hora', async () => {
    let estadoPartidos = PARTIDOS_INICIALES.map((p) => ({ ...p }))
    const putBodies: Array<{ partidoId: string; body: Record<string, unknown> }> = []

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method || 'GET'

      if (url.endsWith('/api/etapas/etapa-1/horarios') && method === 'GET') {
        return Promise.resolve(
          new Response(JSON.stringify(estadoPartidos), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }

      const matchPut = /\/api\/etapas\/etapa-1\/partidos\/([^/]+)\/horario$/.exec(url)
      if (matchPut && method === 'PUT') {
        const partidoId = matchPut[1]
        const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>
        putBodies.push({ partidoId, body })

        estadoPartidos = estadoPartidos.map((p) =>
          p.partidoId === partidoId
            ? {
                ...p,
                etapaSedeId: 'sede-1',
                sedeNombre: 'Vida Viva',
                etapaSedeJornadaId: String(body.etapaSedeJornadaId),
                fechaJornada: '2026-12-12',
                numeroCancha: Number(body.numeroCancha),
                fechaHoraProgramada: String(body.fechaHoraProgramada),
              }
            : p,
        )

        const actualizado = estadoPartidos.find((p) => p.partidoId === partidoId)
        return Promise.resolve(
          new Response(JSON.stringify(actualizado), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <OrganizadorHorariosTab
        etapaId="etapa-1"
        categorias={CATEGORIAS}
        sedes={SEDES}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('Sin horario asignado (2)')).toBeInTheDocument()
    })

    // No debe mostrarse "Cancha 1" en ningún lado del cronograma
    expect(screen.queryByText(/Cancha \d/i)).not.toBeInTheDocument()

    // Elegir categoría D5 + Zona A + hora 10:00
    fireEvent.change(screen.getByLabelText('Categoría'), {
      target: { value: 'ecat-d5' },
    })

    await waitFor(() => {
      expect(screen.getByLabelText('Zona')).toBeInTheDocument()
    })
    fireEvent.change(screen.getByLabelText('Zona'), {
      target: { value: 'Zona A' },
    })
    fireEvent.change(screen.getByLabelText('Desde las'), {
      target: { value: '10:00' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Asignar horarios/i }))

    await waitFor(() => {
      expect(putBodies).toHaveLength(1)
    })

    expect(putBodies[0]).toEqual({
      partidoId: 'p-d5-1',
      body: {
        etapaSedeJornadaId: 'jor-sab',
        numeroCancha: 1,
        fechaHoraProgramada: '2026-12-12T10:00:00-03:00',
        concurrencyToken: 'tok-1',
      },
    })

    await waitFor(() => {
      expect(screen.getByText('10:00 hs')).toBeInTheDocument()
    })

    // Abrir modal individual en el partido restante sin horario y verificar que NO pide cancha
    fireEvent.click(screen.getByRole('button', { name: /Poner horario/i }))
    expect(screen.getByText('Editar sede y horario')).toBeInTheDocument()
    expect(screen.queryByLabelText(/cancha/i)).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Hora'), {
      target: { value: '09:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Guardar horario/i }))

    await waitFor(() => {
      expect(putBodies).toHaveLength(2)
    })

    // A las 09:00 ya está p-ca-1 usando cupo 1, así que envía cupo 2 por debajo
    expect(putBodies[1]).toEqual({
      partidoId: 'p-d5-2',
      body: {
        etapaSedeJornadaId: 'jor-sab',
        numeroCancha: 2,
        fechaHoraProgramada: '2026-12-12T09:00:00-03:00',
        concurrencyToken: 'tok-2',
      },
    })
  })
})
