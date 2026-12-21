import { describe, expect, test } from 'vitest'
import { ApiError } from '@/core/api'
import { uploadTimedOut, type ImportUpload } from '@/core/import-upload'

const failedWith = (error: Error): ImportUpload => ({
  isPending: false,
  data: undefined,
  error,
  reset: () => {},
  mutate: () => {},
})

describe('an upload a gateway gave up on', () => {
  test.each([502, 504, 520, 524])('%i leaves the outcome to the workspace', (status) => {
    expect(uploadTimedOut(failedWith(new ApiError(status, 'gateway')))).toBe(true)
  })

  test.each([400, 413, 422, 500, 503])('%i is a refusal', (status) => {
    expect(uploadTimedOut(failedWith(new ApiError(status, 'refused')))).toBe(false)
  })
})
