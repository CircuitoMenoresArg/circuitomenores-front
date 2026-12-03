import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { getMe, login } from '../api/authApi'
import {
  ApiError,
  guardarTokenAlmacenado,
  limpiarTokenAlmacenado,
  obtenerTokenAlmacenado,
  registrarHandlerNoAutorizado,
} from '../api/clienteHttp'
import type { UsuarioAutenticadoDto } from '../types/authDto'
import { AuthContext } from './authContextBase'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => obtenerTokenAlmacenado())
  const [usuario, setUsuario] = useState<UsuarioAutenticadoDto | null>(null)
  const [cargando, setCargando] = useState<boolean>(() => Boolean(obtenerTokenAlmacenado()))
  const [sesionExpirada, setSesionExpirada] = useState(false)

  const cerrarSesion = useCallback((motivoExpirada = false) => {
    limpiarTokenAlmacenado()
    setToken(null)
    setUsuario(null)
    setSesionExpirada(motivoExpirada)
  }, [])

  const limpiarAvisoExpiracion = useCallback(() => {
    setSesionExpirada(false)
  }, [])

  useEffect(() => {
    registrarHandlerNoAutorizado(() => {
      cerrarSesion(true)
    })

    return () => {
      registrarHandlerNoAutorizado(null)
    }
  }, [cerrarSesion])

  useEffect(() => {
    const tokenInicial = obtenerTokenAlmacenado()
    if (!tokenInicial) {
      setCargando(false)
      return
    }

    const controller = new AbortController()
    let activo = true

    async function hidratarUsuario() {
      try {
        const me = await getMe(controller.signal)
        if (!activo) return
        setUsuario(me)
        setToken(tokenInicial)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }
        if (!activo) return
        limpiarTokenAlmacenado()
        setToken(null)
        setUsuario(null)
        if (error instanceof ApiError && error.status === 401) {
          setSesionExpirada(true)
        }
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    void hidratarUsuario()

    return () => {
      activo = false
      controller.abort()
    }
  }, [])

  const iniciarSesion = useCallback(async (email: string, password: string) => {
    const respuesta = await login({ email: email.trim(), password })
    guardarTokenAlmacenado(respuesta.accessToken)
    setToken(respuesta.accessToken)
    setUsuario(respuesta.usuario)
    setSesionExpirada(false)
    setCargando(false)
    return respuesta.usuario
  }, [])

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        cargando,
        sesionExpirada,
        iniciarSesion,
        cerrarSesion,
        limpiarAvisoExpiracion,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
