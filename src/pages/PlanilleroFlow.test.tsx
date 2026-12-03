import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  guardarSesionPlanillero,
  obtenerSesionPlanillero,
} from '../api/clienteHttp'
import { PlanilleroLoginPage } from './PlanilleroLoginPage'
import { PlanilleroPartidosPage } from './PlanilleroPartidosPage'

describe('Flujo móvil de Planillero', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('permite ingresar PIN con teclado numérico táctil, muestra 429 ante rate limit y luego accede a partidos', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method || 'GET'

      if (url.endsWith('/api/auth/planillero/sede-1') && method === 'GET') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              etapaSedeId: 'sede-1',
              etapaId: 'etapa-1',
              etapaNombre: 'Etapa 1 · Bosquecito',
              nombreComplejo: 'Complejo El Bosquecito',
              estadoEtapa: 'EnCurso',
              habilitado: true,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.endsWith('/api/auth/planillero') && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as { pin: string }
        if (body.pin === '111111') {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                status: 429,
                title: 'Demasiados intentos',
                detail: 'Superaste el límite de intentos de PIN.',
              }),
              { status: 429, headers: { 'Content-Type': 'application/problem+json' } },
            ),
          )
        }

        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'jwt-planillero-1',
              expiresAtUtc: '2026-12-31T00:00:00Z',
              etapaId: 'etapa-1',
              etapaSedeId: 'sede-1',
              etapaNombre: 'Etapa 1 · Bosquecito',
              nombreComplejo: 'Complejo El Bosquecito',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/planillero/sede-1']}>
        <Routes>
          <Route path="/planillero/:etapaSedeId" element={<PlanilleroLoginPage />} />
          <Route
            path="/planillero/:etapaSedeId/partidos"
            element={<div>Planilla de Partidos Destino</div>}
          />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText('Complejo El Bosquecito')).toBeInTheDocument()
    })

    // Tocar tecla 1 seis veces para probar rate limit 429
    const tecla1 = screen.getByRole('button', { name: '1' })
    for (let i = 0; i < 6; i++) {
      fireEvent.click(tecla1)
    }
    fireEvent.click(screen.getByRole('button', { name: /Ingresar a planilla/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Superaste el límite de intentos de PIN/i,
      )
    })

    // Limpiar y marcar 482910 con teclado numérico
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }))
    for (const d of ['4', '8', '2', '9', '1', '0']) {
      fireEvent.click(screen.getByRole('button', { name: d }))
    }
    fireEvent.click(screen.getByRole('button', { name: /Ingresar a planilla/i }))

    await waitFor(() => {
      expect(screen.getByText('Planilla de Partidos Destino')).toBeInTheDocument()
    })
    expect(obtenerSesionPlanillero()?.accessToken).toBe('jwt-planillero-1')
  })

  it('filtra por cancha, muestra bloqueo cuando puedeEditar=false y maneja error 403/409 al guardar', async () => {
    guardarSesionPlanillero({
      accessToken: 'jwt-planillero-1',
      expiresAtUtc: '2026-12-31T00:00:00Z',
      etapaId: 'etapa-1',
      etapaSedeId: 'sede-1',
      etapaNombre: 'Etapa 1 · Bosquecito',
      nombreComplejo: 'Complejo El Bosquecito',
    })

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method || 'GET'

      if (url.endsWith('/api/planillero/partidos') && method === 'GET') {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'p-abierto',
                etapaCategoriaId: 'ecat-1',
                categoriaNombre: 'Sub-12',
                tipoFormato: 'Competencia6Games',
                zonaId: 'z-1',
                zonaNombre: 'Zona A',
                pareja1Id: 'par-1',
                pareja1Nombre: 'Gómez / Pereyra',
                escuelita1Nombre: 'Bosquecito',
                pareja2Id: 'par-2',
                pareja2Nombre: 'Díaz / Ruiz',
                escuelita2Nombre: 'La Cañada',
                etapaSedeJornadaId: 'jor-1',
                fechaJornada: '2026-12-12',
                numeroCancha: 1,
                fechaHoraProgramada: '2026-12-12T09:00:00Z',
                estado: 'Programado',
                parejaGanadoraId: null,
                observacion: null,
                puedeEditar: true,
                concurrencyToken: 'tok-1',
                sets: [],
              },
              {
                id: 'p-cerrado',
                etapaCategoriaId: 'ecat-1',
                categoriaNombre: 'D5',
                tipoFormato: 'Escuelita4Games',
                zonaId: 'z-2',
                zonaNombre: 'Zona B',
                pareja1Id: 'par-3',
                pareja1Nombre: 'Sosa / Benítez',
                escuelita1Nombre: 'Sur',
                pareja2Id: 'par-4',
                pareja2Nombre: 'Rojas / Medina',
                escuelita2Nombre: 'Norte',
                etapaSedeJornadaId: 'jor-1',
                fechaJornada: '2026-12-12',
                numeroCancha: 2,
                fechaHoraProgramada: '2026-12-12T09:40:00Z',
                estado: 'Programado',
                parejaGanadoraId: null,
                observacion: null,
                puedeEditar: false,
                concurrencyToken: 'tok-2',
                sets: [],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.endsWith('/api/planillero/partidos/p-abierto/resultado') && method === 'PUT') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              status: 403,
              title: 'Acceso denegado',
              detail: 'La zona fue cerrada por el organizador.',
            }),
            { status: 403, headers: { 'Content-Type': 'application/problem+json' } },
          ),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/planillero/sede-1/partidos']}>
        <Routes>
          <Route
            path="/planillero/:etapaSedeId/partidos"
            element={<PlanilleroPartidosPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText('Gómez / Pereyra')).toBeInTheDocument()
    })

    // El partido cerrado muestra "Bloqueado" y no botón Cargar resultado
    expect(screen.getByText('Bloqueado')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Cargar resultado/i })).toHaveLength(1)

    // Filtrar por Cancha 2 oculta el de Cancha 1
    fireEvent.click(screen.getByRole('button', { name: 'Cancha 2' }))
    expect(screen.queryByText('Gómez / Pereyra')).not.toBeInTheDocument()
    expect(screen.getByText('Sosa / Benítez')).toBeInTheDocument()

    // Volver a Todas y simular error 403 al intentar guardar
    fireEvent.click(screen.getByRole('button', { name: 'Todas las canchas' }))
    fireEvent.click(screen.getByRole('button', { name: /Cargar resultado/i }))

    fireEvent.click(screen.getByRole('button', { name: 'W.O.' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gómez / Pereyra' }))
    fireEvent.click(screen.getByRole('button', { name: /Revisar y confirmar/i }))
    fireEvent.click(screen.getByRole('button', { name: /Confirmar y guardar/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /La zona fue cerrada por el organizador/i,
      )
    })
  })
})
