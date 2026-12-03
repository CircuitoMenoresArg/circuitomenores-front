import { useState } from 'react'
import { Check, Trophy, X } from 'lucide-react'
import { EstadoPartidoNum } from '../types/comunDto'
import type {
  CargarResultadoPartidoDto,
  SetPartidoInputDto,
} from '../types/planilleroDto'
import type { SetPartidoDto } from '../types/zonaDto'
import { AlertaErrorBanner } from './AlertaErrorBanner'

export interface PartidoEditableResultado {
  id: string
  pareja1Id: string | null
  pareja1Nombre: string | null
  pareja2Id: string | null
  pareja2Nombre: string | null
  tipoFormato: string
  estado: string
  parejaGanadoraId: string | null
  observacion: string | null
  concurrencyToken: string
  sets: SetPartidoDto[]
}

interface SetFormState {
  g1: string
  g2: string
  tb1: string
  tb2: string
}

interface CargarResultadoModalProps {
  abierto: boolean
  partido: PartidoEditableResultado | null
  onGuardar: (dto: CargarResultadoPartidoDto) => Promise<void>
  onCerrar: () => void
}

function crearSetVacio(): SetFormState {
  return { g1: '', g2: '', tb1: '', tb2: '' }
}

function inicializarSet(
  sets: SetPartidoDto[],
  numeroSet: number,
  esEscuelita: boolean,
): SetFormState {
  const encontrado = sets.find((s) => s.numeroSet === numeroSet)
  if (!encontrado) return crearSetVacio()
  if (esEscuelita && numeroSet === 3 && encontrado.esSuperTiebreak) {
    return {
      g1: '',
      g2: '',
      tb1: encontrado.tiebreakPareja1 !== null ? String(encontrado.tiebreakPareja1) : '',
      tb2: encontrado.tiebreakPareja2 !== null ? String(encontrado.tiebreakPareja2) : '',
    }
  }
  return {
    g1: String(encontrado.gamesPareja1),
    g2: String(encontrado.gamesPareja2),
    tb1: encontrado.tiebreakPareja1 !== null ? String(encontrado.tiebreakPareja1) : '',
    tb2: encontrado.tiebreakPareja2 !== null ? String(encontrado.tiebreakPareja2) : '',
  }
}

function requiereTiebreakNormal(g1: number, g2: number, meta: number): boolean {
  if (meta === 4) {
    return (g1 === 4 && g2 === 3) || (g1 === 3 && g2 === 4)
  }
  return (g1 === 7 && g2 === 6) || (g1 === 6 && g2 === 7)
}

function obtenerGanadorSetNormal(s: SetFormState): 1 | 2 | null {
  if (s.g1.trim() === '' || s.g2.trim() === '') return null
  const n1 = Number(s.g1)
  const n2 = Number(s.g2)
  if (!Number.isInteger(n1) || !Number.isInteger(n2) || n1 === n2) return null
  return n1 > n2 ? 1 : 2
}

