import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { ToastContext, type TipoToast } from './toastContextBase'

interface ToastItem {
  id: number
  mensaje: string
  tipo: TipoToast
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const siguienteIdRef = useRef(1)
  const timersRef = useRef<Map<number, number>>(new Map())

  const cerrarToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const mostrarToast = useCallback(
    (mensaje: string, tipo: TipoToast = 'exito') => {
      const id = siguienteIdRef.current++
      setToasts((prev) => [...prev.slice(-2), { id, mensaje, tipo }])
      const timer = window.setTimeout(() => {
        timersRef.current.delete(id)
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3500)
      timersRef.current.set(id, timer)
    },
    [],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer)
      }
      timers.clear()
    }
  }, [])

  const value = useMemo(() => ({ mostrarToast }), [mostrarToast])

  return (
    <ToastContext.Provider value={value}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-20 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 md:bottom-5"
        >
          {toasts.map((toast) => {
            const claseColor =
              toast.tipo === 'exito'
                ? 'border-bosque bg-bosque text-lima'
                : toast.tipo === 'alerta'
                  ? 'border-alerta/40 bg-alerta-suave text-alerta'
                  : 'border-borde bg-papel text-bosque'

            return (
              <div
                key={toast.id}
                role="status"
                className={`pointer-events-auto animate-toast-in flex items-start justify-between gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-bold shadow-lg ${claseColor}`}
              >
                <div className="flex min-w-0 items-start gap-2">
                  {toast.tipo === 'exito' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : toast.tipo === 'alerta' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="leading-snug">{toast.mensaje}</span>
                </div>

                <button
                  type="button"
                  onClick={() => cerrarToast(toast.id)}
                  aria-label="Cerrar notificación"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-80 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </ToastContext.Provider>
  )
}
