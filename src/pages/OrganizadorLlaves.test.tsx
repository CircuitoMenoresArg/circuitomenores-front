import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import type { LlaveDetalleDto } from '../types/llaveDto'
import { OrganizadorEtapaPage } from './OrganizadorEtapaPage'

const ORG_USER = {
  id: 'profe-org-1',
  nombre: 'Profe Organizador',
  email: 'org@quilmes.ar',
  rol: 'Profesor',
}

const ETAPA_DETALLE = {
  id: 'etapa-1',
  nombre: 'Etapa 1 · Apertura Quilmes',
  anio: 2026,
  numeroEtapa: 1,
  organizadorId: 'profe-org-1',
  organizadorNombre: 'Profe Organizador',
  precioEscuelita: 12000,
  precioCompetencia: 15000,
  estado: 'EnCurso',
  publicada: true,
  createdAtUtc: '2026-12-01T12:00:00Z',
  categorias: [
    {
      id: 'ecat-d5',
      categoriaId: 'cat-d5',
      categoriaNombre: 'D5',
      tipoFormato: 'Escuelita4Games',
      orden: 1,
      cantidadZonas: 2,
      estado: 'ZonasCerradas',
    },
    {
      id: 'ecat-d4',
      categoriaId: 'cat-d4',
      categoriaNombre: 'D4',
      tipoFormato: 'Escuelita4Games',
      orden: 2,
      cantidadZonas: 2,
      estado: 'ZonasCerradas',
    },
  ],
}

const LLAVE_INICIAL_VACIA: LlaveDetalleDto = {
  etapaCategoriaId: 'ecat-d5',
  categoriaNombre: 'D5',
  tipoFormato: 'Escuelita4Games',
  estadoCategoria: 'ZonasCerradas',
  tamanoCuadro: 0,
  cantidadByes: 0,
  partidos: [],
}

const LLAVE_GENERADA: LlaveDetalleDto = {
  etapaCategoriaId: 'ecat-d5',
  categoriaNombre: 'D5',
  tipoFormato: 'Escuelita4Games',
  estadoCategoria: 'LlavesGeneradas',
  tamanoCuadro: 4,
  cantidadByes: 0,
  partidos: [
    {
      id: 'p-semi-1',
      etapaCategoriaId: 'ecat-d5',
      instanciaLlave: 'Semifinal',
      ordenEnLlave: 1,
      etiquetaOrigen1: '[1° Zona A]',
      etiquetaOrigen2: '[2° Zona B]',
      esBye: false,
      partidoSiguienteId: 'p-final',
      slotSiguiente: 1,
      pareja1Id: 'par-1',
      pareja1Nombre: 'Gómez / Pereyra',
      escuelita1Nombre: 'Quilmes',
      pareja2Id: 'par-2',
      pareja2Nombre: 'Díaz / Ruiz',
      escuelita2Nombre: 'Berazategui',
      etapaSedeJornadaId: null,
      sedeNombre: null,
      numeroCancha: null,
      fechaHoraProgramada: null,
      estado: 'Programado',
      parejaGanadoraId: null,
      observacion: null,
      concurrencyToken: 'tok-semi-1',
      sets: [],
    },
    {
      id: 'p-final',
      etapaCategoriaId: 'ecat-d5',
      instanciaLlave: 'Final',
      ordenEnLlave: 1,
      etiquetaOrigen1: 'Ganador Semi 1',
      etiquetaOrigen2: 'Ganador Semi 2',
      esBye: false,
      partidoSiguienteId: null,
      slotSiguiente: null,
      pareja1Id: null,
      pareja1Nombre: null,
      escuelita1Nombre: null,
      pareja2Id: null,
      pareja2Nombre: null,
      escuelita2Nombre: null,
      etapaSedeJornadaId: null,
      sedeNombre: null,
      numeroCancha: null,
      fechaHoraProgramada: null,
      estado: 'Programado',
      parejaGanadoraId: null,
      observacion: null,
      concurrencyToken: 'tok-final',
      sets: [],
    },
  ],
}

