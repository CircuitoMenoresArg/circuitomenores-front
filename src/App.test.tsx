import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

describe('App', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra el título principal y las categorías devueltas por el backend', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)

      if (url.endsWith('/health')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              status: 'ok',
              service: 'circuitomenores-api',
              timestamp: '2026-12-01T21:00:00Z',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      if (url.endsWith('/api/categorias')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: '11111111-1111-1111-1111-111111111101',
                nombre: 'D5',
                tipoFormato: 'Escuelita4Games',
                orden: 1,
              },
              {
                id: '11111111-1111-1111-1111-111111111107',
                nombre: 'Competencia A',
                tipoFormato: 'Competencia6Games',
                orden: 7,
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    expect(screen.getByRole('heading', { name: /Circuito de Menores de Pádel/i })).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByTestId('api-status-badge')).toHaveTextContent('API conectada')
    })

    expect(screen.getByText('D5')).toBeInTheDocument()
    expect(screen.getByText('Competencia A')).toBeInTheDocument()
  })

  it('muestra estado sin conexión cuando el backend no responde', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')))

    render(<App />)

    await waitFor(() => {
      expect(screen.getByTestId('api-status-badge')).toHaveTextContent('API sin conexión')
    })

    expect(screen.getByText(/No se pudo conectar con el backend/i)).toBeInTheDocument()
  })
})