export function CargarResultadoModal({
  abierto,
  partido,
  onGuardar,
  onCerrar,
}: CargarResultadoModalProps) {
  const esEscuelita = partido?.tipoFormato === 'Escuelita4Games'
  const metaGames = esEscuelita ? 4 : 6

  const estadoInicial =
    partido?.estado === 'Walkover'
      ? 'Walkover'
      : partido?.estado === 'Retiro'
        ? 'Retiro'
        : 'Finalizado'

  const [tipoCierre, setTipoCierre] = useState<'Finalizado' | 'Walkover' | 'Retiro'>(
    estadoInicial,
  )
  const [ganadorId, setGanadorId] = useState<string>(partido?.parejaGanadoraId || '')
  const [set1, setSet1] = useState<SetFormState>(() =>
    inicializarSet(partido?.sets || [], 1, esEscuelita),
  )
  const [set2, setSet2] = useState<SetFormState>(() =>
    inicializarSet(partido?.sets || [], 2, esEscuelita),
  )
  const [set3, setSet3] = useState<SetFormState>(() =>
    inicializarSet(partido?.sets || [], 3, esEscuelita),
  )
  const [incluirSetsRetiro, setIncluirSetsRetiro] = useState<boolean>(
    () => estadoInicial === 'Retiro' && (partido?.sets?.length || 0) > 0,
  )
  const [observacion, setObservacion] = useState<string>(partido?.observacion || '')
  const [pasoConfirmacion, setPasoConfirmacion] = useState(false)
  const [payloadPreparado, setPayloadPreparado] =
    useState<CargarResultadoPartidoDto | null>(null)
  const [resumenVisual, setResumenVisual] = useState<string>('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  if (!abierto || !partido) return null

  const nombreP1 = partido.pareja1Nombre || 'Pareja 1'
  const nombreP2 = partido.pareja2Nombre || 'Pareja 2'

  const gSet1 = obtenerGanadorSetNormal(set1)
  const gSet2 = obtenerGanadorSetNormal(set2)
  const empato1a1 =
    (gSet1 === 1 && gSet2 === 2) || (gSet1 === 2 && gSet2 === 1)

  const set1ConTb =
    set1.g1 !== '' &&
    set1.g2 !== '' &&
    requiereTiebreakNormal(Number(set1.g1), Number(set1.g2), metaGames)
  const set2ConTb =
    set2.g1 !== '' &&
    set2.g2 !== '' &&
    requiereTiebreakNormal(Number(set2.g1), Number(set2.g2), metaGames)
  const set3ConTb =
    !esEscuelita &&
    set3.g1 !== '' &&
    set3.g2 !== '' &&
    requiereTiebreakNormal(Number(set3.g1), Number(set3.g2), metaGames)

  function construirSetNormal(
    numeroSet: number,
    s: SetFormState,
    conTb: boolean,
  ): SetPartidoInputDto {
    const g1 = Number(s.g1)
    const g2 = Number(s.g2)
    if (s.g1.trim() === '' || s.g2.trim() === '' || !Number.isInteger(g1) || !Number.isInteger(g2)) {
      throw new Error(`Completá los games del Set ${numeroSet}.`)
    }
    if (conTb) {
      const tb1 = Number(s.tb1)
      const tb2 = Number(s.tb2)
      if (s.tb1.trim() === '' || s.tb2.trim() === '' || !Number.isInteger(tb1) || !Number.isInteger(tb2)) {
        throw new Error(`Completá los puntos del Tiebreak en el Set ${numeroSet}.`)
      }
      return {
        numeroSet,
        gamesPareja1: g1,
        gamesPareja2: g2,
        tiebreakPareja1: tb1,
        tiebreakPareja2: tb2,
        esSuperTiebreak: false,
      }
    }
    return {
      numeroSet,
      gamesPareja1: g1,
      gamesPareja2: g2,
      tiebreakPareja1: null,
      tiebreakPareja2: null,
      esSuperTiebreak: false,
    }
  }

  function prepararConfirmacion() {
    if (!partido) return
    setError(null)
    const obsLimpia = observacion.trim() || null

    try {
      if (tipoCierre === 'Walkover') {
        if (!ganadorId) {
          throw new Error('Seleccioná la pareja ganadora por Walkover (W.O.).')
        }
        const ganadorNombre = ganadorId === partido.pareja1Id ? nombreP1 : nombreP2
        setPayloadPreparado({
          estado: EstadoPartidoNum.Walkover,
          ganadorDeclaradoId: ganadorId,
          sets: null,
          observacion: obsLimpia,
          concurrencyToken: partido.concurrencyToken,
        })
        setResumenVisual(`Walkover (W.O.) · Gana ${ganadorNombre}`)
        setPasoConfirmacion(true)
        return
      }

      if (tipoCierre === 'Retiro') {
        if (!ganadorId) {
          throw new Error('Seleccioná la pareja ganadora tras el retiro.')
        }
        const ganadorNombre = ganadorId === partido.pareja1Id ? nombreP1 : nombreP2
        let setsRetiro: SetPartidoInputDto[] | null = null
        let detalleSets = ''

        if (incluirSetsRetiro) {
          const lista: SetPartidoInputDto[] = []
          if (set1.g1.trim() !== '' || set1.g2.trim() !== '') {
            lista.push(construirSetNormal(1, set1, set1ConTb))
          }
          if (set2.g1.trim() !== '' || set2.g2.trim() !== '') {
            lista.push(construirSetNormal(2, set2, set2ConTb))
          }
          if (lista.length > 0) {
            setsRetiro = lista
            detalleSets = ` (${lista.map((s) => `${s.gamesPareja1}-${s.gamesPareja2}`).join(' · ')})`
          }
        }

        setPayloadPreparado({
          estado: EstadoPartidoNum.Retiro,
          ganadorDeclaradoId: ganadorId,
          sets: setsRetiro,
          observacion: obsLimpia,
          concurrencyToken: partido.concurrencyToken,
        })
        setResumenVisual(`Retiro${detalleSets} · Gana ${ganadorNombre}`)
        setPasoConfirmacion(true)
        return
      }

      // Finalizado
      const sets: SetPartidoInputDto[] = [
        construirSetNormal(1, set1, set1ConTb),
        construirSetNormal(2, set2, set2ConTb),
      ]

      const w1 = sets[0].gamesPareja1 > sets[0].gamesPareja2 ? 1 : 2
      const w2 = sets[1].gamesPareja1 > sets[1].gamesPareja2 ? 1 : 2
      if (sets[0].gamesPareja1 === sets[0].gamesPareja2 || sets[1].gamesPareja1 === sets[1].gamesPareja2) {
        throw new Error('Los sets completos no pueden terminar empatados.')
      }

      let ganadorFinalId = w1 === 1 ? partido.pareja1Id : partido.pareja2Id

      if (w1 !== w2) {
        if (esEscuelita) {
          const p1 = Number(set3.tb1)
          const p2 = Number(set3.tb2)
          if (
            set3.tb1.trim() === '' ||
            set3.tb2.trim() === '' ||
            !Number.isInteger(p1) ||
            !Number.isInteger(p2)
          ) {
            throw new Error('El empate 1-1 en Escuelita requiere cargar el SuperTiebreak a 10.')
          }
          if (p1 === p2) {
            throw new Error('El SuperTiebreak no puede terminar empatado.')
          }
          sets.push({
            numeroSet: 3,
            gamesPareja1: 0,
            gamesPareja2: 0,
            tiebreakPareja1: p1,
            tiebreakPareja2: p2,
            esSuperTiebreak: true,
          })
          ganadorFinalId = p1 > p2 ? partido.pareja1Id : partido.pareja2Id
        } else {
          const s3 = construirSetNormal(3, set3, set3ConTb)
          if (s3.gamesPareja1 === s3.gamesPareja2) {
            throw new Error('El tercer set no puede terminar empatado.')
          }
          sets.push(s3)
          ganadorFinalId = s3.gamesPareja1 > s3.gamesPareja2 ? partido.pareja1Id : partido.pareja2Id
        }
      }

      const ganadorNombre = ganadorFinalId === partido.pareja1Id ? nombreP1 : nombreP2
      const textoSets = sets
        .map((s) => {
          if (s.esSuperTiebreak) {
            return `STB ${s.tiebreakPareja1}-${s.tiebreakPareja2}`
          }
          const tb =
            s.tiebreakPareja1 !== null && s.tiebreakPareja2 !== null
              ? ` (${s.tiebreakPareja1}-${s.tiebreakPareja2})`
              : ''
          return `${s.gamesPareja1}-${s.gamesPareja2}${tb}`
        })
        .join('  /  ')

      setPayloadPreparado({
        estado: EstadoPartidoNum.Finalizado,
        ganadorDeclaradoId: ganadorFinalId,
        sets,
        observacion: obsLimpia,
        concurrencyToken: partido.concurrencyToken,
      })
      setResumenVisual(`${textoSets} · Gana ${ganadorNombre}`)
      setPasoConfirmacion(true)
    } catch (err) {
      setError(err)
    }
  }

  async function confirmarEnvio() {
    if (!payloadPreparado) return
    setGuardando(true)
    setError(null)
    try {
      await onGuardar(payloadPreparado)
      onCerrar()
    } catch (err) {
      setError(err)
      setPasoConfirmacion(false)
    } finally {
      setGuardando(false)
    }
  }

  function renderInputsSet(
    numeroSet: number,
    valor: SetFormState,
    onChange: (nuevo: SetFormState) => void,
    conTiebreak: boolean,
  ) {
    return (
      <div className="rounded-xl border border-borde bg-crema p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-bosque uppercase">
            Set {numeroSet} · A {metaGames} games
          </span>
          {conTiebreak && (
            <span className="rounded-full bg-lima-suave px-2 py-0.5 text-xs font-bold text-saldado">
              Tiebreak a 7
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor={`set-${numeroSet}-g1`}
              className="mb-1 block truncate text-xs font-semibold text-tinta-suave"
            >
              {nombreP1}
            </label>
            <input
              id={`set-${numeroSet}-g1`}
              type="number"
              inputMode="numeric"
              min={0}
              max={10}
              value={valor.g1}
              onChange={(e) => onChange({ ...valor, g1: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-center text-lg font-bold text-bosque tabular-nums outline-none focus:border-bosque"
            />
          </div>

          <div>
            <label
              htmlFor={`set-${numeroSet}-g2`}
              className="mb-1 block truncate text-xs font-semibold text-tinta-suave"
            >
              {nombreP2}
            </label>
            <input
              id={`set-${numeroSet}-g2`}
              type="number"
              inputMode="numeric"
              min={0}
              max={10}
              value={valor.g2}
              onChange={(e) => onChange({ ...valor, g2: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-borde bg-papel px-3 text-center text-lg font-bold text-bosque tabular-nums outline-none focus:border-bosque"
            />
          </div>
        </div>

        {conTiebreak && (
          <div className="grid grid-cols-2 gap-2.5 border-t border-borde pt-2.5">
            <div>
              <label
                htmlFor={`set-${numeroSet}-tb1`}
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Tiebreak {nombreP1.split('/')[0]}
              </label>
              <input
                id={`set-${numeroSet}-tb1`}
                type="number"
                inputMode="numeric"
                min={0}
                max={50}
                value={valor.tb1}
                onChange={(e) => onChange({ ...valor, tb1: e.target.value })}
                placeholder="7"
                className="min-h-11 w-full rounded-xl border border-bosque/40 bg-papel px-3 text-center text-base font-bold text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>

            <div>
              <label
                htmlFor={`set-${numeroSet}-tb2`}
                className="mb-1 block text-xs font-semibold text-bosque"
              >
                Tiebreak {nombreP2.split('/')[0]}
              </label>
              <input
                id={`set-${numeroSet}-tb2`}
                type="number"
                inputMode="numeric"
                min={0}
                max={50}
                value={valor.tb2}
                onChange={(e) => onChange({ ...valor, tb2: e.target.value })}
                placeholder="5"
                className="min-h-11 w-full rounded-xl border border-bosque/40 bg-papel px-3 text-center text-base font-bold text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bosque/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resultado-modal-titulo"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-borde bg-papel shadow-2xl">
        <div className="flex items-start justify-between gap-3 bg-bosque px-5 py-4 text-papel">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lima px-2.5 py-0.5 text-xs font-bold text-bosque">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              {esEscuelita ? 'Escuelita · 4 Games + STB 10' : 'Competencia · 6 Games'}
            </span>
            <h3 id="resultado-modal-titulo" className="mt-2 font-display text-lg font-bold">
              {nombreP1} vs {nombreP2}
            </h3>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            aria-label="Cerrar carga de resultado"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-arena hover:bg-bosque-suave cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {Boolean(error) && (
            <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
          )}

          {pasoConfirmacion ? (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-bosque bg-crema p-4 text-center space-y-2">
                <p className="text-xs font-bold text-tinta-suave uppercase">
                  Confirmar resultado antes de guardar
                </p>
                <p className="font-display text-lg font-bold text-bosque tabular-nums">
                  {resumenVisual}
                </p>
                {observacion.trim() && (
                  <p className="text-xs text-tinta-suave">Obs: {observacion.trim()}</p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={guardando}
                  onClick={() => setPasoConfirmacion(false)}
                  className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-semibold text-bosque hover:bg-arena cursor-pointer"
                >
                  Volver a editar
                </button>
                <button
                  type="button"
                  disabled={guardando}
                  onClick={() => void confirmarEnvio()}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-lima px-5 py-2 text-sm font-bold text-bosque hover:bg-lima-brillo cursor-pointer disabled:opacity-50"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{guardando ? 'Guardando...' : 'Confirmar y guardar'}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-bosque">
                  Tipo de resolución
                </span>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-borde bg-arena p-1">
                  {(['Finalizado', 'Walkover', 'Retiro'] as const).map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => {
                        setTipoCierre(op)
                        setError(null)
                      }}
                      className={`min-h-11 rounded-lg px-2 py-1.5 text-xs font-bold transition cursor-pointer ${
                        tipoCierre === op
                          ? 'bg-bosque text-lima'
                          : 'text-tinta-suave hover:text-bosque'
                      }`}
                    >
                      {op === 'Walkover' ? 'W.O.' : op}
                    </button>
                  ))}
                </div>
              </div>

              {(tipoCierre === 'Walkover' || tipoCierre === 'Retiro') && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-bosque">
                    ¿Qué pareja ganó el partido?
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      { id: partido.pareja1Id || '', nombre: nombreP1 },
                      { id: partido.pareja2Id || '', nombre: nombreP2 },
                    ].map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setGanadorId(op.id)}
                        className={`min-h-11 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                          ganadorId === op.id
                            ? 'border-bosque bg-lima text-bosque'
                            : 'border-borde bg-crema text-bosque hover:bg-arena'
                        }`}
                      >
                        {op.nombre}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tipoCierre === 'Finalizado' && (
                <div className="space-y-3">
                  {renderInputsSet(1, set1, setSet1, set1ConTb)}
                  {renderInputsSet(2, set2, setSet2, set2ConTb)}

                  {empato1a1 &&
                    (esEscuelita ? (
                      <div className="rounded-xl border-2 border-bosque bg-lima-suave/60 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-bosque uppercase">
                            Set 3 · SuperTiebreak a 10
                          </span>
                          <span className="rounded-full bg-bosque px-2 py-0.5 text-xs font-bold text-lima">
                            Dif. 2 pts
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor="stb-p1"
                              className="mb-1 block truncate text-xs font-semibold text-bosque"
                            >
                              Puntos {nombreP1.split('/')[0]}
                            </label>
                            <input
                              id="stb-p1"
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={50}
                              value={set3.tb1}
                              onChange={(e) => setSet3({ ...set3, tb1: e.target.value })}
                              placeholder="10"
                              className="min-h-11 w-full rounded-xl border border-bosque/40 bg-papel px-3 text-center text-lg font-bold text-bosque tabular-nums outline-none focus:border-bosque"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="stb-p2"
                              className="mb-1 block truncate text-xs font-semibold text-bosque"
                            >
                              Puntos {nombreP2.split('/')[0]}
                            </label>
                            <input
                              id="stb-p2"
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={50}
                              value={set3.tb2}
                              onChange={(e) => setSet3({ ...set3, tb2: e.target.value })}
                              placeholder="7"
                              className="min-h-11 w-full rounded-xl border border-bosque/40 bg-papel px-3 text-center text-lg font-bold text-bosque tabular-nums outline-none focus:border-bosque"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      renderInputsSet(3, set3, setSet3, set3ConTb)
                    ))}
                </div>
              )}

              {tipoCierre === 'Retiro' && (
                <div className="space-y-3">
                  <label className="flex min-h-10 items-center gap-2 text-xs font-semibold text-bosque cursor-pointer">
                    <input
                      type="checkbox"
                      checked={incluirSetsRetiro}
                      onChange={(e) => setIncluirSetsRetiro(e.target.checked)}
                      className="h-4 w-4 accent-bosque"
                    />
                    <span>Cargar games jugados antes del retiro (opcional)</span>
                  </label>
                  {incluirSetsRetiro && (
                    <div className="space-y-2.5">
                      {renderInputsSet(1, set1, setSet1, set1ConTb)}
                      {renderInputsSet(2, set2, setSet2, set2ConTb)}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="resultado-observacion"
                  className="mb-1 block text-xs font-semibold text-bosque"
                >
                  Observación (opcional)
                </label>
                <input
                  id="resultado-observacion"
                  type="text"
                  maxLength={450}
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  placeholder="Ej. Lesión leve / Cambio de horario"
                  className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-base text-bosque outline-none focus:border-bosque"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onCerrar}
                  className="min-h-11 rounded-xl border border-borde bg-crema px-4 py-2 text-sm font-semibold text-bosque hover:bg-arena cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={prepararConfirmacion}
                  className="min-h-11 rounded-xl bg-bosque px-5 py-2 text-sm font-bold text-lima hover:bg-bosque-suave cursor-pointer"
                >
                  Revisar y confirmar
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
