import type { ProblemDetailsDto } from '../types/comunDto'
import type { SesionPlanilleroDto } from '../types/planilleroDto'

export const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:5000'

const TOKEN_STORAGE_KEY = 'cm_access_token'
const PLANILLERO_SESSION_KEY = 'cm_planillero_session'

type UnauthorizedHandler = () => void
let unauthorizedHandler: UnauthorizedHandler | null = null
let planilleroUnauthorizedHandler: UnauthorizedHandler | null = null

export function registrarHandlerNoAutorizado(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

export function registrarHandlerPlanilleroNoAutorizado(
  handler: UnauthorizedHandler | null,
): void {
  planilleroUnauthorizedHandler = handler
}

export function obtenerTokenAlmacenado(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function guardarTokenAlmacenado(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Storage puede no estar disponible en contextos restringidos
  }
}

export function limpiarTokenAlmacenado(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignorar error de storage
  }
}

export function obtenerSesionPlanillero(): SesionPlanilleroDto | null {
  try {
    const raw = window.localStorage.getItem(PLANILLERO_SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as SesionPlanilleroDto
  } catch {
    return null
  }
}

export function guardarSesionPlanillero(sesion: SesionPlanilleroDto): void {
  try {
    window.localStorage.setItem(PLANILLERO_SESSION_KEY, JSON.stringify(sesion))
  } catch {
    // Storage puede no estar disponible
  }
}

export function limpiarSesionPlanillero(): void {
  try {
    window.localStorage.removeItem(PLANILLERO_SESSION_KEY)
  } catch {
    // Ignorar error de storage
  }
}

export class ApiError extends Error {
  status: number
  title: string
  detail?: string
  errors?: Record<string, string[]>

  constructor(
    status: number,
    title: string,
    detail?: string,
    errors?: Record<string, string[]>,
  ) {
    super(detail || title || `Error HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    this.detail = detail
    this.errors = errors
  }
}

export function mensajePorCodigoHttp(status: number): string {
  switch (status) {
    case 400:
      return 'Los datos ingresados no son válidos. Revisá el formulario.'
    case 401:
      return 'Tu sesión no es válida o expiró. Volvé a iniciar sesión.'
    case 403:
      return 'No tenés permisos para realizar esta acción.'
    case 404:
      return 'No se encontró el recurso solicitado.'
    case 409:
      return 'Ya existe un registro con esos datos o hay un conflicto de estado.'
    case 429:
      return 'Demasiados intentos de PIN. Esperá unos segundos antes de volver a intentar.'
    default:
      if (status >= 500) {
        return 'Error interno del servidor. Intentá nuevamente en unos instantes.'
      }
      return `Error HTTP ${status}`
  }
}

export function obtenerMensajeError(
  error: unknown,
  fallback = 'Ocurrió un error inesperado. Intentá nuevamente.',
): string {
  if (error instanceof ApiError) {
    if (error.detail && error.detail.trim().length > 0) {
      return error.detail
    }
    if (error.errors) {
      const mensajes = Object.values(error.errors).flat().filter(Boolean)
      if (mensajes.length > 0) {
        return mensajes.join(' · ')
      }
    }
    if (error.title && error.title.trim().length > 0) {
      return error.title
    }
    return `Error HTTP ${error.status}`
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }

  return fallback
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  sinAuth?: boolean
  ignorar401Global?: boolean
  authScope?: 'usuario' | 'planillero'
}

async function parsearProblemDetails(response: Response): Promise<ProblemDetailsDto | null> {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('json') && !contentType.includes('problem+json')) {
    return null
  }

  try {
    return (await response.json()) as ProblemDetailsDto
  } catch {
    return null
  }
}

export async function requestJson<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    signal,
    sinAuth = false,
    ignorar401Global = false,
    authScope = 'usuario',
  } = options
  const headers: Record<string, string> = {
    Accept: 'application/json, application/problem+json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (!sinAuth) {
    const token =
      authScope === 'planillero'
        ? obtenerSesionPlanillero()?.accessToken ?? null
        : obtenerTokenAlmacenado()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(
      0,
      'Sin conexión con el servidor',
      'No se pudo conectar con el backend. Verificá tu conexión o que la API esté levantada.',
    )
  }

  if (!response.ok) {
    const problem = await parsearProblemDetails(response)
    const status = problem?.status ?? response.status
    const fallbackHttp = mensajePorCodigoHttp(status)
    const title = problem?.title || fallbackHttp
    const detail = problem?.detail || (!problem ? fallbackHttp : undefined)

    if (response.status === 401 && !ignorar401Global) {
      if (authScope === 'planillero') {
        limpiarSesionPlanillero()
        planilleroUnauthorizedHandler?.()
      } else {
        limpiarTokenAlmacenado()
        unauthorizedHandler?.()
      }
    }

    throw new ApiError(status, title, detail, problem?.errors)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}
