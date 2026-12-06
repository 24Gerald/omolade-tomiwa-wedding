import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import App from '../src/App'

// admin-data is deliberately NOT mocked here: the point is the real sign-in.
vi.mock('../src/guest', async importOriginal => ({
  ...(await importOriginal()),
  loadGuest: vi.fn().mockResolvedValue(null),
  saveRsvp: vi.fn()
}))

describe('signing in', () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear()
    window.history.replaceState({}, '', '/#admin')
  })

  it('turns away a wrong password', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText(/username/i), 'tomiwaomolade')
    await user.type(screen.getByLabelText(/password/i), 'not-the-password')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText(/did not match/i)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /headcount/i })).not.toBeInTheDocument()
  })

  it('turns away an unknown username', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText(/username/i), 'someone-else')
    await user.type(screen.getByLabelText(/password/i), 'anything')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText(/did not match/i)).toBeInTheDocument()
  })

  // Credentials are checked by the API now. What matters from the browser's
  // side is that a failure is reported identically either way, so the form
  // cannot be used to discover which usernames exist.
  it('does not leak which half was wrong', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText(/username/i), 'tomiwaomolade')
    await user.type(screen.getByLabelText(/password/i), 'wrong')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    const knownUser = (await screen.findByText(/did not match/i)).textContent

    await user.clear(screen.getByLabelText(/username/i))
    await user.type(screen.getByLabelText(/username/i), 'nobody-at-all')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    const unknownUser = (await screen.findByText(/did not match/i)).textContent

    expect(knownUser).toBe(unknownUser)
  })
})
