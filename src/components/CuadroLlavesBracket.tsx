import { useMemo, useRef } from 'react'
import {
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  RotateCcw,
  Trophy,
} from 'lucide-react'
import { ETIQUETA_ESTADO_PARTIDO, type EstadoPartido } from '../types/comunDto'
import type { SetPartidoDto } from '../types/zonaDto'
import {
  agruparPartidosPorRonda,
  construirUrlGoogleMaps,
  etiquetaInstancia,
  formatearDiaHoraCorto,
} from '../utils/formatoMoneda'

export interface PartidoBracketData {
  id: string
  instanciaLlave: string | null
  ordenEnLlave: number | null
  etiquetaOrigen1: string | null
  etiquetaOrigen2: string | null
  esBye: boolean
  pareja1Id: string | null
  pareja1Nombre: string | null
  escuelita1Nombre: string | null
  pareja2Id: string | null
  pareja2Nombre: string | null
  escuelita2Nombre: string | null
  sedeNombre: string | null
  sedeDireccion?: string | null
  numeroCancha: number | null
  fechaHoraProgramada: string | null
  estado: string
  parejaGanadoraId: string | null
  sets: SetPartidoDto[]
}

export interface DraftEtiquetaCruce {
  e1: string
  e2: string
}

interface CuadroLlavesBracketProps {
  partidos: PartidoBracketData[]
  onCargarResultado?: (partido: PartidoBracketData) => void
  onDeshacerResultado?: (partido: PartidoBracketData) => void
  editandoEtiquetas?: boolean
  primeraInstancia?: string | null
  draftEtiquetas?: Record<string, DraftEtiquetaCruce>
  onChangeEtiqueta?: (
    partidoId: string,
    lado: 1 | 2,
    valor: string,
  ) => void
}

function ValorSetCelda({
  set,
  lado,
  ganoFila,
}: {
  set: SetPartidoDto
  lado: 1 | 2
  ganoFila: boolean
}) {
  const esSt =
    set.esSuperTiebreak &&
    set.tiebreakPareja1 !== null &&
    set.tiebreakPareja2 !== null

  const valorPrincipal = esSt
    ? lado === 1
      ? set.tiebreakPareja1
      : set.tiebreakPareja2
    : lado === 1
      ? set.gamesPareja1
      : set.gamesPareja2

  const tbPerdedor =
    !esSt && set.tiebreakPareja1 !== null && set.tiebreakPareja2 !== null
      ? lado === 1
        ? set.tiebreakPareja1
        : set.tiebreakPareja2
      : null

  return (
    <span
      className={`inline-flex min-w-5 items-baseline justify-center text-xs tabular-nums ${
        ganoFila ? 'font-extrabold text-bosque' : 'font-medium text-tinta-suave'
      }`}
    >
      <span>{valorPrincipal}</span>
      {tbPerdedor !== null && (
        <sup className="ml-0.5 text-xs leading-none font-semibold text-tinta-suave">
          {tbPerdedor}
        </sup>
      )}
    </span>
  )
}

