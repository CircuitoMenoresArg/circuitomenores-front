import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { ProfeInscripcionPage } from './ProfeInscripcionPage'

const PROFE_USER = {
  id: 'profe-1',
  nombre: 'Profe Bosquecito',
  email: 'profe@bosquecito.ar',
  rol: 'Profesor',
}

const ETAPA_DETALLE = {
  id: 'etapa-1',
  nombre: 'Etapa 1 · Bosquecito',
  anio: 2026,
  numeroEtapa: 1,
  organizadorId: 'otro-org',
  organizadorNombre: 'Org',
  precioEscuelita: 12000,
  precioCompetencia: 15000,
  estado: 'InscripcionAbierta',
  publicada: true,
  createdAtUtc: '2026-12-01T12:00:00Z',
  categorias: [
    {
      id: 'ecat-1',
      categoriaId: 'cat-1',
      categoriaNombre: 'Sub-12',
      tipoFormato: 'Competencia6Games',
      orden: 1,
      cantidadZonas: 0,
      estado: 'Pendiente',
    },
  ],
}

const ESCUELITAS = [
  {
    id: 'esc-1',
    nombre: 'Escuelita Bosquecito',
    localidad: 'Lomas',
    profesorId: 'profe-1',
    profesorNombre: 'Profe Bosquecito',
  },
  {
    id: 'esc-2',
    nombre: 'Club La Cañada',
    localidad: 'Adrogué',
    profesorId: 'profe-2',
    profesorNombre: 'Profe Cañada',
  },
]

const MIS_JUGADORES = [
  {
    id: 'jug-1',
    nombre: 'Mateo',
    apellido: 'Gómez',
    dni: '48111222',
    fechaNacimiento: '2014-05-10',
    escuelitaId: 'esc-1',
    escuelitaNombre: 'Escuelita Bosquecito',
    categoriaHabitualId: 'cat-1',
    categoriaHabitualNombre: 'Sub-12',
  },
  {
    id: 'jug-2',
    nombre: 'Lucas',
    apellido: 'Pereyra',
    dni: '48333444',
    fechaNacimiento: '2014-08-22',
    escuelitaId: 'esc-1',
    escuelitaNombre: 'Escuelita Bosquecito',
    categoriaHabitualId: 'cat-1',
    categoriaHabitualNombre: 'Sub-12',
  },
  {
    id: 'jug-4',
    nombre: 'Santino',
    apellido: 'Silva',
    dni: '48555666',
    fechaNacimiento: '2013-02-11',
    escuelitaId: 'esc-1',
    escuelitaNombre: 'Escuelita Bosquecito',
    categoriaHabitualId: 'cat-2',
    categoriaHabitualNombre: 'D3 menor',
  },
  {
    id: 'jug-5',
    nombre: 'Bautista',
    apellido: 'Rojas',
    dni: '48777888',
    fechaNacimiento: '2014-09-01',
    escuelitaId: 'esc-1',
    escuelitaNombre: 'Escuelita Bosquecito',
    categoriaHabitualId: null,
    categoriaHabitualNombre: null,
  },
]

const JUGADORES_AJENOS = [
  {
    id: 'jug-3',
    nombre: 'Valentina',
    apellido: 'Ruiz',
    dni: null,
    fechaNacimiento: null,
    escuelitaId: 'esc-2',
    escuelitaNombre: 'Club La Cañada',
    categoriaHabitualId: 'cat-1',
    categoriaHabitualNombre: 'Sub-12',
  },
  {
    id: 'jug-6',
    nombre: 'Camila',
    apellido: 'Díaz',
    dni: null,
    fechaNacimiento: null,
    escuelitaId: 'esc-2',
    escuelitaNombre: 'Club La Cañada',
    categoriaHabitualId: 'cat-2',
    categoriaHabitualNombre: 'D3 menor',
  },
]

