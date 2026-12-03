import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { TablaZonaDto } from '../types/zonaDto'

interface TablaZonaCardProps {
  tabla: TablaZonaDto
  desempateManualAplicado?: boolean
  motivoDesempateManual?: string | null
}

export function TablaZonaCard({
  tabla,
  desempateManualAplicado = false,
  motivoDesempateManual,
}: TablaZonaCardProps) {
  const mostrarEmpate = tabla.zonaCompleta && tabla.requiereDesempate

  return (
    <div className="space-y-2.5">
      {mostrarEmpate && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-alerta/40 bg-alerta-suave px-3.5 py-2.5 text-xs font-semibold text-alerta"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Hay empate absoluto sin resolver. Al cerrar la zona vas a poder definir el
            orden manual de clasificación.
          </span>
        </div>
      )}

      {desempateManualAplicado && (
        <div className="flex items-start gap-2 rounded-xl border border-cancha/30 bg-cancha-suave px-3.5 py-2 text-xs text-cancha">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Desempate manual aplicado</strong>
            {motivoDesempateManual ? `: ${motivoDesempateManual}` : '.'}
          </span>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-borde bg-papel">
        <table className="w-full min-w-[460px] text-left text-xs">
          <thead className="border-b border-borde bg-arena text-bosque">
            <tr>
              <th className="px-3 py-2 font-bold">#</th>
              <th className="px-3 py-2 font-bold">Pareja</th>
              <th className="px-2 py-2 text-center font-bold">PJ</th>
              <th className="px-2 py-2 text-center font-bold">PG</th>
              <th className="px-2 py-2 text-center font-bold">PP</th>
              <th className="px-2 py-2 text-center font-bold">Sets</th>
              <th className="px-2 py-2 text-center font-bold">Games</th>
              <th className="px-3 py-2 text-right font-bold">Dif</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde tabular-nums">
            {tabla.filas.map((fila) => {
              const clasifica = fila.posicion <= 2 && tabla.zonaCompleta
              const enEmpateReal = mostrarEmpate && fila.empatePendiente
              return (
                <tr
                  key={fila.parejaId}
                  className={
                    enEmpateReal
                      ? 'bg-alerta-suave/60'
                      : clasifica
                        ? 'bg-lima-suave/40'
                        : 'bg-papel'
                  }
                >
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        fila.posicion === 1
                          ? 'bg-lima text-bosque'
                          : fila.posicion === 2
                            ? 'bg-bosque text-lima'
                            : 'bg-arena text-tinta-suave'
                      }`}
                    >
                      {fila.posicion}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-bold text-bosque">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{fila.parejaNombre}</span>
                      {enEmpateReal && (
                        <span className="rounded-md bg-alerta-suave px-1.5 py-0.5 text-xs font-bold text-alerta">
                          Empate
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-center font-medium text-bosque">
                    {fila.pj}
                  </td>
                  <td className="px-2 py-2.5 text-center font-bold text-saldado">
                    {fila.pg}
                  </td>
                  <td className="px-2 py-2.5 text-center text-tinta-suave">{fila.pp}</td>
                  <td className="px-2 py-2.5 text-center text-bosque">
                    {fila.sf}-{fila.sc}
                  </td>
                  <td className="px-2 py-2.5 text-center text-bosque">
                    {fila.gf}-{fila.gc}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-bold ${
                      fila.difGames > 0
                        ? 'text-saldado'
                        : fila.difGames < 0
                          ? 'text-peligro'
                          : 'text-tinta-suave'
                    }`}
                  >
                    {fila.difGames > 0 ? `+${fila.difGames}` : fila.difGames}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
