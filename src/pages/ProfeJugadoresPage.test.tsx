import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import type { JugadorDto } from '../types/jugadorDto'
import { ProfeJugadoresPage } from './ProfeJugadoresPage'

const PROFE_USER = {
  id: 'profe-1',
  nombre: 'Marcos Tossici',
  email: 'marcos@laplata.ar',
  rol: 'Profesor',
}

const CATEGORIAS = [
  { id: 'cat-d5', nombre: 'D5', tipoFormato: 'Escuelita4Games', orden: 1 },
  { id: 'cat-d3', nombre: 'D3 menor', tipoFormato: 'Escuelita4Games', orden: 2 },
]

const ESCUELITAS = [
  {
    id: 'esc-1',
    nombre: 'La Plata Padel',
    localidad: 'La Plata',
    profesorId: 'profe-1',
    profesorNombre: 'Marcos Tossici',
  },
]

describe('ProfeJugadoresPage (Categoría habitual y ascenso)', () => {
  beforeEach(() => {
    window.localStorage.setItem('cm_access_token', 'jwt-profe-jug')
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('crea alumno con categoría habitual, permite editar por ascenso y filtra por categoría', async () => {
    let jugadores: JugadorDto[] = [
      {
        id: 'jug-1',
        nombre: 'Mateo',
        apellido: 'Gómez',
        dni: '48111222',
        fechaNacimiento: '2014-05-10',
        escuelitaId: 'esc-1',
        escuelitaNombre: 'La Plata Padel',
        categoriaHabitualId: 'cat-d5',
        categoriaHabitualNombre: 'D5',
      },
    ]

    const urlsGetJugadores: string[] = []
    let postBody: Record<string, unknown> | null = null
    let putBody: Record<string, unknown> | null = null

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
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

      if (url.endsWith('/api/escuelitas')) {
        return Promise.resolve(
          new Response(JSON.stringify(ESCUELITAS), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }

      if (url.endsWith('/api/categorias')) {
        return Promise.resolve(
          new Response(JSON.stringify(CATEGORIAS), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }

      if (url.includes('/api/jugadores') && method === 'GET') {
        urlsGetJugadores.push(url)
        const query = new URL(url, 'http://localhost').searchParams
        const catId = query.get('categoriaId')
        const filtrados = catId
          ? jugadores.filter((j) => j.categoriaHabitualId === catId)
          : jugadores
        return Promise.resolve(
          new Response(JSON.stringify(filtrados), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }

      if (url.endsWith('/api/jugadores') && method === 'POST') {
        postBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>
        const cat = CATEGORIAS.find((c) => c.id === postBody?.categoriaHabitualId)
        const nuevo = {
          id: 'jug-2',
          nombre: String(postBody.nombre),
          apellido: String(postBody.apellido),
          dni: (postBody.dni as string | null) ?? null,
          fechaNacimiento: (postBody.fechaNacimiento as string | null) ?? null,
          escuelitaId: String(postBody.escuelitaId),
          escuelitaNombre: 'La Plata Padel',
          categoriaHabitualId: cat?.id ?? null,
          categoriaHabitualNombre: cat?.nombre ?? null,
        }
        jugadores = [nuevo, ...jugadores]
        return Promise.resolve(
          new Response(JSON.stringify(nuevo), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }

      if (url.endsWith('/api/jugadores/jug-1') && method === 'PUT') {
        putBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>
        const cat = CATEGORIAS.find((c) => c.id === putBody?.categoriaHabitualId)
        const actualizado = {
          ...jugadores.find((j) => j.id === 'jug-1')!,
          categoriaHabitualId: cat?.id ?? null,
          categoriaHabitualNombre: cat?.nombre ?? null,
        }
        jugadores = jugadores.map((j) => (j.id === 'jug-1' ? actualizado : j))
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
      <MemoryRouter initialEntries={['/profe/jugadores']}>
        <AuthProvider>
          <Routes>
            <Route path="/profe/jugadores" element={<ProfeJugadoresPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText('Mateo Gómez')).toBeInTheDocument()
    })

    // Crear nuevo jugador con categoría D5
    fireEvent.change(screen.getByLabelText(/^Nombre$/i), {
      target: { value: 'Sofía' },
    })
    fireEvent.change(screen.getByLabelText(/^Apellido$/i), {
      target: { value: 'Acosta' },
    })
    fireEvent.change(screen.getByLabelText(/Categoría habitual/i), {
      target: { value: 'cat-d5' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Agregar jugador/i }))

    await waitFor(() => {
      expect(screen.getByText('Sofía Acosta')).toBeInTheDocument()
    })
    expect(postBody).toMatchObject({
      nombre: 'Sofía',
      apellido: 'Acosta',
      categoriaHabitualId: 'cat-d5',
    })

    // Editar Mateo Gómez por ascenso (D5 -> D3 menor)
    const botonesEditar = screen.getAllByRole('button', { name: /Editar/i })
    fireEvent.click(botonesEditar[1])
    fireEvent.change(screen.getByLabelText(/Categoría habitual/i), {
      target: { value: 'cat-d3' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() => {
      expect(putBody).toMatchObject({
        categoriaHabitualId: 'cat-d3',
      })
    })
    expect(screen.getAllByText('D3 menor').length).toBeGreaterThanOrEqual(2)

    // Filtrar listado por D3 menor envía categoriaId=cat-d3
    fireEvent.change(screen.getByLabelText(/Filtrar alumnos por categoría/i), {
      target: { value: 'cat-d3' },
    })

    await waitFor(() => {
      expect(
        urlsGetJugadores.some((u) => u.includes('categoriaId=cat-d3')),
      ).toBe(true)
    })
    expect(screen.getByText('Mateo Gómez')).toBeInTheDocument()
    expect(screen.queryByText('Sofía Acosta')).not.toBeInTheDocument()
  })
})
