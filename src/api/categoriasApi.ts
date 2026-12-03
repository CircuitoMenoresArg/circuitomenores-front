import { requestJson } from './clienteHttp'
import type { CategoriaDto } from '../types/categoriaDto'

export function getCategorias(signal?: AbortSignal): Promise<CategoriaDto[]> {
  return requestJson<CategoriaDto[]>('/api/categorias', { signal })
}
