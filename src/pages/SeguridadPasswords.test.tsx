import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { LayoutAppShell } from '../components/LayoutAppShell'
import { AdminUsuariosPage } from './AdminUsuariosPage'

const PROFE_USER = {
  id: 'u-profe-1',
  nombre: 'Profe Quilmes',
  email: 'profe.quilmes@zonasur.ar',
  rol: 'Profesor',
}

const ADMIN_USER = {
  id: 'u-admin-1',
  nombre: 'Admin Circuito',
  email: 'admin@circuitomenores.local',
  rol: 'SuperAdmin',
}

describe('Gestión de Contraseñas (Perfil propio y Reset SuperAdmin)', () => {
  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  describe('Cambiar mi contraseña (PATCH /api/auth/password)', () => {
    beforeEach(() => {
      window.localStorage.setItem('cm_access_token', 'jwt-profe-pwd')
    })

    it('muestra error 401 inline sin cerrar sesión si la clave actual falla y guarda con 204 al corregirla', async () => {
      let patchBody: Record<string, unknown> | null = null
      let llamada = 0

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

        if (url.endsWith('/api/auth/password') && method === 'PATCH') {
          llamada++
          patchBody = JSON.parse(String(init?.body || '{}'))
          if (llamada === 1) {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  status: 401,
                  title: 'No autorizado',
                  detail: 'La contraseña actual ingresada no es correcta.',
                }),
                { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
              ),
            )
          }
          return Promise.resolve(new Response(null, { status: 204 }))
        }

        return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
      })
      vi.stubGlobal('fetch', fetchMock)

      render(
        <MemoryRouter initialEntries={['/profe/etapas']}>
          <AuthProvider>
            <Routes>
              <Route
                path="/profe/etapas"
                element={
                  <LayoutAppShell titulo="Etapas">
                    <div>Contenido principal</div>
                  </LayoutAppShell>
                }
              />
              <Route path="/login" element={<div>Pantalla Login</div>} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      )

      const botonesCambiar = await screen.findAllByRole('button', {
        name: 'Cambiar contraseña',
      })
      fireEvent.click(botonesCambiar[0])

      fireEvent.change(screen.getByLabelText(/Contraseña actual/i), {
        target: { value: 'ClaveMala' },
      })
      fireEvent.change(screen.getByLabelText(/^Nueva contraseña/i), {
        target: { value: 'NuevaClave123!' },
      })
      fireEvent.change(screen.getByLabelText(/Confirmar nueva contraseña/i), {
        target: { value: 'NuevaClave123!' },
      })
      fireEvent.click(screen.getByRole('button', { name: /Guardar contraseña/i }))

      // Error 401 mostrado inline SIN expulsar la sesión ni limpiar localStorage
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(
          /contraseña actual ingresada no es correcta/i,
        )
      })
      expect(window.localStorage.getItem('cm_access_token')).toBe('jwt-profe-pwd')
      expect(screen.queryByText('Pantalla Login')).not.toBeInTheDocument()

      // Corregir contraseña actual y guardar (204)
      fireEvent.change(screen.getByLabelText(/Contraseña actual/i), {
        target: { value: 'Profe1234!' },
      })
      fireEvent.click(screen.getByRole('button', { name: /Guardar contraseña/i }))

      await waitFor(() => {
        expect(
          screen.getByText(/Tu contraseña se actualizó correctamente/i),
        ).toBeInTheDocument()
      })
      expect(patchBody).toEqual({
        passwordActual: 'Profe1234!',
        nuevoPassword: 'NuevaClave123!',
      })
    })
  })

  describe('Resetear clave desde SuperAdmin (PATCH /api/usuarios/{id}/password)', () => {
    beforeEach(() => {
      window.localStorage.setItem('cm_access_token', 'jwt-admin-pwd')
    })

    it('permite resetear la contraseña de un profesor desde AdminUsuariosPage', async () => {
      let resetBody: Record<string, unknown> | null = null

      const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        const method = init?.method || 'GET'

        if (url.endsWith('/api/auth/me')) {
          return Promise.resolve(
            new Response(JSON.stringify(ADMIN_USER), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          )
        }
        if (url.endsWith('/api/usuarios') && method === 'GET') {
          return Promise.resolve(
            new Response(
              JSON.stringify([
                {
                  id: 'u-profe-1',
                  nombre: 'Profe Quilmes',
                  email: 'profe.quilmes@zonasur.ar',
                  rol: 'Profesor',
                  activo: true,
                  createdAtUtc: '2026-12-01T12:00:00Z',
                },
              ]),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          )
        }
        if (url.endsWith('/api/usuarios/u-profe-1/password') && method === 'PATCH') {
          resetBody = JSON.parse(String(init?.body || '{}'))
          return Promise.resolve(new Response(null, { status: 204 }))
        }

        return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
      })
      vi.stubGlobal('fetch', fetchMock)

      render(
        <MemoryRouter initialEntries={['/admin/usuarios']}>
          <AuthProvider>
            <Routes>
              <Route path="/admin/usuarios" element={<AdminUsuariosPage />} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      )

      const btnReset = await screen.findByRole('button', { name: /Resetear clave/i })
      fireEvent.click(btnReset)

      expect(
        screen.getByText(/Resetear clave · Profe Quilmes/i),
      ).toBeInTheDocument()
      fireEvent.change(screen.getByLabelText(/^Nueva contraseña/i), {
        target: { value: 'ResetClave2026!' },
      })
      fireEvent.change(screen.getByLabelText(/Confirmar nueva contraseña/i), {
        target: { value: 'ResetClave2026!' },
      })
      fireEvent.click(screen.getByRole('button', { name: /Guardar nueva clave/i }))

      await waitFor(() => {
        expect(resetBody).toEqual({ nuevoPassword: 'ResetClave2026!' })
      })
      expect(
        screen.getByText(/Contraseña reseteada correctamente para Profe Quilmes/i),
      ).toBeInTheDocument()
    })
  })
})
