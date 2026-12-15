import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { LoginPage } from './LoginPage'

function renderLogin(initialEntry = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/profe/etapas" element={<div>Panel Profesor Destino</div>} />
          <Route path="/admin/etapas" element={<div>Panel SuperAdmin Destino</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra aviso de sesión expirada cuando llega ?motivo=sesion-expirada', () => {
    renderLogin('/login?motivo=sesion-expirada')
    expect(screen.getByText(/Tu sesión expiró/i)).toBeInTheDocument()
  })

  it('muestra el detalle de ProblemDetails cuando las credenciales fallan (401)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 401,
          title: 'No autorizado',
          detail: 'Email o contraseña incorrectos.',
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/problem+json' },
        },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderLogin()

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'profe@club.ar' },
    })
    fireEvent.change(screen.getByLabelText(/Contraseña/i), {
      target: { value: 'clave-mala' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Ingresar al Circuito/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email o contraseña incorrectos.')
    })
    expect(window.localStorage.getItem('cm_access_token')).toBeNull()
  })

  it('autentica como Profesor, guarda el token y redirige a /profe/etapas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          accessToken: 'jwt-profe-123',
          expiresAtUtc: '2026-12-31T00:00:00Z',
          usuario: {
            id: 'u-profe-1',
            nombre: 'Profe Martín',
            email: 'martin@club.ar',
            rol: 'Profesor',
          },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderLogin()

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'martin@club.ar' },
    })
    fireEvent.change(screen.getByLabelText(/Contraseña/i), {
      target: { value: 'Secret123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Ingresar al Circuito/i }))

    await waitFor(() => {
      expect(screen.getByText('Panel Profesor Destino')).toBeInTheDocument()
    })
    expect(window.localStorage.getItem('cm_access_token')).toBe('jwt-profe-123')
  })

  it('autentica como SuperAdmin y redirige a /admin/etapas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          accessToken: 'jwt-admin-999',
          expiresAtUtc: '2026-12-31T00:00:00Z',
          usuario: {
            id: 'u-admin-1',
            nombre: 'Admin Circuito',
            email: 'admin@zonasur.ar',
            rol: 'SuperAdmin',
          },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderLogin()

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'admin@zonasur.ar' },
    })
    fireEvent.change(screen.getByLabelText(/Contraseña/i), {
      target: { value: 'Admin123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Ingresar al Circuito/i }))

    await waitFor(() => {
      expect(screen.getByText('Panel SuperAdmin Destino')).toBeInTheDocument()
    })
  })

  it('muestra aviso 429 ante rate limit en POST /api/auth/login', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 429,
          title: 'Demasiados intentos',
          detail:
            'Superaste el límite de intentos permitidos. Esperá un momento antes de volver a intentar.',
        }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json' },
        },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderLogin()

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'profe@club.ar' },
    })
    fireEvent.change(screen.getByLabelText(/Contraseña/i), {
      target: { value: 'clave-mala' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Ingresar al Circuito/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Superaste el límite de intentos permitidos/i,
      )
    })
  })
})
