import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Delete, KeyRound, Lock } from 'lucide-react'
import { guardarSesionPlanillero, obtenerSesionPlanillero } from '../api/clienteHttp'
import { loginPlanillero, obtenerInfoSedePlanillero } from '../api/planilleroApi'
import { AlertaErrorBanner } from '../components/AlertaErrorBanner'
import { LogoMarca } from '../components/LogoMarca'
import type { PlanilleroSedeInfoDto } from '../types/planilleroDto'

const TECLAS_NUMERICAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

export function PlanilleroLoginPage() {
  const { etapaSedeId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [infoSede, setInfoSede] = useState<PlanilleroSedeInfoDto | null>(null)
  const [cargandoSede, setCargandoSede] = useState(true)
  const [pin, setPin] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const sesionExistente = obtenerSesionPlanillero()
  const tieneSesionSede = Boolean(
    sesionExistente && sesionExistente.etapaSedeId === etapaSedeId,
  )
  const avisoExpirada = searchParams.get('motivo') === 'sesion-expirada'

  useEffect(() => {
    if (!etapaSedeId) return
    const controller = new AbortController()
    async function cargarInfo() {
      setCargandoSede(true)
      setError(null)
      try {
        const data = await obtenerInfoSedePlanillero(etapaSedeId, controller.signal)
        setInfoSede(data)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err)
      } finally {
        setCargandoSede(false)
      }
    }
    void cargarInfo()
    return () => controller.abort()
  }, [etapaSedeId])

  function agregarDigito(d: string) {
    setError(null)
    setPin((prev) => (prev.length >= 6 ? prev : `${prev}${d}`))
  }

  function borrarUltimo() {
    setError(null)
    setPin((prev) => prev.slice(0, -1))
  }

  function limpiarPin() {
    setError(null)
    setPin('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!etapaSedeId) return
    setError(null)

    const pinLimpio = pin.trim()
    if (pinLimpio.length < 4) {
      setError(new Error('Ingresá el PIN completo de la sede.'))
      return
    }

    setEnviando(true)
    try {
      const res = await loginPlanillero({
        etapaSedeId,
        pin: pinLimpio,
      })
      guardarSesionPlanillero(res)
      navigate(`/planillero/${etapaSedeId}/partidos`, { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setEnviando(false)
    }
  }

  const habilitado = infoSede ? infoSede.habilitado : true

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-crema px-4 py-6">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center">
          <LogoMarca size="md" />
          <span className="mt-3 inline-flex items-center rounded-full bg-bosque px-3 py-1 text-xs font-bold text-lima">
            Planillero en Cancha
          </span>
          {cargandoSede ? (
            <p className="mt-3 text-sm text-tinta-suave">Cargando datos de la sede...</p>
          ) : infoSede ? (
            <>
              <h1 className="mt-2 font-display text-2xl font-bold text-bosque">
                {infoSede.nombreComplejo}
              </h1>
              <p className="mt-0.5 text-sm font-medium text-tinta-suave">
                {infoSede.etapaNombre}
              </p>
            </>
          ) : (
            <h1 className="mt-2 font-display text-2xl font-bold text-bosque">
              Acceso Planillero
            </h1>
          )}
        </div>

        <div className="rounded-2xl border border-borde bg-papel p-5 shadow-xs space-y-4">
          {avisoExpirada && (
            <div
              role="status"
              className="rounded-xl border border-alerta/40 bg-alerta-suave px-3.5 py-2.5 text-xs font-semibold text-alerta"
            >
              Tu sesión de planillero expiró. Volvé a ingresar el PIN de la sede.
            </div>
          )}

          {tieneSesionSede && !avisoExpirada && (
            <button
              type="button"
              onClick={() => navigate(`/planillero/${etapaSedeId}/partidos`)}
              className="min-h-11 w-full rounded-xl bg-lima px-4 py-2.5 text-sm font-bold text-bosque hover:bg-lima-brillo cursor-pointer"
            >
              Continuar en la planilla abierta →
            </button>
          )}

          {infoSede && !infoSede.habilitado && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-alerta/40 bg-alerta-suave p-3.5 text-xs font-semibold text-alerta"
            >
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Esta sede no está habilitada actualmente para carga de planillero (estado
                de etapa: {infoSede.estadoEtapa}).
              </span>
            </div>
          )}

          {Boolean(error) && (
            <AlertaErrorBanner error={error} onCerrar={() => setError(null)} />
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="planillero-pin-input"
                className="mb-1.5 block text-center text-xs font-bold text-bosque uppercase"
              >
                Ingresá el PIN de 6 dígitos
              </label>

              {/* Casillas visuales */}
              <div
                aria-hidden="true"
                className="mb-2.5 grid grid-cols-6 gap-2"
              >
                {Array.from({ length: 6 }).map((_, idx) => {
                  const char = pin[idx] || ''
                  return (
                    <div
                      key={idx}
                      className={`flex h-12 items-center justify-center rounded-xl border text-xl font-extrabold tabular-nums ${
                        char
                          ? 'border-bosque bg-bosque text-lima'
                          : 'border-borde bg-crema text-tinta-suave'
                      }`}
                    >
                      {char ? '•' : ''}
                    </div>
                  )
                })}
              </div>

              <input
                id="planillero-pin-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoComplete="one-time-code"
                value={pin}
                disabled={!habilitado || enviando}
                onChange={(e) => {
                  setError(null)
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                }}
                placeholder="Código de 6 dígitos"
                className="min-h-11 w-full rounded-xl border border-borde bg-crema px-3.5 text-center text-base font-bold tracking-[0.25em] text-bosque tabular-nums outline-none focus:border-bosque"
              />
            </div>

            {/* Teclado numérico táctil grande */}
            <div
              className="grid grid-cols-3 gap-2"
              role="group"
              aria-label="Teclado numérico de PIN"
            >
              {TECLAS_NUMERICAS.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={!habilitado || enviando}
                  onClick={() => agregarDigito(n)}
                  className="min-h-14 rounded-xl border border-borde bg-crema text-xl font-bold text-bosque tabular-nums transition active:scale-95 hover:bg-arena cursor-pointer disabled:opacity-50"
                >
                  {n}
                </button>
              ))}

              <button
                type="button"
                disabled={!habilitado || enviando}
                onClick={limpiarPin}
                className="min-h-14 rounded-xl border border-borde bg-arena text-xs font-bold text-bosque transition hover:bg-borde cursor-pointer disabled:opacity-50"
              >
                Limpiar
              </button>

              <button
                type="button"
                disabled={!habilitado || enviando}
                onClick={() => agregarDigito('0')}
                className="min-h-14 rounded-xl border border-borde bg-crema text-xl font-bold text-bosque tabular-nums transition active:scale-95 hover:bg-arena cursor-pointer disabled:opacity-50"
              >
                0
              </button>

              <button
                type="button"
                disabled={!habilitado || enviando}
                onClick={borrarUltimo}
                aria-label="Borrar último dígito"
                className="flex min-h-14 items-center justify-center rounded-xl border border-borde bg-arena text-bosque transition hover:bg-borde cursor-pointer disabled:opacity-50"
              >
                <Delete className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              disabled={!habilitado || enviando || pin.length < 4}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-bosque px-4 py-3 text-sm font-bold text-lima transition hover:bg-bosque-suave cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>{enviando ? 'Verificando PIN...' : 'Ingresar a planilla'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
