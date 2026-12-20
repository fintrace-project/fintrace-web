import { describe, expect, test } from 'vitest'
import type { ImportJob, Workspace } from './api'
import type { ImportSource } from './import-sources'
import { importNew, type ImportPort } from './workspace-import'

const BODY = { workspaceName: 'Imported', defaultCurrency: 'EUR' }
const SOURCE = { id: 'mok', uploadPath: (id: string) => `/upload/${id}` } as ImportSource
const FILE = new File(['dump'], 'dump.mok')
const JOB = { status: 'SUCCEEDED' } as ImportJob

type Call = { kind: 'create'; body: typeof BODY } | { kind: 'upload'; path: string; file: File }

function fakePort({ refuseCreate = false, refuseUpload = false } = {}) {
  const calls: Call[] = []
  const port: ImportPort = {
    createWorkspace: async (body) => {
      calls.push({ kind: 'create', body })
      if (refuseCreate) {
        throw new Error('create refused')
      }
      return { id: 'ws', name: body.workspaceName } as Workspace
    },
    importDump: async (path, file) => {
      calls.push({ kind: 'upload', path, file })
      if (refuseUpload) {
        throw new Error('upload refused')
      }
      return JOB
    },
  }
  return { port, calls }
}

describe('importNew', () => {
  test('with no workspace known, creates one, reports it, and uploads to it', async () => {
    const { port, calls } = fakePort()
    const created: Workspace[] = []

    const job = await importNew(port, BODY, { source: SOURCE, file: FILE }, null, (each) =>
      created.push(each),
    )

    expect(job).toBe(JOB)
    expect(calls).toEqual([
      { kind: 'create', body: BODY },
      { kind: 'upload', path: '/upload/ws', file: FILE },
    ])
    expect(created.map((each) => each.id)).toEqual(['ws'])
  })

  test('with a workspace known, uploads to it and creates nothing', async () => {
    const { port, calls } = fakePort()
    const created: Workspace[] = []

    await importNew(port, BODY, { source: SOURCE, file: FILE }, 'known', (each) => created.push(each))

    expect(calls).toEqual([{ kind: 'upload', path: '/upload/known', file: FILE }])
    expect(created).toEqual([])
  })

  test('a refused create uploads nothing and passes its error on', async () => {
    const { port, calls } = fakePort({ refuseCreate: true })
    const created: Workspace[] = []

    await expect(
      importNew(port, BODY, { source: SOURCE, file: FILE }, null, (each) => created.push(each)),
    ).rejects.toThrow('create refused')

    expect(calls.map((call) => call.kind)).toEqual(['create'])
    expect(created).toEqual([])
  })

  test('a refused upload after a create still reports the workspace and passes its error on', async () => {
    const { port } = fakePort({ refuseUpload: true })
    const created: Workspace[] = []

    await expect(
      importNew(port, BODY, { source: SOURCE, file: FILE }, null, (each) => created.push(each)),
    ).rejects.toThrow('upload refused')

    expect(created.map((each) => each.id)).toEqual(['ws'])
  })
})
