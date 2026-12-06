import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { loadGuest } from '../src/guest'
import App from '../src/App'

vi.mock('../src/guest')

const guest = over => ({ name: 'Ada Obi', code: 'ada7f3k', entryPoint: 'church', ...over })

describe('the guest page', () => {
  beforeEach(() => vi.resetAllMocks())

  it('keeps the church away from a guest invited from the reception', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'reception' }))
    render(<App />)

    expect(await screen.findByRole('heading', { name: /reception/i })).toBeInTheDocument()
    expect(screen.queryByText(/white wedding/i)).not.toBeInTheDocument()
    expect(screen.queryByText('1:00 PM')).not.toBeInTheDocument()
  })

  it('asks for an invitation, and gives away nothing, when there is no usable code', async () => {
    loadGuest.mockResolvedValue(null)
    render(<App />)

    expect(await screen.findByText(/invitation link/i)).toBeInTheDocument()
    expect(screen.getByText(/omolade/i)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /reception/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/after party/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /gift list/i })).not.toBeInTheDocument()
  })
})
