import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { OrganizadorEtapaPage } from './OrganizadorEtapaPage'

const ORG_USER = {
  id: 'profe-org-1',
  nombre: 'Profe Organizador',
  email: 'org@bosquecito.ar',
  rol: 'Profesor',
}

const ETAPA_DETALLE = {
  id: 'etapa-1',
  nombre: 'Etapa 1 · Bosquecito',
  anio: 2026,
  numeroEtapa: 1,
  organizadorId: 'profe-org-1',
  organizadorNombre: 'Profe Organizador',
  precioEscuelita: 12000,
  precioCompetencia: 15000,
  estado: 'InscripcionCerrada',
  publicada: true,
  createdAtUtc: '2026-12-01T12:00:00Z',
  categorias: [
    {
      id: 'ecat-1',
      categoriaId: 'cat-1',
      categoriaNombre: 'Sub-12',
      tipoFormato: 'Competencia6Games',
      orden: 1,
      cantidadZonas: 2,
      estado: 'ZonasGeneradas',
    },
  ],
}

const ZONAS_EMPATE = [
  {
    id: 'zona-a',
    etapaCategoriaId: 'ecat-1',
    nombre: 'Zona A',
    cerrada: false,
    desempateManualAplicado: false,
    motivoDesempateManual: null,
    concurrencyToken: 'tok-z-a',
    parejas: [
      {
        id: 'par-1',
        jugador1Nombre: 'Mateo Gómez',
        escuelita1Nombre: 'Bosquecito',
        jugador2Nombre: 'Lucas Pereyra',
        escuelita2Nombre: 'Bosquecito',
        posicionEnZona: null,
      },
      {
        id: 'par-2',
        jugador1Nombre: 'Sofía Díaz',
        escuelita1Nombre: 'La Cañada',
        jugador2Nombre: 'Valentina Ruiz',
        escuelita2Nombre: 'La Cañada',
        posicionEnZona: null,
      },
    ],
    partidos: [
      {
        id: 'partido-null-names',
        etapaCategoriaId: 'ecat-1',
        zonaId: 'zona-a',
        pareja1Id: 'par-1',
        pareja1Nombre: null,
        pareja2Id: 'par-2',
        pareja2Nombre: null,
        etapaSedeJornadaId: null,
        sedeNombre: null,
        numeroCancha: null,
        fechaHoraProgramada: null,
        estado: 'Programado',
        parejaGanadoraId: null,
        observacion: null,
        concurrencyToken: 'tok-p-1',
        sets: [],
      },
    ],
    tabla: {
      zonaCompleta: true,
      requiereDesempate: true,
      gruposEmpatados: [['par-1', 'par-2']],
      filas: [
        {
          posicion: 1,
          parejaId: 'par-1',
          parejaNombre: 'Gómez / Pereyra',
          pj: 2,
          pg: 1,
          pp: 1,
          sf: 2,
          sc: 2,
          difSets: 0,
          gf: 18,
          gc: 18,
          difGames: 0,
          empatePendiente: true,
        },
        {
          posicion: 1,
          parejaId: 'par-2',
          parejaNombre: 'Díaz / Ruiz',
          pj: 2,
          pg: 1,
          pp: 1,
          sf: 2,
          sc: 2,
          difSets: 0,
          gf: 18,
          gc: 18,
          difGames: 0,
          empatePendiente: true,
        },
      ],
    },
  },
  {
    id: 'zona-b',
    etapaCategoriaId: 'ecat-1',
    nombre: 'Zona B',
    cerrada: false,
    desempateManualAplicado: false,
    motivoDesempateManual: null,
    concurrencyToken: 'tok-z-b',
    parejas: [
      {
        id: 'par-3',
        jugador1Nombre: 'Tomás Sosa',
        escuelita1Nombre: 'Sur',
        jugador2Nombre: 'Franco Benítez',
        escuelita2Nombre: 'Sur',
        posicionEnZona: null,
      },
    ],
    partidos: [],
    tabla: {
      zonaCompleta: false,
      requiereDesempate: true,
      gruposEmpatados: [],
      filas: [
        {
          posicion: 1,
          parejaId: 'par-3',
          parejaNombre: 'Sosa / Benítez',
          pj: 0,
          pg: 0,
          pp: 0,
          sf: 0,
          sc: 0,
          difSets: 0,
          gf: 0,
          gc: 0,
          difGames: 0,
          empatePendiente: true,
        },
      ],
    },
  },
]

