import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { PagoMixtoModal } from '../components/PagoMixtoModal'
import type { PagoDto } from '../types/finanzasDto'
import { OrganizadorEtapaPage } from './OrganizadorEtapaPage'
import { ProfeCuentaPage } from './ProfeCuentaPage'

const ORG_USER = {
  id: 'profe-org-1',
  nombre: 'Profe Organizador',
  email: 'org@bosquecito.ar',
  rol: 'Profesor',
}

const ETAPA_DETALLE = {
  id: 'etapa-1',
  nombre: 'Etapa 3 · El Bosquecito',
  anio: 2026,
  numeroEtapa: 3,
  organizadorId: 'profe-org-1',
  organizadorNombre: 'Profe Organizador',
  precioEscuelita: 12000,
  precioCompetencia: 15000,
  estado: 'InscripcionAbierta',
  publicada: true,
  createdAtUtc: '2026-12-01T12:00:00Z',
  categorias: [],
}

describe('Resumen financiero y Módulo de Caja', () => {
  beforeEach(() => {
    window.localStorage.setItem('cm_access_token', 'jwt-org-test')
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('muestra el estado de cuenta de la escuelita del profesor en ProfeCuentaPage', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(ORG_USER), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1')) {
        return Promise.resolve(
          new Response(JSON.stringify(ETAPA_DETALLE), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/finanzas/mi-escuelita')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                etapaId: 'etapa-1',
                escuelitaId: 'esc-1',
                escuelitaNombre: 'Escuelita Bosquecito',
                cantidadAlumnos: 2,
                totalACobrar: 30000,
                totalPagado: 15000,
                saldoPendiente: 15000,
                alumnos: [
                  {
                    jugadorId: 'j-1',
                    jugadorNombre: 'Mateo Gómez',
                    categoriaNombre: 'Sub-12',
                    arancel: 15000,
                  },
                  {
                    jugadorId: 'j-2',
                    jugadorNombre: 'Lucas Pereyra',
                    categoriaNombre: 'Sub-12',
                    arancel: 15000,
                  },
                ],
                pagos: [
                  {
                    id: 'pago-1',
                    etapaId: 'etapa-1',
                    escuelitaId: 'esc-1',
                    escuelitaNombre: 'Escuelita Bosquecito',
                    monto: 15000,
                    metodoPago: 'Efectivo',
                    fechaPago: '2026-12-03T12:00:00Z',
                    observacion: 'Seña',
                    registradoPorId: 'profe-org-1',
                    createdAtUtc: '2026-12-03T12:00:00Z',
                  },
                ],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/profe/etapas/etapa-1/cuenta']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/profe/etapas/:etapaId/cuenta"
              element={<ProfeCuentaPage />}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText('Escuelita Bosquecito')).toBeInTheDocument()
    })

    expect(screen.getByText('Parcial')).toBeInTheDocument()
    expect(screen.getByText('Mateo Gómez')).toBeInTheDocument()
    expect(screen.getByText(/Efectivo ·/)).toBeInTheDocument()
    expect(screen.getByText(/\$ 30\.000/)).toBeInTheDocument()
  })

  it('registra pagos mixtos (Efectivo + Transferencia), anula pagos y muestra PIN único en sede', async () => {
    const postPayloads: Array<{ escuelitaId: string; monto: number; metodoPago: number }> = []
    let pagosActuales: PagoDto[] = [
      {
        id: 'pago-inicial',
        etapaId: 'etapa-1',
        escuelitaId: 'esc-2',
        escuelitaNombre: 'Club La Cañada',
        monto: 5000,
        metodoPago: 'Efectivo',
        fechaPago: '2026-12-03T10:00:00Z',
        observacion: 'Adelanto',
        registradoPorId: 'profe-org-1',
        createdAtUtc: '2026-12-03T10:00:00Z',
      },
    ]

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method || 'GET'

      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(ORG_USER), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1')) {
        return Promise.resolve(
          new Response(JSON.stringify(ETAPA_DETALLE), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/sedes') && method === 'GET') {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/sedes') && method === 'POST') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              sede: {
                id: 'sede-1',
                etapaId: 'etapa-1',
                nombreComplejo: 'Sede Central',
                direccion: 'Av. Pavón 1200',
                jornadas: [],
              },
              pinPlanillero: '482910',
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/finanzas/resumen')) {
        const totalPagado = pagosActuales.reduce((acc, p) => acc + p.monto, 0)
        return Promise.resolve(
          new Response(
            JSON.stringify({
              etapaId: 'etapa-1',
              totalACobrar: 30000,
              pagadoEfectivo: pagosActuales
                .filter((p) => p.metodoPago === 'Efectivo')
                .reduce((a, p) => a + p.monto, 0),
              pagadoTransferencia: pagosActuales
                .filter((p) => p.metodoPago === 'Transferencia')
                .reduce((a, p) => a + p.monto, 0),
              totalPagado,
              saldoPendiente: 30000 - totalPagado,
              escuelitas: [
                {
                  escuelitaId: 'esc-2',
                  escuelitaNombre: 'Club La Cañada',
                  cantidadAlumnos: 2,
                  totalACobrar: 30000,
                  pagadoEfectivo: pagosActuales
                    .filter((p) => p.metodoPago === 'Efectivo')
                    .reduce((a, p) => a + p.monto, 0),
                  pagadoTransferencia: pagosActuales
                    .filter((p) => p.metodoPago === 'Transferencia')
                    .reduce((a, p) => a + p.monto, 0),
                  totalPagado,
                  saldoPendiente: 30000 - totalPagado,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.includes('/api/etapas/etapa-1/pagos') && method === 'GET') {
        return Promise.resolve(
          new Response(JSON.stringify(pagosActuales), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/pagos') && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          escuelitaId: string
          monto: number
          metodoPago: number
          observacion?: string | null
        }
        postPayloads.push(body)
        const nuevo = {
          id: `pago-${postPayloads.length}`,
          etapaId: 'etapa-1',
          escuelitaId: body.escuelitaId,
          escuelitaNombre: 'Club La Cañada',
          monto: body.monto,
          metodoPago: body.metodoPago === 1 ? 'Efectivo' : 'Transferencia',
          fechaPago: '2026-12-03T15:00:00Z',
          observacion: body.observacion || null,
          registradoPorId: 'profe-org-1',
          createdAtUtc: '2026-12-03T15:00:00Z',
        }
        pagosActuales = [nuevo, ...pagosActuales]
        return Promise.resolve(
          new Response(JSON.stringify(nuevo), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.includes('/api/etapas/etapa-1/pagos/') && method === 'DELETE') {
        const pagoId = url.split('/').pop()
        pagosActuales = pagosActuales.filter((p) => p.id !== pagoId)
        return Promise.resolve(new Response(null, { status: 204 }))
      }

      return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
    })

    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/organizador/etapas/etapa-1']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/organizador/etapas/:etapaId"
              element={<OrganizadorEtapaPage />}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Caja/i })).toBeInTheDocument()
    })

    // 1. Probar creación de sede + modal PIN único
    fireEvent.click(screen.getByRole('tab', { name: /Sedes y PIN/i }))
    fireEvent.change(screen.getByLabelText(/Nombre del complejo/i), {
      target: { value: 'Sede Central' },
    })
    fireEvent.change(screen.getByLabelText(/Dirección/i), {
      target: { value: 'Av. Pavón 1200' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Crear sede y generar PIN/i }))

    await waitFor(() => {
      expect(screen.getByTestId('pin-planillero-valor')).toHaveTextContent('482 · 910')
    })
    fireEvent.click(screen.getByRole('button', { name: /Ya lo guardé/i }))

    // 2. Ir a Caja y registrar pago Mixto (Efectivo + Transferencia)
    fireEvent.click(screen.getByRole('tab', { name: /Caja/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Registrar pago/i })).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Registrar pago/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Mixto' }))

    fireEvent.change(screen.getByLabelText(/Monto en Efectivo/i), {
      target: { value: '15000' },
    })
    fireEvent.change(screen.getByLabelText(/Monto por Transferencia/i), {
      target: { value: '10000' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Confirmar pago/i }))

    await waitFor(() => {
      expect(postPayloads).toHaveLength(2)
    })
    expect(postPayloads[0]).toMatchObject({
      escuelitaId: 'esc-2',
      monto: 15000,
      metodoPago: 1,
    })
    expect(postPayloads[1]).toMatchObject({
      escuelitaId: 'esc-2',
      monto: 10000,
      metodoPago: 2,
    })

    // 3. Anular uno de los pagos (204 No Content)
    const botonesAnular = screen.getAllByRole('button', { name: /Anular/i })
    fireEvent.click(botonesAnular[0])
    fireEvent.click(screen.getByRole('button', { name: 'Anular pago' }))

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Anular/i })).toHaveLength(2)
    })
  })

  it('permite pagar el saldo total en un toque y muestra aviso de excedente si abona de más en efectivo', async () => {
    const postPayloads: Array<{ escuelitaId: string; monto: number; metodoPago: number }> = []
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}')) as {
        escuelitaId: string
        monto: number
        metodoPago: number
      }
      postPayloads.push(body)
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: `pago-${postPayloads.length}`,
            etapaId: 'etapa-1',
            escuelitaId: body.escuelitaId,
            escuelitaNombre: 'Escuelita Bosquecito',
            monto: body.monto,
            metodoPago: body.metodoPago === 1 ? 'Efectivo' : 'Transferencia',
            fechaPago: '2026-12-03T17:00:00Z',
            observacion: null,
            registradoPorId: 'profe-org-1',
            createdAtUtc: '2026-12-03T17:00:00Z',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
    })
    vi.stubGlobal('fetch', fetchMock)

    const onCerrar = vi.fn()
    const onPagoRegistrado = vi.fn()

    const escuelita = {
      escuelitaId: 'esc-1',
      escuelitaNombre: 'Escuelita Bosquecito',
      cantidadAlumnos: 2,
      totalACobrar: 30000,
      pagadoEfectivo: 0,
      pagadoTransferencia: 0,
      totalPagado: 0,
      saldoPendiente: 30000,
    }

    render(
      <PagoMixtoModal
        abierto
        etapaId="etapa-1"
        escuelita={escuelita}
        onCerrar={onCerrar}
        onPagoRegistrado={onPagoRegistrado}
      />,
    )

    // Verifica aviso de excedente si abona de más en efectivo
    fireEvent.change(screen.getByLabelText(/Monto en Efectivo/i), {
      target: { value: '35000' },
    })
    expect(screen.getByRole('status')).toHaveTextContent(/Abona \$ 5\.000 de más/i)

    // Cambia a Transferencia y toca el botón directo "Pagado en su totalidad"
    fireEvent.click(screen.getByRole('button', { name: 'Transferencia' }))
    fireEvent.click(
      screen.getByRole('button', {
        name: /Pagado en su totalidad · Transferencia/i,
      }),
    )

    await waitFor(() => {
      expect(postPayloads).toHaveLength(1)
    })
    expect(postPayloads[0]).toMatchObject({
      escuelitaId: 'esc-1',
      monto: 30000,
      metodoPago: 2,
    })
    expect(onPagoRegistrado).toHaveBeenCalledTimes(1)
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('pide confirmación al rotar PIN, valida break incompleto en jornada y muestra badge A favor si hay saldo negativo', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method || 'GET'

      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(ORG_USER), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1')) {
        return Promise.resolve(
          new Response(JSON.stringify(ETAPA_DETALLE), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/sedes') && method === 'GET') {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'sede-1',
                etapaId: 'etapa-1',
                nombreComplejo: 'Sede Central',
                direccion: 'Av. Pavón 1200',
                jornadas: [],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/sedes/sede-1/rotar-pin') && method === 'POST') {
        return Promise.resolve(
          new Response(
            JSON.stringify({ sedeId: 'sede-1', pinPlanillero: '731905' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.endsWith('/api/etapas/etapa-1/finanzas/resumen')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              etapaId: 'etapa-1',
              totalACobrar: 30000,
              pagadoEfectivo: 35000,
              pagadoTransferencia: 0,
              totalPagado: 35000,
              saldoPendiente: -5000,
              escuelitas: [
                {
                  escuelitaId: 'esc-1',
                  escuelitaNombre: 'Escuelita Bosquecito',
                  cantidadAlumnos: 2,
                  totalACobrar: 30000,
                  pagadoEfectivo: 35000,
                  pagadoTransferencia: 0,
                  totalPagado: 35000,
                  saldoPendiente: -5000,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      if (url.includes('/api/etapas/etapa-1/pagos')) {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      }

      return Promise.reject(new Error(`URL inesperada: ${method} ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/organizador/etapas/etapa-1']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/organizador/etapas/:etapaId"
              element={<OrganizadorEtapaPage />}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Sedes y PIN/i })).toBeInTheDocument()
    })

    // 1. Verificar badge A favor en Caja cuando saldoPendiente < 0
    fireEvent.click(screen.getByRole('tab', { name: /Caja/i }))
    expect(screen.getAllByText('A favor').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Saldo a favor')).toBeInTheDocument()

    // 2. Ir a Sedes y probar confirmación antes de Rotar PIN
    fireEvent.click(screen.getByRole('tab', { name: /Sedes y PIN/i }))
    fireEvent.click(screen.getByRole('button', { name: /Rotar PIN/i }))
    expect(
      screen.getByText(/El PIN anterior dejará de funcionar/i),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Sí, generar nuevo PIN/i }))

    await waitFor(() => {
      expect(screen.getByTestId('pin-planillero-valor')).toHaveTextContent('731 · 905')
    })
    expect(
      screen.getByRole('button', { name: /Copiar PIN de 6 dígitos/i }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Ya lo guardé/i }))

    // 3. Validar error de break incompleto en jornada
    fireEvent.click(screen.getByRole('button', { name: /Agregar jornada/i }))
    fireEvent.change(screen.getByLabelText(/^Fecha$/i), {
      target: { value: '2026-12-12' },
    })
    fireEvent.change(screen.getByLabelText(/Break inicio/i), {
      target: { value: '13:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Guardar jornada/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /completá tanto la hora de inicio como la hora de fin/i,
      )
    })
  })
})
