import { useEffect, useState } from 'react'
import { getCategorias, getHealth } from './api/client'
import type { CategoriaDto } from './types/categoria'

type ApiStatus = 'loading' | 'online' | 'offline'

function formatoLegible(tipoFormato: string): string {
  return tipoFormato === 'Escuelita4Games'
    ? 'Escuelita · 4 games + SuperTiebreak a 10'
    : 'Competencia · Set a 6 games (Tiebreak 6-6)'
}

export function App() {
  const [status, setStatus] = useState<ApiStatus>('loading')
  const [categorias, setCategorias] = useState<CategoriaDto[]>([])

  useEffect(() => {
    const controller = new AbortController()

    async function loadInitialData() {
      try {
        await getHealth(controller.signal)
        const data = await getCategorias(controller.signal)
        setCategorias(data)
        setStatus('online')
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }
        setStatus('offline')
      }
    }

    void loadInitialData()

    return () => controller.abort()
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-widest text-emerald-400 uppercase">
              Plataforma Oficial · Fase 0
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Circuito de Menores de Pádel
            </h1>
          </div>

          <span
            data-testid="api-status-badge"
            className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1 ${
              status === 'online'
                ? 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/30'
                : status === 'loading'
                  ? 'bg-amber-500/10 text-amber-300 ring-amber-500/30'
                  : 'bg-rose-500/10 text-rose-300 ring-rose-500/30'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                status === 'online'
                  ? 'bg-emerald-400'
                  : status === 'loading'
                    ? 'bg-amber-400'
                    : 'bg-rose-400'
              }`}
            />
            {status === 'online' && 'API conectada'}
            {status === 'loading' && 'Conectando con API...'}
            {status === 'offline' && 'API sin conexión'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-white">Categorías del Circuito</h2>
              <p className="text-sm text-slate-400">
                Catálogo inicial cargado desde PostgreSQL vía API .NET 8.
              </p>
            </div>
            {categorias.length > 0 && (
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
                {categorias.length} categorías
              </span>
            )}
          </div>

          {status === 'loading' && (
            <p className="text-sm text-slate-400">Cargando categorías...</p>
          )}

          {status === 'offline' && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              No se pudo conectar con el backend. Levantá la API con{' '}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs">docker compose up</code>{' '}
              y recargá la página.
            </div>
          )}

          {status === 'online' && (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {categorias.map((categoria) => (
                <li
                  key={categoria.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-semibold text-white">{categoria.nombre}</span>
                    <span className="text-xs font-medium text-slate-400">#{categoria.orden}</span>
                  </div>
                  <p className="mt-1 text-xs text-emerald-300/90">
                    {formatoLegible(categoria.tipoFormato)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
