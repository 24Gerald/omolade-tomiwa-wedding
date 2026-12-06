import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { currentUser, signIn, listGuests, addGuest, sendInvitations, listStaff, setStaffPassword } from '../src/admin-data'
import { loadGuest } from '../src/guest'
import App from '../src/App'

vi.mock('../src/admin-data')
vi.mock('../src/guest', async importOriginal => ({
  ...(await importOriginal()),
  loadGuest: vi.fn(),
  saveRsvp: vi.fn()
}))

describe('the admin area', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    loadGuest.mockResolvedValue(null)
    window.history.replaceState({}, '', '/#admin')
  })

  it('asks the couple to sign in before showing anything', async () => {
    currentUser.mockResolvedValue(null)
    render(<App />)

    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('signs in with a username, not an email address', async () => {
    currentUser.mockResolvedValue(null)
    signIn.mockResolvedValue({ username: 'tomiwaomolade', role: 'couple' })
    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText(/username/i), 'tomiwaomolade')
    await user.type(screen.getByLabelText(/password/i), 'a-password')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(signIn).toHaveBeenCalledWith('tomiwaomolade', 'a-password')
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument()
  })

  describe('signed in', () => {
    const GUESTS = [
      { id: '1', code: 'ada7f3k', name: 'Ada Obi', email: 'ada@example.com', entryPoint: 'church', rsvp: 'yes', rsvpEvents: ['church', 'cocktail', 'reception', 'afterparty'], inviteSentAt: '2027-01-04T10:00:00Z' },
      { id: '2', code: 'bem2k9x', name: 'Bem Tar', email: null, phone: '+2348012345678', entryPoint: 'afterparty', rsvp: 'pending', rsvpEvents: [] },
      { id: '3', code: 'chi5m2p', name: 'Chidi Eze', email: 'chidi@example.com', entryPoint: 'reception', rsvp: 'yes', rsvpEvents: ['reception', 'afterparty'] },
      { id: '4', code: 'dami8q4', name: 'Dami Ade', email: 'dami@example.com', entryPoint: 'reception', rsvp: 'no', rsvpEvents: [] }
    ]
    beforeEach(() => {
      currentUser.mockResolvedValue({ username: 'tomiwaomolade', role: 'couple' })
      listGuests.mockResolvedValue(GUESTS)
      listStaff.mockResolvedValue([
        { role: 'couple', label: 'The two of you', username: 'tomiwaomolade', password: null, updatedAt: '2027-01-02T10:00:00Z' },
        { role: 'usher', label: 'Ushers at the door', username: 'qr_omolade_tomiwa', password: null, updatedAt: '2027-01-02T10:00:00Z' }
      ])
      setStaffPassword.mockResolvedValue({})
    })

    it('lists both logins and never offers to show a password', async () => {
      render(<App />)
      await screen.findByText('Ada Obi')

      const staff = screen.getByRole('region', { name: /who can sign in/i })
      expect(within(staff).getByText('tomiwaomolade')).toBeInTheDocument()
      expect(within(staff).getByText('qr_omolade_tomiwa')).toBeInTheDocument()

      // Hashed in the database, so there is nothing to reveal — and no button
      // pretending otherwise.
      expect(within(staff).queryByRole('button', { name: /^show$/i })).not.toBeInTheDocument()
      expect(within(staff).getAllByRole('button', { name: /change password/i })).toHaveLength(2)
    })

    it('refuses the door login at the admin, even once signed in', async () => {
      currentUser.mockResolvedValue({ username: 'qr_omolade_tomiwa', role: 'usher' })
      render(<App />)

      expect(await screen.findByText(/only opens the scanner/i)).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: /headcount/i })).not.toBeInTheDocument()
    })

    it('changes a password from the admin', async () => {
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      const staff = screen.getByRole('region', { name: /who can sign in/i })
      await user.click(within(staff).getAllByRole('button', { name: /change password/i })[1])
      await user.type(within(staff).getByLabelText(/new password/i), 'a-new-one')
      await user.click(within(staff).getByRole('button', { name: /^save$/i }))

      expect(setStaffPassword).toHaveBeenCalledWith('usher', 'a-new-one')
    })

    it('lists every guest with their tier and their reply', async () => {
      render(<App />)

      expect(await screen.findByText('Ada Obi')).toBeInTheDocument()
      expect(screen.getByText('Bem Tar')).toBeInTheDocument()
      expect(screen.getByText('Chidi Eze')).toBeInTheDocument()
      expect(screen.getByText('Dami Ade')).toBeInTheDocument()
    })

    it('counts heads per event, so the caterer can be told', async () => {
      render(<App />)
      await screen.findByText('Ada Obi') // the region renders before the guests arrive
      const heads = screen.getByRole('region', { name: /headcount/i })

      // Ada (all four) + Chidi (reception, afterparty)
      expect(within(heads).getByRole('listitem', { name: /white wedding/i })).toHaveTextContent('1')
      expect(within(heads).getByRole('listitem', { name: /mocktails/i })).toHaveTextContent('1')
      expect(within(heads).getByRole('listitem', { name: /reception/i })).toHaveTextContent('2')
      expect(within(heads).getByRole('listitem', { name: /after party/i })).toHaveTextContent('2')
    })

    it('adds a guest at the tier the couple chose', async () => {
      addGuest.mockResolvedValue({ id: '5' })
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.click(screen.getByRole('button', { name: /new guest/i }))
      await user.type(screen.getByLabelText(/full name/i), 'Ngozi Udo')
      await user.type(screen.getByLabelText(/email/i), 'ngozi@example.com')
      await user.selectOptions(screen.getByLabelText(/invited from/i), 'reception')
      await user.click(screen.getByRole('button', { name: /add guest/i }))

      expect(addGuest).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Ngozi Udo', email: 'ngozi@example.com', entryPoint: 'reception'
      }))
    })

    it('can invite a guest to the church and reception but not the after party', async () => {
      addGuest.mockResolvedValue({ id: '5' })
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.click(screen.getByRole('button', { name: /new guest/i }))
      await user.type(screen.getByLabelText(/full name/i), 'Ngozi Udo')
      await user.selectOptions(screen.getByLabelText(/invited from/i), 'church')
      await user.click(screen.getByRole('checkbox', { name: /after party/i }))
      await user.click(screen.getByRole('button', { name: /add guest/i }))

      expect(addGuest).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Ngozi Udo', entryPoint: 'church', afterparty: false
      }))
    })

    it('says how far through the day each guest is invited', async () => {
      listGuests.mockResolvedValue([
        { id: '1', code: 'a1', name: 'All Day', entryPoint: 'church', afterparty: true, rsvp: 'pending', rsvpEvents: [] },
        { id: '2', code: 'b2', name: 'Leaves Early', entryPoint: 'church', afterparty: false, rsvp: 'pending', rsvpEvents: [] },
        { id: '3', code: 'c3', name: 'Late Only', entryPoint: 'afterparty', afterparty: true, rsvp: 'pending', rsvpEvents: [] }
      ])
      render(<App />)

      expect(await screen.findByText(/white wedding through after party/i)).toBeInTheDocument()
      expect(screen.getByText(/white wedding through reception/i)).toBeInTheDocument()
      expect(screen.getByText(/after party only/i)).toBeInTheDocument()
    })

    it('searches by name, email and tier', async () => {
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.type(screen.getByRole('searchbox'), 'chidi')

      expect(screen.getByText('Chidi Eze')).toBeInTheDocument()
      expect(screen.queryByText('Ada Obi')).not.toBeInTheDocument()
      expect(screen.queryByText('Bem Tar')).not.toBeInTheDocument()
    })

    it('says so plainly when a search matches nobody', async () => {
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.type(screen.getByRole('searchbox'), 'zzzz')

      expect(screen.getByText(/no guest matches/i)).toBeInTheDocument()
    })

    it('builds an invite link from the one URL function', async () => {
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.click(screen.getAllByRole('button', { name: /copy link/i })[0])

      expect(await navigator.clipboard.readText()).toContain('?i=ada7f3k')
    })

    it('puts a ready-to-paste WhatsApp message on the clipboard', async () => {
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.click(screen.getAllByRole('button', { name: /whatsapp/i })[0])

      const msg = await navigator.clipboard.readText()
      expect(msg).toContain('Ada')
      expect(msg).toContain('?i=ada7f3k')
    })

    it('says who a bulk send will reach before sending, and never sends on opening', async () => {
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.click(screen.getByRole('button', { name: /send invitations/i }))

      // Ada already has an invite_sent_at, so she is skipped.
      // Bem has no email address, so he is surfaced for WhatsApp instead.
      const dialog = await screen.findByRole('dialog', { name: /send invitations/i })
      expect(within(dialog).getByText(/2 guests will be emailed/i)).toBeInTheDocument()
      expect(within(dialog).getByText(/1 has no email address/i)).toBeInTheDocument()
      expect(sendInvitations).not.toHaveBeenCalled()

      await user.click(within(dialog).getByRole('button', { name: /send now/i }))
      expect(sendInvitations).toHaveBeenCalledWith(['3', '4'])
    })

    it('can send to one tier only', async () => {
      const user = userEvent.setup()
      render(<App />)
      await screen.findByText('Ada Obi')

      await user.click(screen.getByRole('button', { name: /send invitations/i }))
      const dialog = await screen.findByRole('dialog', { name: /send invitations/i })
      await user.selectOptions(within(dialog).getByLabelText(/who/i), 'afterparty')

      // Bem is the only after-party guest, and he has no email.
      expect(within(dialog).getByText(/0 guests will be emailed/i)).toBeInTheDocument()
      expect(within(dialog).getByRole('button', { name: /send now/i })).toBeDisabled()
    })

    it('summarises who has and has not replied', async () => {
      render(<App />)
      await screen.findByText('Ada Obi') // the region renders before the guests arrive
      const heads = screen.getByRole('region', { name: /headcount/i })

      expect(within(heads).getByRole('listitem', { name: /invited/i })).toHaveTextContent('4')
      expect(within(heads).getByRole('listitem', { name: /coming/i })).toHaveTextContent('2')
      expect(within(heads).getByRole('listitem', { name: /declined/i })).toHaveTextContent('1')
      expect(within(heads).getByRole('listitem', { name: /no reply/i })).toHaveTextContent('1')
    })
  })
})
