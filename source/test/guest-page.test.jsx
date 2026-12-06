import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { loadGuest, saveRsvp } from '../src/guest'
import App from '../src/App'

// Partial mock: the network calls are stubbed, but the URL parsing stays real
// so the email deep-link behaviour is genuinely under test.
vi.mock('../src/guest', async importOriginal => ({
  ...(await importOriginal()),
  loadGuest: vi.fn(),
  saveRsvp: vi.fn()
}))

const guest = over => ({ name: 'Ada Obi', code: 'ada7f3k', entryPoint: 'church', ...over })

describe('the guest page', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('keeps the church away from a guest invited from the reception', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'reception' }))
    render(<App />)

    expect(await screen.findByRole('heading', { name: /reception/i })).toBeInTheDocument()
    expect(screen.queryByText(/white wedding/i)).not.toBeInTheDocument()
    expect(screen.queryByText('1:00 PM')).not.toBeInTheDocument()
  })

  it('ends the day at the reception for a guest not invited to the after party', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'church', afterparty: false }))
    render(<App />)

    expect(await screen.findByRole('heading', { name: /white wedding/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /reception/i })).toBeInTheDocument()
    expect(screen.queryByText(/after party/i)).not.toBeInTheDocument()
    expect(screen.queryByText('7:00 PM')).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /after party/i })).not.toBeInTheDocument()
    // The after party was the only event with its own dress code.
    expect(screen.queryByText(/wear anything/i)).not.toBeInTheDocument()
  })

  it('gives a church guest the colour theme for the day, and free rein at the after party', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'church' }))
    render(<App />)

    expect(await screen.findByText(/colour theme/i)).toBeInTheDocument()
    expect(screen.getByText(/wear anything/i)).toBeInTheDocument()
  })

  it('never mentions the colour theme to a guest who is only coming to the after party', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'afterparty' }))
    render(<App />)

    expect(await screen.findByText(/wear anything/i)).toBeInTheDocument()
    expect(screen.queryByText(/colour theme/i)).not.toBeInTheDocument()
  })

  it('offers a reception guest a tick for each event they may attend, and no sign-up form', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'reception' }))
    render(<App />)

    expect(await screen.findByRole('checkbox', { name: /reception/i })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /mocktails/i })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /after party/i })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /white wedding/i })).not.toBeInTheDocument()

    // They are already on the list; there is nothing to register for.
    expect(screen.queryByRole('button', { name: /register/i })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/^email$/i)).not.toBeInTheDocument()
  })

  it('saves only the events the guest left ticked', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'reception' }))
    saveRsvp.mockResolvedValue({})
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('checkbox', { name: /mocktails/i }))
    await user.click(screen.getByRole('button', { name: /^confirm$/i }))

    expect(saveRsvp).toHaveBeenCalledWith('ada7f3k', 'yes', ['reception', 'afterparty'])
  })

  it('sends no events at all when a guest declines', async () => {
    loadGuest.mockResolvedValue(guest({ entryPoint: 'church' }))
    saveRsvp.mockResolvedValue({})
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /can't make it/i }))

    expect(saveRsvp).toHaveBeenCalledWith('ada7f3k', 'no', [])
  })

  it('pre-selects a decline from an email link, but never submits it unprompted', async () => {
    window.history.replaceState({}, '', '/?i=ada7f3k&rsvp=no')
    loadGuest.mockResolvedValue(guest({ entryPoint: 'reception' }))
    render(<App />)

    expect(await screen.findByRole('checkbox', { name: /reception/i })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: /after party/i })).not.toBeChecked()
    // A link preview or spam scanner fetching the URL must not RSVP for them.
    expect(saveRsvp).not.toHaveBeenCalled()
  })

  it('welcomes someone without a code: the story, the photos, the day and the gift list', async () => {
    loadGuest.mockResolvedValue(null)
    render(<App />)

    expect(await screen.findByText(/a peep into our life/i)).toBeInTheDocument()
    expect(screen.getByText(/the proposal/i)).toBeInTheDocument()
    expect(screen.getByText(/funplex resort/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /gift list/i })).toBeInTheDocument()
    expect(screen.getByText(/invitation link/i)).toBeInTheDocument()
  })

  it('keeps the schedule, the dress code and the RSVP behind an invitation', async () => {
    loadGuest.mockResolvedValue(null)
    render(<App />)

    await screen.findByText(/invitation link/i)
    // The running order is the whole reason tiers exist. None of it is public.
    expect(screen.queryByText('1:00 PM')).not.toBeInTheDocument()
    expect(screen.queryByText('2:30 PM')).not.toBeInTheDocument()
    expect(screen.queryByText('3:30 PM')).not.toBeInTheDocument()
    expect(screen.queryByText('7:00 PM')).not.toBeInTheDocument()
    expect(screen.queryByText(/white wedding/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/colour theme/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByText(/admit one/i)).not.toBeInTheDocument()
  })
})
