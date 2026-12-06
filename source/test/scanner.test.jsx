import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { currentUser } from '../src/admin-data'
import { findGuestByCode, recordCheckin, checkinsAtDoor } from '../src/door'
import { loadGuest } from '../src/guest'
import App from '../src/App'

vi.mock('../src/admin-data')
// Partial: only the three calls that will hit Supabase are stubbed. The door
// rules themselves stay real, since they are the thing under test.
vi.mock('../src/door', async importOriginal => ({
  ...(await importOriginal()),
  findGuestByCode: vi.fn(),
  checkinsAtDoor: vi.fn(),
  recordCheckin: vi.fn()
}))
vi.mock('../src/guest', async importOriginal => ({
  ...(await importOriginal()),
  loadGuest: vi.fn(),
  saveRsvp: vi.fn()
}))

const guest = over => ({ id: '1', code: 'ada7f3k', name: 'Ada Obi', entryPoint: 'church', afterparty: true, ...over })

// Gets an usher signed in and standing at a door.
async function atDoor(user, door = /church/i) {
  render(<App />)
  await user.click(await screen.findByRole('button', { name: door }))
}

describe('the door scanner', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear() // the chosen door persists, and would leak between tests
    loadGuest.mockResolvedValue(null)
    currentUser.mockResolvedValue({ email: 'usher@example.com', role: 'usher' })
    checkinsAtDoor.mockResolvedValue([])
    recordCheckin.mockResolvedValue({})
    window.history.replaceState({}, '', '/#scan')
  })

  it('asks an usher for a username, not an email address', async () => {
    currentUser.mockResolvedValue(null)
    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByLabelText(/username/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/code/i)).not.toBeInTheDocument()
  })

  it('admits a guest who is invited to this door, and names them', async () => {
    findGuestByCode.mockResolvedValue(guest())
    const user = userEvent.setup()
    await atDoor(user)

    await user.type(screen.getByLabelText(/code/i), 'ada7f3k{Enter}')

    expect(await screen.findByText(/^admit$/i)).toBeInTheDocument()
    expect(screen.getByText('Ada Obi')).toBeInTheDocument()
  })

  it('refuses a pass already used at this door, and says when', async () => {
    findGuestByCode.mockResolvedValue(guest())
    checkinsAtDoor.mockResolvedValue([{ guestId: '1', door: 'church', result: 'admitted', at: '2027-02-27T13:14:00+01:00' }])
    const user = userEvent.setup()
    await atDoor(user)

    await user.type(screen.getByLabelText(/code/i), 'ada7f3k{Enter}')

    expect(await screen.findByText(/^do not admit$/i)).toBeInTheDocument()
    expect(screen.getByText(/already admitted here at/i)).toBeInTheDocument()
  })

  it('lets the usher override a repeat, and records who did', async () => {
    findGuestByCode.mockResolvedValue(guest())
    checkinsAtDoor.mockResolvedValue([{ guestId: '1', door: 'church', result: 'admitted', at: '2027-02-27T13:14:00+01:00' }])
    const user = userEvent.setup()
    await atDoor(user)

    await user.type(screen.getByLabelText(/code/i), 'ada7f3k{Enter}')
    await user.click(await screen.findByRole('button', { name: /let them in anyway/i }))

    expect(await screen.findByText(/^admit$/i)).toBeInTheDocument()
    expect(recordCheckin).toHaveBeenLastCalledWith(
      expect.objectContaining({ guestId: '1', door: 'church', result: 'admitted', override: true }))
  })

  it('says plainly when no guest carries the code', async () => {
    findGuestByCode.mockResolvedValue(null)
    const user = userEvent.setup()
    await atDoor(user)

    await user.type(screen.getByLabelText(/code/i), 'nonsense{Enter}')

    expect(await screen.findByText(/not recognised/i)).toBeInTheDocument()
  })

  it('records refusals too, not only the guests it lets through', async () => {
    findGuestByCode.mockResolvedValue(guest({ entryPoint: 'reception' }))
    const user = userEvent.setup()
    await atDoor(user)

    await user.type(screen.getByLabelText(/code/i), 'chi5m2p{Enter}')
    await screen.findByText(/^do not admit$/i)

    expect(recordCheckin).toHaveBeenCalledWith(
      expect.objectContaining({ door: 'church', result: 'refused' }))
  })

  it('reads the OT1 prefix off a scanned QR', async () => {
    findGuestByCode.mockResolvedValue(guest())
    const user = userEvent.setup()
    await atDoor(user)

    await user.type(screen.getByLabelText(/code/i), 'OT1:ADA7F3K{Enter}')

    expect(findGuestByCode).toHaveBeenCalledWith('ada7f3k')
  })

  it('refuses a reception guest at the church door', async () => {
    findGuestByCode.mockResolvedValue(guest({ name: 'Chidi Eze', entryPoint: 'reception' }))
    const user = userEvent.setup()
    await atDoor(user)

    await user.type(screen.getByLabelText(/code/i), 'chi5m2p{Enter}')

    expect(await screen.findByText(/^do not admit$/i)).toBeInTheDocument()
    expect(screen.getByText('Chidi Eze')).toBeInTheDocument()
    expect(screen.getByText(/not invited to the church/i)).toBeInTheDocument()
  })
})
