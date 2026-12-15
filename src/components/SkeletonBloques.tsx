export function SkeletonPaginaRuta() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando sección..."
      className="min-h-screen bg-crema px-4 py-8"
    >
      <div className="mx-auto max-w-5xl space-y-5 animate-pulse">
        <div className="h-8 w-56 rounded-xl bg-arena" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-arena" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-40 rounded-2xl border border-borde bg-papel p-4 space-y-3">
            <div className="h-5 w-40 rounded bg-arena" />
            <div className="h-4 w-full rounded bg-arena/70" />
            <div className="h-4 w-3/4 rounded bg-arena/70" />
          </div>
          <div className="h-40 rounded-2xl border border-borde bg-papel p-4 space-y-3">
            <div className="h-5 w-40 rounded bg-arena" />
            <div className="h-4 w-full rounded bg-arena/70" />
            <div className="h-4 w-2/3 rounded bg-arena/70" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function SkeletonZonasGrid() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando zonas del torneo..."
      className="grid grid-cols-1 gap-5 xl:grid-cols-2 animate-pulse"
    >
      {[1, 2].map((item) => (
        <div
          key={item}
          className="overflow-hidden rounded-xl border border-borde bg-papel"
        >
          <div className="flex items-center justify-between bg-arena px-4 py-3">
            <div className="h-5 w-24 rounded bg-papel/80" />
            <div className="h-5 w-16 rounded-full bg-papel/80" />
          </div>
          <div className="divide-y divide-borde p-4 space-y-3">
            {[1, 2, 3, 4].map((fila) => (
              <div key={fila} className="flex items-center justify-between pt-2">
                <div className="h-4 w-44 rounded bg-arena" />
                <div className="h-4 w-20 rounded bg-arena/70" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonListaTarjetas({ cantidad = 3 }: { cantidad?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando listado..."
      className="space-y-3 animate-pulse"
    >
      {Array.from({ length: cantidad }, (_, i) => i).map((idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-borde bg-papel p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-28 rounded-full bg-arena" />
            <div className="h-4 w-24 rounded bg-arena/70" />
          </div>
          <div className="h-4 w-64 max-w-full rounded bg-arena" />
          <div className="h-4 w-48 max-w-full rounded bg-arena/70" />
        </div>
      ))}
    </div>
  )
}
