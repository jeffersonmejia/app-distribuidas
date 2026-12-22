import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { StatusPage, type StatusPageVariant } from './StatusPage'
import { renderWithProviders } from '../../../test/renderWithProviders'

const ALL_VARIANTS: StatusPageVariant[] = [
  'not_found',
  'forbidden',
  'unauthorized',
  'bad_request',
  'rate_limited',
  'server_error',
  'service_unavailable',
]

describe('StatusPage', () => {
  it.each(ALL_VARIANTS)(
    'renderiza mensaje genérico seguro para %s sin exponer códigos HTTP numéricos',
    (variant) => {
      const { container } = renderWithProviders(<StatusPage variant={variant} />, {
        initialPath: '/',
      })
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
      const text = container.textContent ?? ''
      expect(text).not.toMatch(/\b(400|401|403|404|422|429|500|502|503|504)\b/)
    },
  )
})
