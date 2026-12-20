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

// A 504 is the BFF giving up on the upload, not the import failing, so it is told apart from a refusal
export const uploadTimedOut = (upload: ImportUpload) =>
  upload.error instanceof ApiError && upload.error.status === 504

// Whether the upload is running or has ended, so what it shows outranks the workspace's status
export const uploadStarted = (upload: ImportUpload) =>
  !!upload.data || upload.isPending || uploadTimedOut(upload)
