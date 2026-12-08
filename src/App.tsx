import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RutaProtegida } from './auth/RutaProtegida'
import { AdminEscuelitasPage } from './pages/AdminEscuelitasPage'
import { AdminEtapasPage } from './pages/AdminEtapasPage'
import { AdminUsuariosPage } from './pages/AdminUsuariosPage'
import { InicioPublicoPage } from './pages/InicioPublicoPage'
import { LoginPage } from './pages/LoginPage'
import { OrganizadorEtapaPage } from './pages/OrganizadorEtapaPage'
import { PlanilleroLoginPage } from './pages/PlanilleroLoginPage'
import { PlanilleroPartidosPage } from './pages/PlanilleroPartidosPage'
import { ProfeCuentaPage } from './pages/ProfeCuentaPage'
import { ProfeEtapasPage } from './pages/ProfeEtapasPage'
import { ProfeInscripcionPage } from './pages/ProfeInscripcionPage'
import { ProfeJugadoresPage } from './pages/ProfeJugadoresPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<InicioPublicoPage />} />
      <Route path="/etapas/:etapaId" element={<InicioPublicoPage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Panel SuperAdmin */}
      <Route
        path="/admin/etapas"
        element={
          <RutaProtegida rolesPermitidos={['SuperAdmin']}>
            <AdminEtapasPage />
          </RutaProtegida>
        }
      />
      <Route
        path="/admin/escuelitas"
        element={
          <RutaProtegida rolesPermitidos={['SuperAdmin']}>
            <AdminEscuelitasPage />
          </RutaProtegida>
        }
      />
      <Route
        path="/admin/usuarios"
        element={
          <RutaProtegida rolesPermitidos={['SuperAdmin']}>
            <AdminUsuariosPage />
          </RutaProtegida>
        }
      />

      {/* Panel Profesor */}
      <Route
        path="/profe/etapas"
        element={
          <RutaProtegida rolesPermitidos={['Profesor']}>
            <ProfeEtapasPage />
          </RutaProtegida>
        }
      />
      <Route
        path="/profe/jugadores"
        element={
          <RutaProtegida rolesPermitidos={['Profesor']}>
            <ProfeJugadoresPage />
          </RutaProtegida>
        }
      />
      <Route
        path="/profe/etapas/:etapaId/inscripcion"
        element={
          <RutaProtegida rolesPermitidos={['Profesor']}>
            <ProfeInscripcionPage />
          </RutaProtegida>
        }
      />
      <Route
        path="/profe/etapas/:etapaId/cuenta"
        element={
          <RutaProtegida rolesPermitidos={['Profesor']}>
            <ProfeCuentaPage />
          </RutaProtegida>
        }
      />

      {/* Panel Organizador (contextual para Profesor organizador o SuperAdmin) */}
      <Route
        path="/organizador/etapas/:etapaId"
        element={
          <RutaProtegida rolesPermitidos={['Profesor', 'SuperAdmin']}>
            <OrganizadorEtapaPage />
          </RutaProtegida>
        }
      />

      {/* Planillero en Sede (acceso por URL/QR + PIN) */}
      <Route path="/planillero/:etapaSedeId" element={<PlanilleroLoginPage />} />
      <Route
        path="/planillero/:etapaSedeId/partidos"
        element={<PlanilleroPartidosPage />}
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
