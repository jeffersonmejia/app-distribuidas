import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterChips } from './FilterChips'

const ITEMS = [
  { id: 'all', label: 'Todas', count: 6 },
  { id: 'draft', label: 'Borrador', count: 0 },
  { id: 'active', label: 'Activa', count: 2 },
]

describe('FilterChips', () => {
  it('expone un grupo accesible con aria-pressed y conteos', () => {
    render(<FilterChips items={ITEMS} activeId="all" onSelect={vi.fn()} ariaLabel="Estados" />)

    const group = screen.getByRole('group', { name: 'Estados' })
    const chips = within(group).getAllByRole('button')
    expect(chips).toHaveLength(3)
    expect(within(group).getByRole('button', { name: /^todas/i })).toHaveAttribute('aria-pressed', 'true')
    expect(within(group).getByRole('button', { name: /^borrador/i })).toHaveAttribute('aria-pressed', 'false')
    expect(within(group).getByRole('button', { name: /^activa/i })).toHaveTextContent('2')
  })

  it('mantiene clicable un chip con conteo cero', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<FilterChips items={ITEMS} activeId="all" onSelect={onSelect} />)

    const draft = screen.getByRole('button', { name: /^borrador/i })
    expect(draft).not.toBeDisabled()
    expect(draft).toHaveTextContent('0')

    await user.click(draft)
    expect(onSelect).toHaveBeenCalledWith('draft')
  })
})