function CajaCruceBracket({
  partido,
  codigoPartido,
  onCargarResultado,
  onDeshacerResultado,
  editandoEtiquetas,
  draft,
  onChangeEtiqueta,
}: {
  partido: PartidoBracketData
  codigoPartido: string
  onCargarResultado?: (partido: PartidoBracketData) => void
  onDeshacerResultado?: (partido: PartidoBracketData) => void
  editandoEtiquetas: boolean
  draft?: DraftEtiquetaCruce
  onChangeEtiqueta?: (partidoId: string, lado: 1 | 2, valor: string) => void
}) {
  const setsOrdenados = useMemo(
    () => partido.sets.slice().sort((a, b) => a.numeroSet - b.numeroSet),
    [partido.sets],
  )

  const gano1 =
    Boolean(partido.parejaGanadoraId) &&
    partido.parejaGanadoraId === partido.pareja1Id
  const gano2 =
    Boolean(partido.parejaGanadoraId) &&
    partido.parejaGanadoraId === partido.pareja2Id

  const puedeCargar =
    Boolean(onCargarResultado) &&
    !editandoEtiquetas &&
    !partido.esBye &&
    Boolean(partido.pareja1Id) &&
    Boolean(partido.pareja2Id)

  const puedeDeshacer =
    Boolean(onDeshacerResultado) &&
    !editandoEtiquetas &&
    !partido.esBye &&
    partido.estado !== 'Programado'

  const etiquetaEstado = partido.esBye
    ? 'BYE'
    : partido.estado === 'Programado'
      ? null
      : ETIQUETA_ESTADO_PARTIDO[partido.estado as EstadoPartido] || partido.estado

  return (
    <article className="w-68 sm:w-72 shrink-0 overflow-hidden rounded-xl border border-borde bg-papel">
      {/* Cabecera compacta del cruce */}
      <div className="border-b border-borde bg-arena/65 px-3 py-2 text-xs space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-tinta-suave tabular-nums">
            <span className="font-bold text-bosque">{codigoPartido}</span>
            {!partido.esBye && (
              <>
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">
                  {partido.fechaHoraProgramada
                    ? formatearDiaHoraCorto(partido.fechaHoraProgramada)
                    : 'A confirmar'}
                </span>
              </>
            )}
          </div>

          {etiquetaEstado && (
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold ${
                partido.esBye
                  ? 'bg-crema text-tinta-suave'
                  : partido.estado === 'Finalizado'
                    ? 'bg-saldado-suave text-saldado'
                    : 'bg-alerta-suave text-alerta'
              }`}
            >
              {etiquetaEstado}
            </span>
          )}
        </div>

        {!partido.esBye && partido.sedeNombre && (
          <p className="flex items-start gap-1 text-xs font-semibold leading-snug text-bosque">
            <MapPin
              className="mt-0.5 h-3 w-3 shrink-0 text-terracota"
              aria-hidden="true"
            />
            <span>{partido.sedeNombre}</span>
          </p>
        )}
      </div>

      {/* Fila Pareja 1 */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
          gano1
            ? 'border-l-4 border-l-saldado bg-lima-suave/45'
            : 'border-l-4 border-l-transparent bg-papel'
        }`}
      >
        <div className="min-w-0 flex-1">
          {editandoEtiquetas && onChangeEtiqueta ? (
            <input
              aria-label={`Origen 1 cruce #${partido.ordenEnLlave ?? ''}`}
              type="text"
              maxLength={60}
              value={draft?.e1 ?? partido.etiquetaOrigen1 ?? ''}
              onChange={(e) => onChangeEtiqueta(partido.id, 1, e.target.value)}
              placeholder="Ej: [1° Zona A]"
              className="min-h-10 w-full rounded-lg border border-borde bg-crema px-2.5 text-base text-bosque outline-none focus:border-bosque"
            />
          ) : partido.pareja1Nombre ? (
            <>
              <p className="flex items-start gap-1 text-xs font-bold leading-snug text-bosque">
                {gano1 && (
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-saldado"
                    aria-hidden="true"
                  />
                )}
                <span>{partido.pareja1Nombre}</span>
              </p>
              <p className="mt-0.5 text-xs text-tinta-suave">
                {partido.escuelita1Nombre || partido.etiquetaOrigen1 || ''}
              </p>
            </>
          ) : (
            <p className="text-xs font-semibold italic text-tinta-suave">
              {partido.etiquetaOrigen1 || 'A definir'}
            </p>
          )}
        </div>

        {!editandoEtiquetas && setsOrdenados.length > 0 && (
          <div className="flex shrink-0 items-center gap-1.5 border-l border-borde pl-2">
            {setsOrdenados.map((s) => (
              <ValorSetCelda
                key={s.numeroSet}
                set={s}
                lado={1}
                ganoFila={gano1}
              />
            ))}
          </div>
        )}
      </div>

      {/* Fila Pareja 2 */}
      <div
        className={`flex items-center justify-between gap-2 border-t border-borde px-3 py-2.5 ${
          gano2
            ? 'border-l-4 border-l-saldado bg-lima-suave/45'
            : 'border-l-4 border-l-transparent bg-papel'
        }`}
      >
        <div className="min-w-0 flex-1">
          {editandoEtiquetas && onChangeEtiqueta ? (
            <input
              aria-label={`Origen 2 cruce #${partido.ordenEnLlave ?? ''}`}
              type="text"
              maxLength={60}
              value={draft?.e2 ?? partido.etiquetaOrigen2 ?? ''}
              onChange={(e) => onChangeEtiqueta(partido.id, 2, e.target.value)}
              placeholder="Ej: [2° Zona B] o BYE"
              className="min-h-10 w-full rounded-lg border border-borde bg-crema px-2.5 text-base text-bosque outline-none focus:border-bosque"
            />
          ) : partido.pareja2Nombre ? (
            <>
              <p className="flex items-start gap-1 text-xs font-bold leading-snug text-bosque">
                {gano2 && (
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-saldado"
                    aria-hidden="true"
                  />
                )}
                <span>{partido.pareja2Nombre}</span>
              </p>
              <p className="mt-0.5 text-xs text-tinta-suave">
                {partido.escuelita2Nombre || partido.etiquetaOrigen2 || ''}
              </p>
            </>
          ) : (
            <p className="text-xs font-semibold italic text-tinta-suave">
              {partido.esBye
                ? partido.etiquetaOrigen2 || 'BYE · Pasa directo'
                : partido.etiquetaOrigen2 || 'A definir'}
            </p>
          )}
        </div>

        {!editandoEtiquetas && setsOrdenados.length > 0 && (
          <div className="flex shrink-0 items-center gap-1.5 border-l border-borde pl-2">
            {setsOrdenados.map((s) => (
              <ValorSetCelda
                key={s.numeroSet}
                set={s}
                lado={2}
                ganoFila={gano2}
              />
            ))}
          </div>
        )}
      </div>

      {((puedeDeshacer && onDeshacerResultado) || (puedeCargar && onCargarResultado)) && (
        <div className="flex items-center justify-end gap-1.5 border-t border-borde bg-crema/70 px-3 py-1.5">
          {puedeDeshacer && onDeshacerResultado && (
            <button
              type="button"
              onClick={() => onDeshacerResultado(partido)}
              aria-label={`Deshacer resultado cruce #${partido.ordenEnLlave ?? ''}`}
              title="Deshacer resultado"
              className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-peligro/35 bg-peligro-suave px-2.5 py-0.5 text-xs font-bold text-peligro hover:bg-peligro hover:text-papel cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Deshacer</span>
            </button>
          )}

          {puedeCargar && onCargarResultado && (
            <button
              type="button"
              onClick={() => onCargarResultado(partido)}
              className="inline-flex min-h-7 items-center gap-1 rounded-lg bg-bosque px-2.5 py-0.5 text-xs font-bold text-lima hover:bg-bosque-suave cursor-pointer"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              <span>{partido.estado === 'Programado' ? 'Cargar' : 'Editar'}</span>
            </button>
          )}
        </div>
      )}
    </article>
  )
}

export function CuadroLlavesBracket({
  partidos,
  onCargarResultado,
  onDeshacerResultado,
  editandoEtiquetas = false,
  primeraInstancia,
  draftEtiquetas,
  onChangeEtiqueta,
}: CuadroLlavesBracketProps) {
  const rondas = useMemo(() => agruparPartidosPorRonda(partidos), [partidos])
  const columnaRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const { codigoPorPartidoId, filasTabla } = useMemo(() => {
    const mapa = new Map<string, string>()
    const filas: Array<{ codigo: string; partido: PartidoBracketData }> = []
    let idx = 1
    for (const r of rondas) {
      for (const p of r.partidos) {
        const codigo = `P${idx}`
        idx += 1
        mapa.set(p.id, codigo)
        if (!p.esBye) {
          filas.push({ codigo, partido: p })
        }
      }
    }
    return { codigoPorPartidoId: mapa, filasTabla: filas }
  }, [rondas])

  if (rondas.length === 0) return null

  const ultimaRonda = rondas[rondas.length - 1]
  const partidoFinal =
    ultimaRonda?.instancia === 'Final' ? ultimaRonda.partidos[0] : null
  const nombreCampeon =
    partidoFinal?.parejaGanadoraId === partidoFinal?.pareja1Id
      ? partidoFinal?.pareja1Nombre
      : partidoFinal?.parejaGanadoraId === partidoFinal?.pareja2Id
        ? partidoFinal?.pareja2Nombre
        : null
  const escuelitaCampeon =
    partidoFinal?.parejaGanadoraId === partidoFinal?.pareja1Id
      ? partidoFinal?.escuelita1Nombre
      : partidoFinal?.parejaGanadoraId === partidoFinal?.pareja2Id
        ? partidoFinal?.escuelita2Nombre
        : null

  function irARonda(instancia: string) {
    const el = columnaRefs.current[instancia]
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })
    }
  }

  return (
    <div className="space-y-3">
      {/* Atajos de ronda + pista visual para celular */}
      {rondas.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {rondas.map((r) => (
              <button
                key={r.instancia}
                type="button"
                onClick={() => irARonda(r.instancia)}
                className="min-h-9 shrink-0 rounded-lg border border-borde bg-papel px-3 py-1 text-xs font-bold text-bosque hover:bg-arena cursor-pointer"
              >
                {r.etiqueta} ({r.partidos.length})
              </button>
            ))}
          </div>
          <span className="text-xs font-medium text-tinta-suave lg:hidden">
            Deslizá horizontalmente para recorrer los cruces →
          </span>
        </div>
      )}

      {/* Árbol de cruces */}
      <div className="overflow-x-auto rounded-2xl border border-borde bg-papel/50 p-4">
        <div className="inline-flex min-w-full items-stretch">
          {rondas.map((ronda, rIdx) => {
            const esUltima = rIdx === rondas.length - 1
            const esPrimera = ronda.instancia === primeraInstancia

            // Agrupar partidos de a 2 cuando hay ronda siguiente para dibujar conectores en Y
            const pares: PartidoBracketData[][] = []
            if (!esUltima) {
              for (let i = 0; i < ronda.partidos.length; i += 2) {
                pares.push(ronda.partidos.slice(i, i + 2))
              }
            }

            return (
              <div
                key={ronda.instancia}
                ref={(el) => {
                  columnaRefs.current[ronda.instancia] = el
                }}
                className="flex flex-col"
              >
                {/* Encabezado de ronda */}
                <div className="mb-4 mr-6 flex w-68 sm:w-72 items-center justify-between border-b-2 border-bosque pb-1.5">
                  <h3 className="font-display text-sm font-bold tracking-wide text-bosque uppercase">
                    {ronda.etiqueta}
                  </h3>
                  <span className="text-xs font-semibold text-tinta-suave tabular-nums">
                    {ronda.partidos.length}{' '}
                    {ronda.partidos.length === 1 ? 'cruce' : 'cruces'}
                  </span>
                </div>

                {/* Columna de cruces con conectores geométricos */}
                {!esUltima ? (
                  <div className="flex flex-1 flex-col justify-around">
                    {pares.map((par, pIdx) => (
                      <div key={pIdx} className="flex flex-1 items-center">
                        <div className="flex h-full flex-col justify-around">
                          {par.map((partido, slotIdx) => {
                            const tienePar = par.length === 2
                            const conectorClase = !tienePar
                              ? 'border-t-2 border-bosque/30'
                              : slotIdx === 0
                                ? 'border-t-2 border-r-2 border-bosque/30 rounded-tr-sm'
                                : 'border-b-2 border-r-2 border-bosque/30 rounded-br-sm'

                            return (
                              <div
                                key={partido.id}
                                className="flex flex-1 items-center py-2"
                              >
                                <CajaCruceBracket
                                  partido={partido}
                                  codigoPartido={codigoPorPartidoId.get(partido.id) ?? ''}
                                  onCargarResultado={onCargarResultado}
                                  onDeshacerResultado={onDeshacerResultado}
                                  editandoEtiquetas={editandoEtiquetas && esPrimera}
                                  draft={draftEtiquetas?.[partido.id]}
                                  onChangeEtiqueta={onChangeEtiqueta}
                                />

                                {/* Brazo saliente hacia el centro del par */}
                                <div className="flex w-5 sm:w-6 self-stretch flex-col">
                                  {tienePar && slotIdx === 1 && (
                                    <div
                                      className={`flex-1 ${conectorClase}`}
                                      aria-hidden="true"
                                    />
                                  )}
                                  {tienePar && slotIdx === 0 && (
                                    <div className="flex-1" aria-hidden="true" />
                                  )}
                                  {!tienePar && (
                                    <div className="flex-1" aria-hidden="true" />
                                  )}

                                  {tienePar && slotIdx === 0 && (
                                    <div
                                      className={`flex-1 ${conectorClase}`}
                                      aria-hidden="true"
                                    />
                                  )}
                                  {tienePar && slotIdx === 1 && (
                                    <div className="flex-1" aria-hidden="true" />
                                  )}
                                  {!tienePar && (
                                    <div
                                      className={`flex-1 ${conectorClase}`}
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        {/* Línea horizontal conectando el par con el siguiente cruce */}
                        <div
                          className="h-0.5 w-5 sm:w-6 shrink-0 bg-bosque/30"
                          aria-hidden="true"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col justify-around">
                    {ronda.partidos.map((partido) => (
                      <div key={partido.id} className="flex flex-1 items-center py-2">
                        <CajaCruceBracket
                          partido={partido}
                          codigoPartido={codigoPorPartidoId.get(partido.id) ?? ''}
                          onCargarResultado={onCargarResultado}
                          onDeshacerResultado={onDeshacerResultado}
                          editandoEtiquetas={editandoEtiquetas && esPrimera}
                          draft={draftEtiquetas?.[partido.id]}
                          onChangeEtiqueta={onChangeEtiqueta}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}

          {/* Columna Campeón cuando la Final ya tiene ganador */}
          {nombreCampeon && (
            <div className="flex flex-col pl-2">
              <div className="mb-4 w-56 border-b-2 border-saldado pb-1.5">
                <h3 className="font-display text-sm font-bold tracking-wide text-saldado uppercase">
                  Campeón
                </h3>
              </div>
              <div className="flex flex-1 items-center">
                <div
                  className="mr-3 h-0.5 w-5 shrink-0 bg-saldado"
                  aria-hidden="true"
                />
                <div className="w-56 rounded-xl border-2 border-saldado bg-bosque p-4 text-papel">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-lima px-2.5 py-0.5 text-xs font-bold text-bosque">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Campeón</span>
                  </div>
                  <p className="mt-2.5 font-display text-base font-bold leading-snug text-papel">
                    {nombreCampeon}
                  </p>
                  {escuelitaCampeon && (
                    <p className="mt-1 text-xs font-medium text-lima">
                      {escuelitaCampeon}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabla resumen: Partidos de las llaves */}
      {filasTabla.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-borde bg-papel">
          <div className="flex items-center justify-between gap-2 border-b border-borde bg-arena/65 px-4 py-2.5">
            <h3 className="font-display text-sm font-bold tracking-wide text-bosque uppercase">
              Partidos de las llaves
            </h3>
            <span className="text-xs font-semibold text-tinta-suave tabular-nums">
              {filasTabla.length}{' '}
              {filasTabla.length === 1 ? 'partido' : 'partidos'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-borde bg-crema/70 text-[11px] font-bold tracking-wider text-tinta-suave uppercase">
                  <th scope="col" className="px-4 py-2.5">
                    N° Partido
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Instancia
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Partido
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Día · Hora
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Club / Sede
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {filasTabla.map(({ codigo, partido: p }) => {
                  const nombre1 =
                    p.pareja1Nombre || p.etiquetaOrigen1 || 'A definir'
                  const nombre2 =
                    p.pareja2Nombre || p.etiquetaOrigen2 || 'A definir'
                  return (
                    <tr key={p.id} className="hover:bg-crema/50">
                      <td className="px-4 py-2.5 font-bold text-bosque tabular-nums whitespace-nowrap">
                        {codigo}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-bosque whitespace-nowrap">
                        {etiquetaInstancia(p.instanciaLlave)}
                      </td>
                      <td className="px-4 py-2.5 text-bosque">
                        {nombre1} <span className="text-tinta-suave">vs</span>{' '}
                        {nombre2}
                      </td>
                      <td className="px-4 py-2.5 text-tinta-suave tabular-nums whitespace-nowrap">
                        {p.fechaHoraProgramada
                          ? formatearDiaHoraCorto(p.fechaHoraProgramada)
                          : 'A confirmar'}
                      </td>
                      <td className="px-4 py-2.5">
                        {p.sedeNombre ? (
                          <div className="space-y-0.5">
                            <span className="font-semibold text-bosque">
                              {p.sedeNombre}
                            </span>
                            {p.sedeDireccion && (
                              <span className="block text-xs text-tinta-suave">
                                {p.sedeDireccion}
                              </span>
                            )}
                            <a
                              href={construirUrlGoogleMaps(p.sedeNombre, p.sedeDireccion)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-bold text-cancha hover:underline"
                            >
                              <span>Cómo llegar</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        ) : (
                          <span className="text-tinta-suave">A confirmar</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
