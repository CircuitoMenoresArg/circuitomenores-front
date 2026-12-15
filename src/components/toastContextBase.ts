import { createContext, useContext } from 'react'

export type TipoToast = 'exito' | 'info' | 'alerta'

export interface ToastContextValue {
  mostrarToast: (mensaje: string, tipo?: TipoToast) => void
}

export const ToastContext = createContext<ToastContextValue>({
  mostrarToast: () => {},
})

export function useToast(): ToastContextValue {
  return useContext(ToastContext)
}
