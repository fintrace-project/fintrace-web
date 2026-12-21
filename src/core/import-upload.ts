import { ApiError, type ImportJob } from '@/core/api'
import type { ImportSource } from '@/core/import-sources'

// An upload's state as the import panel reads it, whichever mutation runs it
export interface ImportUpload {
  isPending: boolean
  data: ImportJob | undefined
  error: Error | null
  reset(): void
  mutate(variables: { source: ImportSource; file: File }): void
}

// A gateway giving up on the upload, not the import failing, so it is told apart from a refusal
const GATEWAY_FAILURES = [502, 504, 520, 524]

export const uploadTimedOut = (upload: ImportUpload) =>
  upload.error instanceof ApiError && GATEWAY_FAILURES.includes(upload.error.status)

// Whether the upload is running or has ended, so what it shows outranks the workspace's status
export const uploadStarted = (upload: ImportUpload) =>
  !!upload.data || upload.isPending || uploadTimedOut(upload)