describe('Organizador Domingo (Llaves, Etiquetas, Promoción y Grillado Domingo)', () => {
  beforeEach(() => {
    window.localStorage.setItem('cm_access_token', 'jwt-org-domingo')
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('genera llave, edita etiquetas de primera ronda, promueve pareja, carga resultado y programa domingo', async () => {
    let generarLlaveBody: Record<string, unknown> | null = null
    let editarEtiquetasBody: Record<string, unknown> | null = null
    let promoverBody: Record<string, unknown> | null = null
    let generarGrilladoDomingoBody: Record<string, unknown> | null = null
    const deshacerUrls: string[] = []
    let estadoLlaveActual: LlaveDetalleDto = LLAVE_INICIAL_VACIA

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
                nombreComplejo: 'Quilmes Padel',
                direccion: 'Calchaquí 3400',
                jornadas: [
                  {
                    id: 'jor-sab',
                    fecha: '2026-12-12',
                    tipoJornada: 'SabadoZonas',
                    cantidadCanchas: 4,
                    horaInicio: '09:00:00',
                    horaInicioBreak: null,
                    horaFinBreak: null,
                    duracionTurnoMinutos: 40,
                    cerrada: true,
                  },
                  {
                    id: 'jor-dom',
                    fecha: '2026-12-13',
                    tipoJornada: 'DomingoLlaves',
                    cantidadCanchas: 4,
                    horaInicio: '09:00:00',
                    horaInicioBreak: null,
                    horaFinBreak: null,
                    duracionTurnoMinutos: 60,
                    cerrada: false,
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
      if (url.endsWith('/api/etapas/etapa-1/categorias/ecat-d5/llaves') && method === 'GET') {
        return Promise.resolve(
          new Response(JSON.stringify(estadoLlaveActual), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (
        url.endsWith('/api/etapas/etapa-1/categorias/ecat-d5/llaves/generar') &&
        method === 'POST'
      ) {
        generarLlaveBody = JSON.parse(String(init?.body || '{}'))
        estadoLlaveActual = LLAVE_GENERADA
        return Promise.resolve(
          new Response(JSON.stringify(estadoLlaveActual), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (
        url.endsWith('/api/etapas/etapa-1/categorias/ecat-d5/llaves/etiquetas') &&
        method === 'PUT'
      ) {
        editarEtiquetasBody = JSON.parse(String(init?.body || '{}'))
        estadoLlaveActual = {
          ...LLAVE_GENERADA,
          partidos: LLAVE_GENERADA.partidos.map((p) =>
            p.id === 'p-semi-1'
              ? { ...p, etiquetaOrigen2: '[2° Zona A]' }
              : p,
          ),
        }
        return Promise.resolve(
          new Response(JSON.stringify(estadoLlaveActual), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.includes('/api/etapas/etapa-1/parejas') && method === 'GET') {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'par-1',
                etapaCategoriaId: 'ecat-d5',
                categoriaNombre: 'D5',
                tipoFormato: 'Escuelita4Games',
                jugador1Id: 'j1',
                jugador1Nombre: 'Mateo Gómez',
                escuelita1Id: 'e1',
                escuelita1Nombre: 'Quilmes',
                precioJugador1: 12000,
                jugador2Id: 'j2',
                jugador2Nombre: 'Lucas Pereyra',
                escuelita2Id: 'e1',
                escuelita2Nombre: 'Quilmes',
                precioJugador2: 12000,
                zonaId: 'zona-a',
                posicionEnZona: 1,
                createdAtUtc: '2026-12-01T12:00:00Z',
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/llaves/promover') && method === 'POST') {
        promoverBody = JSON.parse(String(init?.body || '{}'))
        return Promise.resolve(
          new Response(
            JSON.stringify({
              parejaId: 'par-1',
              etapaCategoriaOrigenId: 'ecat-d5',
              etapaCategoriaDestinoId: 'ecat-d4',
              llaveOrigen: estadoLlaveActual,
              llaveDestino: {
                ...estadoLlaveActual,
                etapaCategoriaId: 'ecat-d4',
                categoriaNombre: 'D4',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (
        url.endsWith('/api/etapas/etapa-1/partidos/p-semi-1/resultado') &&
        method === 'PUT'
      ) {
        estadoLlaveActual = {
          ...estadoLlaveActual,
          partidos: [
            {
              ...estadoLlaveActual.partidos[0],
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
            {
              ...estadoLlaveActual.partidos[1],
              pareja1Id: 'par-1',
              pareja1Nombre: 'Gómez / Pereyra',
              escuelita1Nombre: 'Quilmes',
            },
          ],
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({ partido: estadoLlaveActual.partidos[0], tablaZona: null }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (
        url.includes('/api/etapas/etapa-1/partidos/p-semi-1/resultado') &&
        method === 'DELETE'
      ) {
        deshacerUrls.push(url)
        if (!url.includes('forzarResetLlave=true')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                status: 409,
                title: 'Conflicto en cascada',
                detail: 'El partido siguiente en la llave ya tiene resultado cargado.',
              }),
              { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
            ),
          )
        }

        estadoLlaveActual = LLAVE_GENERADA
        return Promise.resolve(
          new Response(
            JSON.stringify({
              partido: LLAVE_GENERADA.partidos[0],
              tablaZona: null,
              llaveActualizada: LLAVE_GENERADA,
              partidosReseteados: ['p-final'],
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
        generarGrilladoDomingoBody = JSON.parse(String(init?.body || '{}'))
        return Promise.resolve(
          new Response(
            JSON.stringify({
              totalAsignados: 2,
              totalSinDescanso: 0,
              turnos: [],
              sinAsignar: [],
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

    const navOrganizador = await screen.findByRole('navigation', {
      name: 'Organizador de etapa',
    })
    fireEvent.click(within(navOrganizador).getByRole('button', { name: /Llaves/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/Esta categoría todavía no tiene llaves generadas/i),
      ).toBeInTheDocument()
    })

    // Verificar que se eliminaron los checkboxes redundantes
    expect(
      screen.queryByText(/Subir potencia siguiente/i),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Regenerar si ya existe llave/i),
    ).not.toBeInTheDocument()

    // 1. Generar llave (un único botón inteligente que pasa a "Regenerar llave")
    fireEvent.click(screen.getByRole('button', { name: /Generar llave/i }))
    await waitFor(() => {
      expect(generarLlaveBody).toMatchObject({
        subirSiguiente: true,
        regenerarSiExisten: false,
      })
    })
    expect(screen.getAllByText('Gómez / Pereyra').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByRole('button', { name: /Regenerar llave/i }),
    ).toBeInTheDocument()

    // 2. Editar etiquetas de 1ra ronda en el árbol de cruces
    fireEvent.click(screen.getByRole('button', { name: /Editar cruces/i }))
    const inputsOrigen2 = screen.getAllByLabelText(/Origen 2 cruce/i)
    fireEvent.change(inputsOrigen2[0], { target: { value: '[2° Zona A]' } })
    fireEvent.click(screen.getByRole('button', { name: /Guardar cruces/i }))
    await waitFor(() => {
      expect(editarEtiquetasBody).toMatchObject({
        partidos: expect.arrayContaining([
          expect.objectContaining({
            partidoId: 'p-semi-1',
            etiquetaOrigen2: '[2° Zona A]',
          }),
        ]),
      })
    })
    expect(
      screen.getByText(/Cruces de primera ronda actualizados/i),
    ).toBeInTheDocument()

    // 3. Promover pareja Escuelita4Games a categoría superior (D4)
    fireEvent.click(
      screen.getByRole('button', { name: /Promover pareja a categoría superior/i }),
    )
    await waitFor(() => {
      expect(screen.getByLabelText(/Pareja a promover/i)).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Confirmar promoción/i }))
    await waitFor(() => {
      expect(promoverBody).toMatchObject({
        parejaId: 'par-1',
        etapaCategoriaDestinoId: 'ecat-d4',
      })
    })
    expect(screen.getByText(/Pareja promovida a D4/i)).toBeInTheDocument()

    // 4. Cargar resultado en semifinal y verificar propagación en Final
    const botonesCargar = screen.getAllByRole('button', { name: /^Cargar$/i })
    fireEvent.click(botonesCargar[0])
    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[0],
      { target: { value: '4' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[0],
      { target: { value: '2' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[1],
      { target: { value: '4' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[1],
      { target: { value: '1' } },
    )
    fireEvent.click(screen.getByRole('button', { name: /Revisar y confirmar/i }))
    fireEvent.click(screen.getByRole('button', { name: /Confirmar y guardar/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/Resultado guardado y avance de llave actualizado/i),
      ).toBeInTheDocument()
    })

    // 4b. Deshacer resultado con confirmación en cascada ante 409
    fireEvent.click(
      screen.getByRole('button', { name: /Deshacer resultado cruce #1/i }),
    )
    fireEvent.click(screen.getByRole('button', { name: /^Deshacer resultado$/i }))

    await waitFor(() => {
      expect(screen.getByText(/Confirmar reset en cascada/i)).toBeInTheDocument()
    })
    fireEvent.click(
      screen.getByRole('button', { name: /Sí, deshacer y resetear rondas/i }),
    )

    await waitFor(() => {
      expect(deshacerUrls).toHaveLength(2)
    })
    expect(deshacerUrls[1]).toContain('forzarResetLlave=true')
    expect(
      screen.getByText(/Resultado deshecho y 1 partido\(s\) siguiente\(s\) reseteado\(s\)/i),
    ).toBeInTheDocument()

    // 5. Saltar a Horarios del domingo y generar grillado DomingoLlaves (tipoJornada: 2)
    fireEvent.click(screen.getByRole('button', { name: /Horarios del domingo/i }))
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Generar grillado horario/i }),
      ).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Generar grillado horario/i }))
    await waitFor(() => {
      expect(generarGrilladoDomingoBody).toMatchObject({
        jornadaIds: ['jor-dom'],
        tipoJornada: 2,
      })
    })
  })
})