describe('Organizador Sábado (Zonas, Desempate Manual, Jornada y Grillado)', () => {
  beforeEach(() => {
    window.localStorage.setItem('cm_access_token', 'jwt-org-sabado')
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('reubica parejas, cierra zona con desempate manual, genera grillado y cierra jornada', async () => {
    let cerrarZonaBody: Record<string, unknown> | null = null
    let generarGrilladoBody: Record<string, unknown> | null = null
    let reubicarBody: Record<string, unknown> | null = null
    let jornadaCerrada = false

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method || 'GET'

      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(ORG_USER), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1')) {
        return Promise.resolve(
          new Response(JSON.stringify(ETAPA_DETALLE), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/sedes')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'sede-1',
                etapaId: 'etapa-1',
                nombreComplejo: 'Sede Central',
                direccion: 'Av. Pavón 1200',
                jornadas: [
                  {
                    id: 'jor-1',
                    fecha: '2026-12-12',
                    tipoJornada: 'SabadoZonas',
                    cantidadCanchas: 4,
                    horaInicio: '09:00:00',
                    horaInicioBreak: null,
                    horaFinBreak: null,
                    duracionTurnoMinutos: 40,
                    cerrada: jornadaCerrada,
                  },
                ],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/finanzas/resumen')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              etapaId: 'etapa-1',
              totalACobrar: 0,
              pagadoEfectivo: 0,
              pagadoTransferencia: 0,
              totalPagado: 0,
              saldoPendiente: 0,
              escuelitas: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.includes('/api/etapas/etapa-1/pagos')) {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/categorias/ecat-1/zonas') && method === 'GET') {
        return Promise.resolve(
          new Response(JSON.stringify(ZONAS_EMPATE), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (
        url.endsWith('/api/etapas/etapa-1/categorias/ecat-1/zonas/reubicar') &&
        method === 'PUT'
      ) {
        reubicarBody = JSON.parse(String(init?.body || '{}'))
        return Promise.resolve(
          new Response(JSON.stringify(ZONAS_EMPATE), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/zonas/zona-a/cerrar') && method === 'POST') {
        cerrarZonaBody = JSON.parse(String(init?.body || '{}'))
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...ZONAS_EMPATE[0],
              cerrada: true,
              desempateManualAplicado: true,
              motivoDesempateManual: cerrarZonaBody?.motivoDesempateManual,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.includes('/api/etapas/etapa-1/horarios') && method === 'GET') {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/horarios/generar') && method === 'POST') {
        generarGrilladoBody = JSON.parse(String(init?.body || '{}'))
        return Promise.resolve(
          new Response(
            JSON.stringify({
              totalAsignados: 4,
              totalSinDescanso: 0,
              turnos: [],
              sinAsignar: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/sedes/sede-1/jornadas/jor-1/cerrar')) {
        jornadaCerrada = true
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'jor-1',
              fecha: '2026-12-12',
              tipoJornada: 'SabadoZonas',
              cantidadCanchas: 4,
              horaInicio: '09:00:00',
              horaInicioBreak: null,
              horaFinBreak: null,
              duracionTurnoMinutos: 40,
              cerrada: true,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/organizador/etapas/etapa-1']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/organizador/etapas/:etapaId"
              element={<OrganizadorEtapaPage />}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Zonas/i })).toBeInTheDocument()
    })

    // Verificar sidebar fija al viewport y menú contextual de Organizador de etapa
    const navOrganizador = screen.getByRole('navigation', { name: 'Organizador de etapa' })
    const asideSidebar = navOrganizador.closest('aside')
    expect(asideSidebar).toHaveClass('md:sticky', 'md:h-screen')
    expect(within(navOrganizador).getByRole('button', { name: /Configuración/i })).toBeInTheDocument()
    expect(within(navOrganizador).getByRole('button', { name: /Sedes y PIN/i })).toBeInTheDocument()
    expect(within(navOrganizador).getByRole('button', { name: /Zonas/i })).toBeInTheDocument()
    expect(within(navOrganizador).getByRole('button', { name: /Horarios/i })).toBeInTheDocument()
    expect(within(navOrganizador).getByRole('button', { name: /Caja/i })).toBeInTheDocument()

    // 1. Zonas: cambiar desde la sidebar contextual, verificar resolución de nombres y empate solo en zona completa
    fireEvent.click(within(navOrganizador).getByRole('button', { name: /Zonas/i }))
    await waitFor(() => {
      expect(screen.getByText('Zona A')).toBeInTheDocument()
    })

    expect(screen.queryByText('Pareja 1')).not.toBeInTheDocument()
    expect(screen.queryByText('Pareja 2')).not.toBeInTheDocument()
    expect(screen.getAllByText('Gómez / Pereyra').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Díaz / Ruiz').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText(/Hay empate absoluto sin resolver/i)).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /Reubicar/i }))
    fireEvent.click(screen.getByRole('button', { name: /Guardar reubicación/i }))
    await waitFor(() => {
      expect(reubicarBody).not.toBeNull()
    })

    const botonesCerrarZona = screen.getAllByRole('button', { name: /Cerrar zona/i })
    fireEvent.click(botonesCerrarZona[0])
    expect(
      screen.getByText(/Ordená manualmente la tabla con las flechas/i),
    ).toBeInTheDocument()

    // Invertir orden manual (subir a Díaz / Ruiz)
    fireEvent.click(screen.getByRole('button', { name: /Subir a Díaz \/ Ruiz/i }))
    fireEvent.change(screen.getByLabelText(/Motivo de desempate manual/i), {
      target: { value: 'Sorteo en mesa' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Confirmar cierre de zona/i }))

    await waitFor(() => {
      expect(cerrarZonaBody).toMatchObject({
        ordenManualParejas: ['par-2', 'par-1'],
        motivoDesempateManual: 'Sorteo en mesa',
        concurrencyToken: 'tok-z-a',
      })
    })

    // 2. Horarios: generar grillado
    fireEvent.click(screen.getByRole('tab', { name: /Horarios/i }))
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Generar grillado horario/i }),
      ).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Generar grillado horario/i }))

    await waitFor(() => {
      expect(generarGrilladoBody).toMatchObject({
        jornadaIds: ['jor-1'],
        descansoTurnos: 1,
      })
    })
    expect(screen.getByText(/4 partidos asignados/i)).toBeInTheDocument()

    // 3. Sedes y PIN: cerrar jornada
    fireEvent.click(screen.getByRole('tab', { name: /Sedes y PIN/i }))
    fireEvent.click(screen.getByRole('button', { name: /Cerrar jornada/i }))
    const botonesCerrarJornada = screen.getAllByRole('button', { name: 'Cerrar jornada' })
    fireEvent.click(botonesCerrarJornada[botonesCerrarJornada.length - 1])

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Reabrir jornada/i }),
      ).toBeInTheDocument()
    })
  })
})
