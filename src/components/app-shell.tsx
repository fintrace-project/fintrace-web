import { Settings } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useMatch } from 'react-router'
import { AppFooter } from '@/components/app-footer'
import { AppSidebar } from '@/components/app-sidebar'
import { AddOperationTab } from '@/components/operation-dialog'
import { UserMenu } from '@/components/user-menu'
import { WorkspaceSheet } from '@/components/workspace-sheet'
import { workspaceSections, workspaceSettings, type Section } from '@/components/workspace-sections'
import { ForbiddenError, type Workspace } from '@/core/api'
import { isWritable } from '@/core/workspaces'
import { useAccounts } from '@/hooks/use-accounts'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useWorkspace } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'
import { accentOf } from '@/lib/accent'
import { NoAccessPage } from '@/pages/no-access'

const roundButton = 'flex size-11 items-center justify-center rounded-full border bg-card'

// Mobile-first (§3.6): a workspace pill, a sheet and a bottom tab bar on phones; a sidebar from `md` up.
export function AppShell() {
  const workspaceId = useMatch('/w/:workspaceId/*')?.params.workspaceId
  const current = useWorkspace(workspaceId)
  const sections = workspaceId ? workspaceSections(workspaceId) : []
  const user = useCurrentUser()
  const { t } = useTranslation()

  if (user.error instanceof ForbiddenError) {
    return <NoAccessPage />
  }

  const writable = current !== undefined && isWritable(current)
  const tabs = sections.filter((section) => !section.desktopOnly)
  const tabOf = (section: Section) => (
    <NavLink
      key={section.to}
      to={section.to}
      end={section.key === 'overview'}
      className={({ isActive }) =>
        cn(
          'flex min-h-13 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground',
          isActive && 'font-bold text-(--ws)',
        )
      }
    >
      <section.icon className="size-[22px]" aria-hidden />
      {t(`sections.${section.key}`)}
    </NavLink>
  )

  return (
    <div
      style={current && accentOf(current.id)}
      className={cn(
        'flex min-h-dvh flex-col md:flex-row md:pb-0',
        sections.length > 0 && 'pb-20',
        current && 'bg-(--ws-soft)',
      )}
    >
      <AppSidebar current={current} sections={sections} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'sticky top-0 z-20 flex items-center justify-between gap-3 bg-background px-4 py-3 md:hidden',
            current && 'bg-(--ws-soft)',
          )}
        >
          <WorkspaceSheet current={current} />
          <div className="flex gap-2">
            {current && (
              <Link
                to={workspaceSettings(current.id)}
                aria-label={t('shell.workspaceSettings')}
                className={roundButton}
              >
                <Settings className="size-[18px]" aria-hidden />
              </Link>
            )}
            <UserMenu />
          </div>
        </header>

        {/* w-full min-w-0: centred in a flex column, it would otherwise take its widest content's width and
            push the page past a phone's screen, rather than leave that content to scroll in its own box */}
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pt-2 pb-5 md:px-8 md:pt-7 md:pb-12">
          <Outlet />
        </main>
        <div className="mx-auto w-full max-w-6xl px-4 pb-4 md:px-8 md:pb-8">
          <AppFooter />
        </div>
      </div>

      {sections.length > 0 && (
        <nav
          aria-label={t('shell.workspaceSections')}
          className={cn(
            'fixed inset-x-0 bottom-0 grid border-t bg-card px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden',
            // While its own form is open the bar stays over the dialog's overlay and takes taps, which a modal
            // dialog turns off for the rest of the page; other dialogs still cover it
            'has-aria-expanded:pointer-events-auto has-aria-expanded:z-60',
            writable ? 'grid-cols-5' : 'grid-cols-4',
          )}
        >
          {tabs.slice(0, 2).map(tabOf)}
          {current && writable && <PhoneAddTab workspace={current} />}
          {tabs.slice(2).map(tabOf)}
        </nav>
      )}
    </div>
  )
}

// On an account's page the form starts on that account, unless it is archived and refuses operations
function PhoneAddTab({ workspace }: { workspace: Workspace }) {
  const accountId = useMatch('/w/:workspaceId/accounts/:accountId')?.params.accountId
  const account = useAccounts(workspace.id).data?.find((each) => each.id === accountId)
  return (
    <AddOperationTab
      workspace={workspace}
      accountId={account && !account.archived ? account.id : undefined}
    />
  )
}
