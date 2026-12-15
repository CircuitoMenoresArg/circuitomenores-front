import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { ToastProvider } from '../components/ToastProvider'
import type { EventoActualizacionCategoriaDto } from '../types/publicDto'
import { InicioPublicoPage } from './InicioPublicoPage'

let capturedOnActualizacion: ((ev: EventoActualizacionCategoriaDto) => void) | null =
  null
let capturedOnEstadoCambio: ((estado: 'conectado' | 'desconectado') => void) | null =
  null

vi.mock('../realtime/torneoHubClient', () => ({
  suscribirCategoriaTiempoReal: vi.fn(
    (
      _etapaCategoriaId: string,
      callbacks: {
        onActualizacion: (ev: EventoActualizacionCategoriaDto) => void
        onEstadoCambio?: (estado: 'conectado' | 'desconectado') => void
      },
    ) => {
      capturedOnActualizacion = callbacks.onActualizacion
      capturedOnEstadoCambio = callbacks.onEstadoCambio ?? null
      callbacks.onEstadoCambio?.('conectado')
      return () => {
        capturedOnActualizacion = null
      }
    },
  ),
}))

describe('InicioPublicoPage (Vista Pública y Tiempo Real SignalR)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    capturedOnActualizacion = null
    capturedOnEstadoCambio = null
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resuelve apellidos reales en zonas, usa selector limpio de categoría, busca y actualiza el cuadro vía SignalR', async () => {
    let partidoFinalizado = false

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)

      if (url.endsWith('/api/public/etapas')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'etapa-1',
                nombre: 'Etapa 1 · Quilmes Open',
                anio: 2026,
                numeroEtapa: 1,
                estado: 'EnCurso',
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.endsWith('/api/public/etapas/etapa-1')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'etapa-1',
              nombre: 'Etapa 1 · Quilmes Open',
              anio: 2026,
              numeroEtapa: 1,
              estado: 'EnCurso',
              categorias: [
                {
                  id: 'ecat-1',
                  categoriaId: 'cat-1',
                  nombre: 'D5',
                  tipoFormato: 'Escuelita4Games',
                  orden: 1,
                  cantidadZonas: 1,
                  estado: 'LlavesGeneradas',
                },
                {
                  id: 'ecat-2',
                  categoriaId: 'cat-2',
                  nombre: 'Sub-14',
                  tipoFormato: 'Competencia6Games',
                  orden: 6,
                  cantidadZonas: 1,
                  estado: 'LlavesGeneradas',
                },
              ],
              sedes: [
                {
                  id: 'sede-1',
                  nombreComplejo: 'Quilmes Padel',
                  direccion: 'Av. Calchaquí 3400',
                  jornadas: [],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.includes('/zonas')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'zona-a',
                nombre: 'Zona A',
                cerrada: true,
                zonaCompleta: true,
                tabla: [
                  {
                    posicion: 1,
                    parejaId: 'par-1',
                    parejaNombre: 'Mateo Gómez / Lucas Pereyra',
                    pj: 1,
                    pg: 1,
                    pp: 0,
                    sf: 2,
                    sc: 0,
                    difSets: 2,
                    gf: 8,
                    gc: 3,
                    difGames: 5,
                    empatePendiente: false,
                  },
                  {
                    posicion: 2,
                    parejaId: 'par-2',
                    parejaNombre: 'Sofía Díaz / Valentina Ruiz',
                    pj: 1,
                    pg: 0,
                    pp: 1,
                    sf: 0,
                    sc: 2,
                    difSets: -2,
                    gf: 3,
                    gc: 8,
                    difGames: -5,
                    empatePendiente: false,
                  },
                ],
                partidos: [
                  {
                    id: 'p-zona-1',
                    etapaCategoriaId: 'ecat-1',
                    categoriaNombre: 'D5',
                    tipoFormato: 'Escuelita4Games',
                    zonaId: 'zona-a',
                    zonaNombre: 'Zona A',
                    instanciaLlave: null,
                    ordenEnLlave: null,
                    etiquetaOrigen1: null,
                    etiquetaOrigen2: null,
                    esBye: false,
                    partidoSiguienteId: null,
                    slotSiguiente: null,
                    pareja1Id: 'par-1',
                    pareja1Nombre: null,
                    escuelita1Nombre: null,
                    pareja2Id: 'par-2',
                    pareja2Nombre: null,
                    escuelita2Nombre: null,
                    etapaSedeId: 'sede-1',
                    sedeNombre: 'Quilmes Padel',
                    sedeDireccion: 'Av. Calchaquí 3400',
                    fechaJornada: '2026-12-12',
                    numeroCancha: 1,
                    fechaHoraProgramada: '2026-12-12T10:00:00Z',
                    estado: 'Finalizado',
                    parejaGanadoraId: 'par-1',
                    sets: [
                      {
                        numeroSet: 1,
                        gamesPareja1: 4,
                        gamesPareja2: 2,
                        tiebreakPareja1: null,
                        tiebreakPareja2: null,
                        esSuperTiebreak: false,
                      },
                      {
                        numeroSet: 2,
                        gamesPareja1: 4,
                        gamesPareja2: 1,
                        tiebreakPareja1: null,
                        tiebreakPareja2: null,
                        esSuperTiebreak: false,
                      },
                    ],
                  },
                ],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.includes('/llaves')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              etapaCategoriaId: 'ecat-1',
              categoriaNombre: 'D5',
              tipoFormato: 'Escuelita4Games',
              estadoCategoria: 'LlavesGeneradas',
              tamanoCuadro: 4,
              cantidadByes: 0,
              partidos: [
                {
                  id: 'p-semi-1',
                  etapaCategoriaId: 'ecat-1',
                  categoriaNombre: 'D5',
                  tipoFormato: 'Escuelita4Games',
                  zonaId: null,
                  zonaNombre: null,
                  instanciaLlave: 'Semifinal',
                  ordenEnLlave: 1,
                  etiquetaOrigen1: '[1° Zona A]',
                  etiquetaOrigen2: '[2° Zona B]',
                  esBye: false,
                  partidoSiguienteId: 'p-final',
                  slotSiguiente: 1,
                  pareja1Id: 'par-1',
                  pareja1Nombre: 'Mateo Gómez / Lucas Pereyra',
                  escuelita1Nombre: 'Quilmes',
                  pareja2Id: 'par-2',
                  pareja2Nombre: 'Sofía Díaz / Valentina Ruiz',
                  escuelita2Nombre: 'Lanús',
                  etapaSedeId: 'sede-1',
                  sedeNombre: 'Quilmes Padel',
                  sedeDireccion: 'Av. Calchaquí 3400',
                  fechaJornada: '2026-12-13',
                  numeroCancha: 2,
                  fechaHoraProgramada: '2026-12-13T15:00:00Z',
                  estado: partidoFinalizado ? 'Finalizado' : 'Programado',
                  parejaGanadoraId: partidoFinalizado ? 'par-1' : null,
                  sets: partidoFinalizado
                    ? [
                        {
                          numeroSet: 1,
                          gamesPareja1: 4,
                          gamesPareja2: 1,
                          tiebreakPareja1: null,
                          tiebreakPareja2: null,
                          esSuperTiebreak: false,
                        },
                        {
                          numeroSet: 2,
                          gamesPareja1: 4,
                          gamesPareja2: 2,
                          tiebreakPareja1: null,
                          tiebreakPareja2: null,
                          esSuperTiebreak: false,
                        },
                      ]
                    : [],
                },
                {
                  id: 'p-final',
                  etapaCategoriaId: 'ecat-1',
                  categoriaNombre: 'D5',
                  tipoFormato: 'Escuelita4Games',
                  zonaId: null,
                  zonaNombre: null,
                  instanciaLlave: 'Final',
                  ordenEnLlave: 1,
                  etiquetaOrigen1: 'Ganador Semi 1',
                  etiquetaOrigen2: 'Ganador Semi 2',
                  esBye: false,
                  partidoSiguienteId: null,
                  slotSiguiente: null,
                  pareja1Id: partidoFinalizado ? 'par-1' : null,
                  pareja1Nombre: partidoFinalizado
                    ? 'Mateo Gómez / Lucas Pereyra'
                    : null,
                  escuelita1Nombre: partidoFinalizado ? 'Quilmes' : null,
                  pareja2Id: null,
                  pareja2Nombre: null,
                  escuelita2Nombre: null,
                  etapaSedeId: 'sede-1',
                  sedeNombre: 'Quilmes Padel',
                  sedeDireccion: 'Av. Calchaquí 3400',
                  fechaJornada: '2026-12-13',
                  numeroCancha: 1,
                  fechaHoraProgramada: '2026-12-13T17:00:00Z',
                  estado: partidoFinalizado ? 'Finalizado' : 'Programado',
                  parejaGanadoraId: partidoFinalizado ? 'par-1' : null,
                  sets: [],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.includes('/api/public/etapas/etapa-1/horarios')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'p-semi-1',
                etapaCategoriaId: 'ecat-1',
                categoriaNombre: 'D5',
                tipoFormato: 'Escuelita4Games',
                zonaId: null,
                zonaNombre: null,
                instanciaLlave: 'Semifinal',
                ordenEnLlave: 1,
                etiquetaOrigen1: null,
                etiquetaOrigen2: null,
                esBye: false,
                partidoSiguienteId: null,
                slotSiguiente: null,
                pareja1Id: 'par-1',
                pareja1Nombre: 'Mateo Gómez / Lucas Pereyra',
                escuelita1Nombre: 'Quilmes',
                pareja2Id: 'par-2',
                pareja2Nombre: 'Sofía Díaz / Valentina Ruiz',
                escuelita2Nombre: 'Lanús',
                etapaSedeId: 'sede-1',
                sedeNombre: 'Quilmes Padel',
                sedeDireccion: 'Av. Calchaquí 3400',
                fechaJornada: '2026-12-13',
                numeroCancha: 2,
                fechaHoraProgramada: '2026-12-13T15:00:00Z',
                estado: partidoFinalizado ? 'Finalizado' : 'Programado',
                parejaGanadoraId: partidoFinalizado ? 'par-1' : null,
                sets: [],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.includes('/api/public/etapas/etapa-1/buscar')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              query: 'Quilmes',
              totalParejas: 1,
              parejas: [
                {
                  parejaId: 'par-1',
                  etapaCategoriaId: 'ecat-1',
                  categoriaNombre: 'D5',
                  categoriaLlaveNombre: 'D4',
                  zonaNombre: 'Zona A',
                  posicionEnZona: 1,
                  parejaNombre: 'Mateo Gómez / Lucas Pereyra',
                  escuelita1Nombre: 'Quilmes',
                  escuelita2Nombre: 'Quilmes',
                  partidos: [],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<InicioPublicoPage />} />
            <Route path="/etapas/:etapaId" element={<InicioPublicoPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText('Etapa 1 · Quilmes Open')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Zona A' })).toBeInTheDocument()
      expect(screen.getByText(/En vivo/i)).toBeInTheDocument()
    })

    // Verifica selector agrupado de categoría y resolución de apellidos en partidos de zona
    expect(screen.getByLabelText('Categoría')).toBeInTheDocument()
    expect(screen.queryByText('A definir')).not.toBeInTheDocument()
    expect(
      screen.getAllByText('Mateo Gómez / Lucas Pereyra').length,
    ).toBeGreaterThanOrEqual(2)
    expect(
      screen.getAllByText('Sofía Díaz / Valentina Ruiz').length,
    ).toBeGreaterThanOrEqual(2)
    expect(capturedOnEstadoCambio).not.toBeNull()
    expect(screen.getByRole('link', { name: /Ingresar/i })).toBeInTheDocument()

    // Buscar por escuelita
    fireEvent.change(
      screen.getByPlaceholderText(/Buscar por jugador, apellido o escuelita/i),
      { target: { value: 'Quilmes' } },
    )
    await waitFor(() => {
      expect(screen.getByText(/Promovida en llave a D4/i)).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Cerrar búsqueda/i }))

    // Cambiar a pestaña Llaves (árbol de cruces + tabla Partidos de las llaves) y recibir evento SignalR en vivo
    fireEvent.click(screen.getByRole('tab', { name: /Llaves/i }))
    expect(screen.getByRole('heading', { name: 'Semifinal' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Final' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /Partidos de las llaves/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'N° Partido' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Club / Sede' })).toBeInTheDocument()
    expect(screen.getAllByText('Quilmes Padel').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('dom 13, 12:00').length).toBeGreaterThanOrEqual(2)

    partidoFinalizado = true
    await act(async () => {
      capturedOnActualizacion?.({
        etapaId: 'etapa-1',
        etapaCategoriaId: 'ecat-1',
        tipoEvento: 'LlaveActualizada',
        timestampUtc: '2026-12-13T16:00:00Z',
      })
    })

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Campeón' })).toBeInTheDocument()
    })

    // Cambiar a Cronograma y verificar link de Google Maps ("Cómo llegar")
    fireEvent.click(screen.getByRole('tab', { name: /Cronograma/i }))
    expect(screen.getByText(/Av\. Calchaquí 3400/i)).toBeInTheDocument()
    const linksMaps = screen.getAllByRole('link', { name: /Cómo llegar/i })
    expect(linksMaps[0]).toHaveAttribute(
      'href',
      expect.stringContaining('https://www.google.com/maps/search/?api=1&query='),
    )
  })

  it('abre directamente categoría y pestaña por deep-link (?cat=...&tab=...), copia enlace con toast y muestra Maps en llaves', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    })

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/public/etapas')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'etapa-1',
                nombre: 'Etapa 1 · Quilmes Open',
                anio: 2026,
                numeroEtapa: 1,
                estado: 'EnCurso',
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.endsWith('/api/public/etapas/etapa-1')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'etapa-1',
              nombre: 'Etapa 1 · Quilmes Open',
              anio: 2026,
              numeroEtapa: 1,
              estado: 'EnCurso',
              categorias: [
                {
                  id: 'ecat-1',
                  categoriaId: 'cat-1',
                  nombre: 'D5',
                  tipoFormato: 'Escuelita4Games',
                  orden: 1,
                  cantidadZonas: 1,
                  estado: 'LlavesGeneradas',
                },
                {
                  id: 'ecat-2',
                  categoriaId: 'cat-2',
                  nombre: 'Sub-14',
                  tipoFormato: 'Competencia6Games',
                  orden: 6,
                  cantidadZonas: 1,
                  estado: 'LlavesGeneradas',
                },
              ],
              sedes: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.includes('/zonas')) {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.includes('/llaves')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              etapaCategoriaId: 'ecat-2',
              categoriaNombre: 'Sub-14',
              tipoFormato: 'Competencia6Games',
              estadoCategoria: 'LlavesGeneradas',
              tamanoCuadro: 2,
              cantidadByes: 0,
              partidos: [
                {
                  id: 'p-fin',
                  etapaCategoriaId: 'ecat-2',
                  categoriaNombre: 'Sub-14',
                  tipoFormato: 'Competencia6Games',
                  zonaId: null,
                  zonaNombre: null,
                  instanciaLlave: 'Final',
                  ordenEnLlave: 1,
                  etiquetaOrigen1: '[1° Zona A]',
                  etiquetaOrigen2: '[1° Zona B]',
                  esBye: false,
                  partidoSiguienteId: null,
                  slotSiguiente: null,
                  pareja1Id: 'par-1',
                  pareja1Nombre: 'Mateo Gómez / Lucas Pereyra',
                  escuelita1Nombre: 'Quilmes',
                  pareja2Id: 'par-2',
                  pareja2Nombre: 'Sofía Díaz / Valentina Ruiz',
                  escuelita2Nombre: 'Lanús',
                  etapaSedeId: 'sede-1',
                  sedeNombre: 'Quilmes Padel',
                  sedeDireccion: 'Av. Calchaquí 3400',
                  fechaJornada: '2026-12-13',
                  numeroCancha: 1,
                  fechaHoraProgramada: '2026-12-13T15:00:00Z',
                  estado: 'Programado',
                  parejaGanadoraId: null,
                  sets: [],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.includes('/horarios')) {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/etapas/etapa-1?cat=ecat-2&tab=llaves']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/etapas/:etapaId" element={<InicioPublicoPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByLabelText('Categoría')).toHaveValue('ecat-2')
      expect(screen.getByRole('tab', { name: /Llaves/i })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect(screen.getByText('Sub-14 · Cuadro de 2')).toBeInTheDocument()
    })

    // Link de Google Maps en tabla "Partidos de las llaves"
    const linkMapsLlaves = screen.getByRole('link', { name: /Cómo llegar/i })
    expect(linkMapsLlaves).toHaveAttribute(
      'href',
      expect.stringContaining('Quilmes%20Padel'),
    )

    // Copiar link dispara portapapeles con query params y toast
    fireEvent.click(screen.getByRole('button', { name: /Copiar link/i }))
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining('/etapas/etapa-1?cat=ecat-2&tab=llaves'),
      )
      expect(screen.getByText('Enlace copiado para compartir')).toBeInTheDocument()
    })
  })
})
