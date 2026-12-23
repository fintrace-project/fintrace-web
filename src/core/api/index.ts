import createClient, { type Middleware } from 'openapi-fetch'
import { browserZone } from '../time-zone'
import type { components, paths } from './schema'

// Same-origin requests: the browser sends the BFF's session cookie, and no token reaches JavaScript.

export type Workspace = components['schemas']['WorkspaceResponse']
export type Account = components['schemas']['AccountResponse']
export type AccountBalance = components['schemas']['AccountBalanceResponse']
export type CurrencyAmount = components['schemas']['CurrencyAmountResponse']
export type ConvertedAmount = components['schemas']['ConvertedAmountResponse']
export type CurrencyAmounts = components['schemas']['CurrencyAmountsResponse']
export type Granularity = components['schemas']['Granularity']
export type BalanceSeries = components['schemas']['BalancesSeriesResponse']
export type Cashflow = components['schemas']['CashflowResponse']
export type CashflowBucket = components['schemas']['CashflowBucketResponse']
export type Weekdays = components['schemas']['WeekdaysResponse']
export type BalanceAnchor = components['schemas']['BalanceAnchorResponse']
export type Category = components['schemas']['CategoryResponse']
export type CategoryKind = components['schemas']['CategoryKind']
export type CategoryTreeTopNode = components['schemas']['CategoryTreeTopNodeRequest']
export type CategoryTreeNode = components['schemas']['CategoryTreeNodeRequest']
export type CategoryTreeCreated = components['schemas']['CategoryTreeNodeResponse']
export type TopCategories = components['schemas']['TopCategoriesResponse']
export type CategoryTotal = components['schemas']['CategoryTotalResponse']
export type CreateOperationRequest = components['schemas']['CreateOperationRequest']
export type UpdateOperationRequest = components['schemas']['UpdateOperationRequest']
export type CreateTransferRequest = components['schemas']['CreateTransferRequest']
export type UpdateTransferRequest = components['schemas']['UpdateTransferRequest']
export type CoreProblem = components['schemas']['CoreProblem']
export type UserProfile = components['schemas']['UserProfileResponse']
export type ImportJob = components['schemas']['ImportJobResponse']
export type WorkspaceFeedItem = components['schemas']['WorkspaceFeedItemDTO']
export type AccountFeedItem = components['schemas']['AccountFeedItemDTO']
export type OperationFeedItem = components['schemas']['OperationFeedItemDTO']
export type TransferFeedItem =
  components['schemas']['WorkspaceTransferFeedItemDTO'] | components['schemas']['AccountTransferFeedItemDTO']
export type TransferLeg = components['schemas']['TransferLegResponse']
export type PageCursors = components['schemas']['PageCursors']

// The BFF's own answer, outside Core's spec (§7.4)
export type Session = { userId: string; expiresAt: string }

export class UnauthorizedError extends Error {
  constructor() {
    super('Not signed in')
    this.name = 'UnauthorizedError'
  }
}

// Signed in, but without the role Core asks for (§7.4): the UI learns it only from Core's 403
export class ForbiddenError extends Error {
  constructor() {
    super('No access')
    this.name = 'ForbiddenError'
  }
}

export class EdgeChallengeError extends Error {
  constructor() {
    super('Challenged by the edge')
    this.name = 'EdgeChallengeError'
  }
}

export class ApiError extends Error {
  readonly status: number
  // Core's and the BFF's refusals are problem+json; absent when the answer was not
  readonly problem: CoreProblem | undefined

  constructor(status: number, message: string, problem?: CoreProblem) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}

// Core's problem body behind a failure, when the failure is an ApiError that carried one
export const problemOf = (error: Error | null) => (error instanceof ApiError ? error.problem : undefined)

// The message Core attached to one field of a refused request
export const fieldError = (error: Error | null, field: string) =>
  problemOf(error)?.errors?.find((each) => each.field === field)?.message

export const hasFieldErrors = (error: Error) => (problemOf(error)?.errors?.length ?? 0) > 0

const isJson = (response: Response) => response.headers.get('Content-Type')?.includes('json') ?? false

async function refuseFailures(path: string, response: Response): Promise<void> {
  if (response.headers.get('cf-mitigated') === 'challenge') {
    throw new EdgeChallengeError()
  }
  if (response.status === 401) {
    throw new UnauthorizedError()
  }
  if (response.status === 403) {
    throw new ForbiddenError()
  }
  if (!response.ok) {
    const problem = isJson(response) ? ((await response.clone().json()) as CoreProblem) : undefined
    throw new ApiError(response.status, problem?.detail ?? `${path} answered ${response.status}`, problem)
  }
  // An SPA fallback answers any unknown path with index.html and a 200, so a 2xx alone proves nothing.
  if (response.status !== 204 && !isJson(response)) {
    throw new ApiError(response.status, `${path} did not answer with JSON`)
  }
}

const failures: Middleware = {
  async onResponse({ request, response }) {
    await refuseFailures(new URL(request.url).pathname, response)
    return undefined
  },
}

export const api = createClient<paths>()
api.use(failures)

// The middleware has already thrown for every failure, so a result without data is a client defect
export function dataOf<T>(result: { data?: T }): T {
  if (result.data === undefined) {
    throw new Error('A successful response carried no body')
  }
  return result.data
}

// Archived ones too: every workspace is found in this list, so a hidden one could not be opened or
// unarchived. The selector filters them out itself.
export async function listWorkspaces(signal?: AbortSignal): Promise<Workspace[]> {
  const result = await api.GET('/api/v1/workspaces', {
    params: { query: { includeArchived: true } },
    signal,
  })
  return dataOf(result).items
}

// The BFF answers from its session store without calling Core, never extending the session; no session
// is a 401, so a caller that only asks must catch the UnauthorizedError.
export async function getSession(signal?: AbortSignal): Promise<Session> {
  const response = await fetch('/auth/session', { headers: { Accept: 'application/json' }, signal })
  await refuseFailures('/auth/session', response)
  return (await response.json()) as Session
}

// Uploads go to an importer, not Core, and the generated paths leave `/import` out, so this call is
// written by hand on Core's generated job type, which every importer answers in. A refused import
// answers 422 with the FAILED job and its problems: that is the result to show, not a failure. The dump's
// wall-clock times are read in the browser's zone.
export async function importDump(path: string, file: File): Promise<ImportJob> {
  const body = new FormData()
  body.append('file', file)
  body.append('timeZone', browserZone())
  const response = await fetch(path, { method: 'POST', body, headers: { Accept: 'application/json' } })
  const type = response.headers.get('Content-Type') ?? ''
  if (response.status === 422 && type.includes('json') && !type.includes('problem+json')) {
    return (await response.json()) as ImportJob
  }
  await refuseFailures(path, response)
  return (await response.json()) as ImportJob
}
