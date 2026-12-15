import { useMemo, useState, type KeyboardEvent } from 'react'
import { Check, Search, X } from 'lucide-react'
import type { JugadorDto } from '../types/jugadorDto'

interface BuscadorJugadorInputProps {
  id: string
  label: string
  placeholder?: string
  jugadores: JugadorDto[]
  valorId: string
  onSeleccionar: (jugadorId: string) => void
  mensajeSinResultados?: string
}

function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function BuscadorJugadorInput({
  id,
  label,
  placeholder = 'Escribí nombre, apellido o DNI...',
  jugadores,
  valorId,
  onSeleccionar,
  mensajeSinResultados = 'No se encontraron alumnos con esa búsqueda.',
}: BuscadorJugadorInputProps) {
  const [texto, setTexto] = useState('')
  const [abierto, setAbierto] = useState(false)

  const seleccionado = useMemo(
    () => jugadores.find((j) => j.id === valorId) ?? null,
    [jugadores, valorId],
  )

  const filtrados = useMemo(() => {
    const q = normalizarTexto(texto)
    if (!q) return jugadores
    return jugadores.filter((j) => {
      const nombreCompleto = normalizarTexto(`${j.nombre} ${j.apellido}`)
      const apellidoNombre = normalizarTexto(`${j.apellido} ${j.nombre}`)
      const dni = j.dni ? normalizarTexto(j.dni) : ''
      return (
        nombreCompleto.includes(q) ||
        apellidoNombre.includes(q) ||
        (dni !== '' && dni.includes(q))
      )
    })
  }, [jugadores, texto])

  const valorInput = abierto
    ? texto
    : seleccionado
      ? `${seleccionado.nombre} ${seleccionado.apellido}`
      : texto

  function elegirJugador(j: JugadorDto) {
    onSeleccionar(j.id)
    setTexto('')
    setAbierto(false)
  }

  function limpiarSeleccion() {
    onSeleccionar('')
    setTexto('')
    setAbierto(false)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setAbierto(false)
      return
    }
    if (e.key === 'Enter' && abierto && filtrados.length > 0) {
      e.preventDefault()
      elegirJugador(filtrados[0])
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-bosque">
        {label}
      </label>

      <div className="relative">
        {seleccionado && !abierto ? (
          <Check
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-saldado"
            aria-hidden="true"
          />
        ) : (
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-tinta-suave"
            aria-hidden="true"
          />
        )}

        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={abierto}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          autoComplete="off"
          value={valorInput}
          placeholder={placeholder}
          onFocus={() => {
            setTexto('')
            setAbierto(true)
          }}
          onBlur={() => setAbierto(false)}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            setTexto(e.target.value)
            setAbierto(true)
            if (valorId) onSeleccionar('')
          }}
          className={`min-h-11 w-full rounded-xl border pr-10 pl-10 text-base outline-none transition ${
            seleccionado && !abierto
              ? 'border-bosque bg-lima-suave/40 font-semibold text-bosque'
              : 'border-borde bg-crema text-bosque focus:border-bosque'
          }`}
        />

        {(seleccionado || texto) && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={limpiarSeleccion}
            aria-label={`Limpiar ${label}`}
            className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena hover:text-bosque cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {abierto && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label={`Opciones para ${label}`}
          className="absolute right-0 left-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-borde bg-papel p-1 shadow-lg"
        >
          {filtrados.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-tinta-suave">
              {mensajeSinResultados}
            </p>
          ) : (
            filtrados.map((j) => {
              const estaSeleccionado = j.id === valorId
              return (
                <button
                  key={j.id}
                  type="button"
                  role="option"
                  aria-selected={estaSeleccionado}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => elegirJugador(j)}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition cursor-pointer ${
                    estaSeleccionado
                      ? 'bg-lima-suave font-bold text-bosque'
                      : 'text-bosque hover:bg-crema'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-bosque">
                      {j.nombre} {j.apellido}
                    </p>
                    {j.dni && (
                      <p className="text-xs text-tinta-suave tabular-nums">
                        DNI {j.dni}
                      </p>
                    )}
                  </div>

                  {j.categoriaHabitualNombre && (
                    <span className="shrink-0 rounded-full bg-arena px-2 py-0.5 text-xs font-bold text-bosque">
                      {j.categoriaHabitualNombre}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
