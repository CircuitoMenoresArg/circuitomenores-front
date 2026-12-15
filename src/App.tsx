import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RutaProtegida } from './auth/RutaProtegida'
import { SkeletonPaginaRuta } from './components/SkeletonBloques'
import { ToastProvider } from './components/ToastProvider'
import { InicioPublicoPage } from './pages/InicioPublicoPage'
import { LoginPage } from './pages/LoginPage'

const AdminEscuelitasPage = lazy(() =>
  import('./pages/AdminEscuelitasPage').then((m) => ({ default: m.AdminEscuelitasPage })),
)
const AdminEtapasPage = lazy(() =>
  import('./pages/AdminEtapasPage').then((m) => ({ default: m.AdminEtapasPage })),
)
const AdminUsuariosPage = lazy(() =>
  import('./pages/AdminUsuariosPage').then((m) => ({ default: m.AdminUsuariosPage })),
)
const OrganizadorEtapaPage = lazy(() =>
  import('./pages/OrganizadorEtapaPage').then((m) => ({
    default: m.OrganizadorEtapaPage,
  })),
)
const PlanilleroLoginPage = lazy(() =>
  import('./pages/PlanilleroLoginPage').then((m) => ({ default: m.PlanilleroLoginPage })),
)
const PlanilleroPartidosPage = lazy(() =>
  import('./pages/PlanilleroPartidosPage').then((m) => ({
    default: m.PlanilleroPartidosPage,
  })),
)
const ProfeCuentaPage = lazy(() =>
  import('./pages/ProfeCuentaPage').then((m) => ({ default: m.ProfeCuentaPage })),
)
const ProfeEtapasPage = lazy(() =>
  import('./pages/ProfeEtapasPage').then((m) => ({ default: m.ProfeEtapasPage })),
)
const ProfeInscripcionPage = lazy(() =>
  import('./pages/ProfeInscripcionPage').then((m) => ({
    default: m.ProfeInscripcionPage,
  })),
)
const ProfeJugadoresPage = lazy(() =>
  import('./pages/ProfeJugadoresPage').then((m) => ({ default: m.ProfeJugadoresPage })),
)

export function AppRoutes() {
  return (
    <Suspense fallback={<SkeletonPaginaRuta />}>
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
    </Suspense>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
