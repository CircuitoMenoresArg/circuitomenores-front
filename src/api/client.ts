import type { CategoriaDto, HealthResponse } from '../types/categoria'

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || 'http://localhost:5000'

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
    },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status} al consultar ${path}`)
  }

  return (await response.json()) as T
}

export function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return fetchJson<HealthResponse>('/health', signal)
}

export function getCategorias(signal?: AbortSignal): Promise<CategoriaDto[]> {
  return fetchJson<CategoriaDto[]>('/api/categorias', signal)
}
