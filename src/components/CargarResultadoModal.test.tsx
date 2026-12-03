import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  CargarResultadoModal,
  type PartidoEditableResultado,
} from './CargarResultadoModal'

function crearPartido(tipoFormato: string): PartidoEditableResultado {
  return {
    id: 'partido-1',
    pareja1Id: 'par-1',
    pareja1Nombre: 'Gómez / Pereyra',
    pareja2Id: 'par-2',
    pareja2Nombre: 'Díaz / Ruiz',
    tipoFormato,
    estado: 'Programado',
    parejaGanadoraId: null,
    observacion: null,
    concurrencyToken: 'tok-1',
    sets: [],
  }
}

describe('CargarResultadoModal', () => {
  it('carga partido normal (Competencia 6-3 / 6-4) con confirmación previa', async () => {
    const onGuardar = vi.fn().mockResolvedValue(undefined)
    const onCerrar = vi.fn()

    render(
      <CargarResultadoModal
        abierto
        partido={crearPartido('Competencia6Games')}
        onGuardar={onGuardar}
        onCerrar={onCerrar}
      />,
    )

    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[0],
      { target: { value: '6' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[0],
      { target: { value: '3' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[1],
      { target: { value: '6' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[1],
      { target: { value: '4' } },
    )

    fireEvent.click(screen.getByRole('button', { name: /Revisar y confirmar/i }))

    expect(
      screen.getByText(/6-3\s*\/\s*6-4 · Gana Gómez \/ Pereyra/i),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Confirmar y guardar/i }))

    await waitFor(() => {
      expect(onGuardar).toHaveBeenCalledTimes(1)
    })
    expect(onGuardar).toHaveBeenCalledWith({
      estado: 2,
      ganadorDeclaradoId: 'par-1',
      observacion: null,
      concurrencyToken: 'tok-1',
      sets: [
        {
          numeroSet: 1,
          gamesPareja1: 6,
          gamesPareja2: 3,
          tiebreakPareja1: null,
          tiebreakPareja2: null,
          esSuperTiebreak: false,
        },
        {
          numeroSet: 2,
          gamesPareja1: 6,
          gamesPareja2: 4,
          tiebreakPareja1: null,
          tiebreakPareja2: null,
          esSuperTiebreak: false,
        },
      ],
    })
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('habilita y envía tiebreak cuando un set termina 7-6', async () => {
    const onGuardar = vi.fn().mockResolvedValue(undefined)

    render(
      <CargarResultadoModal
        abierto
        partido={crearPartido('Competencia6Games')}
        onGuardar={onGuardar}
        onCerrar={vi.fn()}
      />,
    )

    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[0],
      { target: { value: '7' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[0],
      { target: { value: '6' } },
    )

    // Aparecen inputs de tiebreak del Set 1
    fireEvent.change(screen.getByLabelText(/Tiebreak Gómez/i), {
      target: { value: '7' },
    })
    fireEvent.change(screen.getByLabelText(/Tiebreak Díaz/i), {
      target: { value: '5' },
    })

    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[1],
      { target: { value: '6' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[1],
      { target: { value: '4' } },
    )

    fireEvent.click(screen.getByRole('button', { name: /Revisar y confirmar/i }))
    fireEvent.click(screen.getByRole('button', { name: /Confirmar y guardar/i }))

    await waitFor(() => {
      expect(onGuardar).toHaveBeenCalledTimes(1)
    })
    expect(onGuardar.mock.calls[0][0].sets[0]).toEqual({
      numeroSet: 1,
      gamesPareja1: 7,
      gamesPareja2: 6,
      tiebreakPareja1: 7,
      tiebreakPareja2: 5,
      esSuperTiebreak: false,
    })
  })

  it('en Escuelita 4 Games al empatar 1-1 exige SuperTiebreak a 10 en el 3er set', async () => {
    const onGuardar = vi.fn().mockResolvedValue(undefined)

    render(
      <CargarResultadoModal
        abierto
        partido={crearPartido('Escuelita4Games')}
        onGuardar={onGuardar}
        onCerrar={vi.fn()}
      />,
    )

    // Set 1: 4-2 para P1
    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[0],
      { target: { value: '4' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[0],
      { target: { value: '2' } },
    )

    // Set 2: 2-4 para P2
    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[1],
      { target: { value: '2' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[1],
      { target: { value: '4' } },
    )

    expect(screen.getByText(/Set 3 · SuperTiebreak a 10/i)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Puntos Gómez/i), {
      target: { value: '10' },
    })
    fireEvent.change(screen.getByLabelText(/Puntos Díaz/i), {
      target: { value: '7' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Revisar y confirmar/i }))
    expect(
      screen.getByText(/STB 10-7 · Gana Gómez \/ Pereyra/i),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Confirmar y guardar/i }))

    await waitFor(() => {
      expect(onGuardar).toHaveBeenCalledTimes(1)
    })
    expect(onGuardar.mock.calls[0][0].sets[2]).toEqual({
      numeroSet: 3,
      gamesPareja1: 0,
      gamesPareja2: 0,
      tiebreakPareja1: 10,
      tiebreakPareja2: 7,
      esSuperTiebreak: true,
    })
  })

  it('permite cargar Walkover (W.O.) sin sets', async () => {
    const onGuardar = vi.fn().mockResolvedValue(undefined)

    render(
      <CargarResultadoModal
        abierto
        partido={crearPartido('Competencia6Games')}
        onGuardar={onGuardar}
        onCerrar={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'W.O.' }))
    fireEvent.click(screen.getByRole('button', { name: 'Díaz / Ruiz' }))
    fireEvent.click(screen.getByRole('button', { name: /Revisar y confirmar/i }))

    expect(screen.getByText(/Walkover \(W\.O\.\) · Gana Díaz \/ Ruiz/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Confirmar y guardar/i }))

    await waitFor(() => {
      expect(onGuardar).toHaveBeenCalledTimes(1)
    })
    expect(onGuardar).toHaveBeenCalledWith({
      estado: 3,
      ganadorDeclaradoId: 'par-2',
      sets: null,
      observacion: null,
      concurrencyToken: 'tok-1',
    })
  })

  it('permite cargar Retiro con sets parciales opcionales', async () => {
    const onGuardar = vi.fn().mockResolvedValue(undefined)

    render(
      <CargarResultadoModal
        abierto
        partido={crearPartido('Competencia6Games')}
        onGuardar={onGuardar}
        onCerrar={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Retiro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gómez / Pereyra' }))
    fireEvent.click(
      screen.getByLabelText(/Cargar games jugados antes del retiro/i),
    )

    fireEvent.change(
      screen.getAllByLabelText(/Gómez \/ Pereyra/i, { selector: 'input' })[0],
      { target: { value: '6' } },
    )
    fireEvent.change(
      screen.getAllByLabelText(/Díaz \/ Ruiz/i, { selector: 'input' })[0],
      { target: { value: '2' } },
    )

    fireEvent.click(screen.getByRole('button', { name: /Revisar y confirmar/i }))
    fireEvent.click(screen.getByRole('button', { name: /Confirmar y guardar/i }))

    await waitFor(() => {
      expect(onGuardar).toHaveBeenCalledTimes(1)
    })
    expect(onGuardar).toHaveBeenCalledWith({
      estado: 4,
      ganadorDeclaradoId: 'par-1',
      observacion: null,
      concurrencyToken: 'tok-1',
      sets: [
        {
          numeroSet: 1,
          gamesPareja1: 6,
          gamesPareja2: 2,
          tiebreakPareja1: null,
          tiebreakPareja2: null,
          esSuperTiebreak: false,
        },
      ],
    })
  })
})
