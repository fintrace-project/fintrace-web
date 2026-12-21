import { afterEach, describe, expect, test, vi } from 'vitest'
import { EdgeChallengeError, ForbiddenError, getSession } from '.'

const answering = (status: number, headers: Record<string, string>, body = '') =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(body, { status, headers })),
  )

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a refused answer', () => {
  test("Cloudflare's challenge is its own error, not a refusal of access", async () => {
    answering(403, { 'cf-mitigated': 'challenge', 'Content-Type': 'text/html' }, '<!DOCTYPE html>')

    await expect(getSession()).rejects.toBeInstanceOf(EdgeChallengeError)
  })

  test('a 403 without it stays a ForbiddenError', async () => {
    answering(403, { 'Content-Type': 'application/problem+json' }, '{}')

    await expect(getSession()).rejects.toBeInstanceOf(ForbiddenError)
  })
})
