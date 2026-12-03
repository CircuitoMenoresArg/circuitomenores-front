import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  guardarTokenAlmacenado,
  obtenerMensajeError,
  obtenerTokenAlmacenado,
  registrarHandlerNoAutorizado,
  requestJson,
} from './clienteHttp'

describe('clienteHttp y manejo de errores', () => {
  beforeEach(() => {
    window.localStorage.clear()
    registrarHandlerNoAutorizado(null)
  })

  afterEach(() => {
    registrarHandlerNoAutorizado(null)
    vi.restoreAllMocks()
  })

  it('extrae errores de ValidationProblemDetails (400)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: 400,
            title: 'One or more validation errors occurred.',
            errors: {
              Password: ['La contraseña debe tener al menos 8 caracteres.'],
              Email: ['El formato de email no es válido.'],
            },
          }),
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    )

    try {
      await requestJson('/api/usuarios', { method: 'POST', body: {} })
      expect.unreachable('Debía lanzar ApiError')
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).status).toBe(400)
      expect(obtenerMensajeError(error)).toBe(
        'La contraseña debe tener al menos 8 caracteres. · El formato de email no es válido.',
      )
    }
  })

  it('ante 401 en endpoint protegido limpia token y dispara handler global', async () => {
    guardarTokenAlmacenado('jwt-vencido')
    const onNoAutorizado = vi.fn()
    registrarHandlerNoAutorizado(onNoAutorizado)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    )

    await expect(requestJson('/api/etapas')).rejects.toMatchObject({
      status: 401,
    })

    expect(obtenerTokenAlmacenado()).toBeNull()
    expect(onNoAutorizado).toHaveBeenCalledTimes(1)
  })

  it('ante 401 con ignorar401Global no borra token ni dispara handler global', async () => {
    guardarTokenAlmacenado('jwt-actual')
    const onNoAutorizado = vi.fn()
    registrarHandlerNoAutorizado(onNoAutorizado)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: 401,
            title: 'No autorizado',
            detail: 'Credenciales inválidas.',
          }),
          { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    )

    await expect(
      requestJson('/api/auth/login', {
        method: 'POST',
        body: {},
        ignorar401Global: true,
      }),
    ).rejects.toMatchObject({
      status: 401,
      detail: 'Credenciales inválidas.',
    })

    expect(obtenerTokenAlmacenado()).toBe('jwt-actual')
    expect(onNoAutorizado).not.toHaveBeenCalled()
  })

  it('ante 403 con cuerpo vacío devuelve mensaje claro de permisos denegados', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 403 })),
    )

    try {
      await requestJson('/api/usuarios')
      expect.unreachable('Debía lanzar ApiError')
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).status).toBe(403)
      expect(obtenerMensajeError(error)).toBe('No tenés permisos para realizar esta acción.')
    }
  })

  it('propaga detail en errores 404 y 409 RFC 7807', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 404,
            title: 'Recurso no encontrado',
            detail: 'No se encontró la etapa solicitada.',
          }),
          { status: 404, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 409,
            title: 'Conflicto de estado o unicidad',
            detail: 'Ya existe una pareja con ese jugador en la categoría.',
          }),
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      )

    vi.stubGlobal('fetch', fetchMock)

    await expect(requestJson('/api/etapas/123')).rejects.toMatchObject({
      status: 404,
      detail: 'No se encontró la etapa solicitada.',
    })

    await expect(
      requestJson('/api/etapas/123/parejas', { method: 'POST', body: {} }),
    ).rejects.toMatchObject({
      status: 409,
      detail: 'Ya existe una pareja con ese jugador en la categoría.',
    })
  })

  it('ante 500 con texto plano devuelve mensaje amigable de error de servidor', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('Internal Server Error', {
          status: 500,
          headers: { 'Content-Type': 'text/plain' },
        }),
      ),
    )

    try {
      await requestJson('/api/etapas')
      expect.unreachable('Debía lanzar ApiError')
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).status).toBe(500)
      expect(obtenerMensajeError(error)).toBe(
        'Error interno del servidor. Intentá nuevamente en unos instantes.',
      )
    }
  })

  it('soporta 204 No Content sin intentar parsear JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    )

    const res = await requestJson<void>('/api/etapas/1/pagos/2', { method: 'DELETE' })
    expect(res).toBeUndefined()
  })

  it('devuelve ApiError con status 0 ante fallo de red', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    try {
      await requestJson('/api/etapas')
      expect.unreachable('Debía lanzar ApiError')
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).status).toBe(0)
      expect(obtenerMensajeError(error)).toMatch(/No se pudo conectar con el backend/i)
    }
  })
})