describe('ProfeInscripcionPage', () => {
  beforeEach(() => {
    window.localStorage.setItem('cm_access_token', 'jwt-profe-test')
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  function crearFetchBase(
    onPostPareja?: (body: unknown) => Response,
    urlsJugadoresOut?: string[],
  ) {
    return vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method || 'GET'

      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(PROFE_USER), {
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
      if (url.endsWith('/api/escuelitas')) {
        return Promise.resolve(
          new Response(JSON.stringify(ESCUELITAS), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.includes('/api/etapas/etapa-1/parejas') && method === 'GET') {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.includes('/api/jugadores')) {
        urlsJugadoresOut?.push(url)
        const query = new URL(url, 'http://localhost').searchParams
        const escId = query.get('escuelitaId')
        const catId = query.get('categoriaId')
        const buscar = query.get('buscar')?.toLowerCase().trim()

        let lista = [...MIS_JUGADORES, ...JUGADORES_AJENOS]
        if (escId) lista = lista.filter((j) => j.escuelitaId === escId)
        if (catId) lista = lista.filter((j) => j.categoriaHabitualId === catId)
        if (buscar) {
          lista = lista.filter(
            (j) =>
              j.nombre.toLowerCase().includes(buscar) ||
              j.apellido.toLowerCase().includes(buscar),
          )
        }
        return Promise.resolve(
          new Response(JSON.stringify(lista), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/parejas') && method === 'POST') {
        const parsed = JSON.parse(String(init?.body || '{}'))
        if (onPostPareja) {
          return Promise.resolve(onPostPareja(parsed))
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'par-1',
              etapaCategoriaId: parsed.etapaCategoriaId,
              categoriaNombre: 'Sub-12',
              tipoFormato: 'Competencia6Games',
              jugador1Id: parsed.jugador1Id,
              jugador1Nombre: 'Mateo Gómez',
              escuelita1Id: 'esc-1',
              escuelita1Nombre: 'Escuelita Bosquecito',
              precioJugador1: 15000,
              jugador2Id: parsed.jugador2Id,
              jugador2Nombre:
                parsed.jugador2Id === 'jug-3' ? 'Valentina Ruiz' : 'Lucas Pereyra',
              escuelita2Id: parsed.jugador2Id === 'jug-3' ? 'esc-2' : 'esc-1',
              escuelita2Nombre:
                parsed.jugador2Id === 'jug-3'
                  ? 'Club La Cañada'
                  : 'Escuelita Bosquecito',
              precioJugador2: 15000,
              zonaId: null,
              posicionEnZona: null,
              createdAtUtc: '2026-12-03T16:00:00Z',
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
    })
  }

  function renderPagina() {
    return render(
      <MemoryRouter initialEntries={['/profe/etapas/etapa-1/inscripcion']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/profe/etapas/:etapaId/inscripcion"
              element={<ProfeInscripcionPage />}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
  }

  it('permite buscar y escribir nombre para inscribir pareja propia filtrada por categoría', async () => {
    const fetchMock = crearFetchBase()
    vi.stubGlobal('fetch', fetchMock)

    renderPagina()

    await waitFor(() => {
      expect(screen.getByText('Alumnos de Sub-12 (2)')).toBeInTheDocument()
    })

    // Al escribir en Jugador 1, filtra por texto y NO aparecen alumnos de otra categoría ni sin categoría
    fireEvent.change(screen.getByLabelText(/Jugador 1/i), {
      target: { value: 'Mateo' },
    })
    fireEvent.click(screen.getByRole('option', { name: /Mateo Gómez/i }))

    // Jugador 2: escribir Lucas
    fireEvent.change(screen.getByLabelText(/Jugador 2/i), {
      target: { value: 'Lucas' },
    })
    fireEvent.click(screen.getByRole('option', { name: /Lucas Pereyra/i }))

    fireEvent.click(screen.getByRole('button', { name: /Inscribir pareja/i }))

    await waitFor(() => {
      expect(screen.getByText('Pareja Propia')).toBeInTheDocument()
    })
    expect(screen.getByText('Mateo Gómez')).toBeInTheDocument()
    expect(screen.getByText('Lucas Pereyra')).toBeInTheDocument()
  })

  it('permite inscribir pareja mixta filtrada por categoría y habilitar "Ver todos los alumnos"', async () => {
    const urlsJugadores: string[] = []
    const fetchMock = crearFetchBase(undefined, urlsJugadores)
    vi.stubGlobal('fetch', fetchMock)

    renderPagina()

    await waitFor(() => {
      expect(screen.getByText('Alumnos de Sub-12 (2)')).toBeInTheDocument()
    })

    // Con filtro de categoría activo, Santino Silva (D3 menor) no aparece en el buscador
    fireEvent.focus(screen.getByRole('combobox', { name: /Jugador 1/i }))
    expect(screen.queryByRole('option', { name: /Santino Silva/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Bautista Rojas/i })).not.toBeInTheDocument()

    // Al marcar "Ver todos los alumnos", sí aparecen todos (4 alumnos propios)
    fireEvent.click(screen.getByLabelText(/Ver todos los alumnos/i))
    expect(screen.getByText('Mostrando todos los alumnos (4)')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox', { name: /Jugador 1/i }), {
      target: { value: 'Santino' },
    })
    expect(screen.getByRole('option', { name: /Santino Silva/i })).toBeInTheDocument()

    // Desmarcar "Ver todos" vuelve a filtrar por Sub-12 y permite elegir a Mateo
    fireEvent.click(screen.getByLabelText(/Ver todos los alumnos/i))
    fireEvent.change(screen.getByRole('combobox', { name: /Jugador 1/i }), {
      target: { value: 'Mateo' },
    })
    fireEvent.click(screen.getByRole('option', { name: /Mateo Gómez/i }))

    // Pasar a Mixta: envía categoriaId=cat-1 y muestra solo a Valentina Ruiz (Sub-12)
    fireEvent.click(screen.getByRole('button', { name: /Mixta \(otra escuelita\)/i }))

    await waitFor(() => {
      expect(screen.getByText('Valentina Ruiz')).toBeInTheDocument()
    })
    expect(screen.queryByText('Camila Díaz')).not.toBeInTheDocument()
    expect(
      urlsJugadores.some((u) => u.includes('categoriaId=cat-1')),
    ).toBe(true)

    expect(screen.getByText(/Otra escuelita · Datos privados/i)).toBeInTheDocument()
    expect(screen.queryByText(/null/i)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Valentina Ruiz/i }))
    fireEvent.click(screen.getByRole('button', { name: /Inscribir pareja/i }))

    await waitFor(() => {
      expect(screen.getByText('Pareja Mixta · 2 Escuelitas')).toBeInTheDocument()
    })
  })

  it('muestra error ProblemDetails si el backend rechaza la inscripción', async () => {
    const fetchMock = crearFetchBase(
      () =>
        new Response(
          JSON.stringify({
            status: 400,
            title: 'Regla de negocio inválida',
            detail: 'El jugador ya está inscripto en esa categoría.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        ),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderPagina()

    await waitFor(() => {
      expect(screen.getByText('Alumnos de Sub-12 (2)')).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText(/Jugador 1/i), {
      target: { value: 'Mateo' },
    })
    fireEvent.click(screen.getByRole('option', { name: /Mateo Gómez/i }))

    fireEvent.change(screen.getByLabelText(/Jugador 2/i), {
      target: { value: 'Lucas' },
    })
    fireEvent.click(screen.getByRole('option', { name: /Lucas Pereyra/i }))

    fireEvent.click(screen.getByRole('button', { name: /Inscribir pareja/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'El jugador ya está inscripto en esa categoría.',
      )
    })
  })
})
