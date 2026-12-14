import { ChartPie, LayoutDashboard, List, Tags, Wallet, type LucideIcon } from 'lucide-react'

export interface Section {
  to: string
  // Its name, under sections in en.yml
  key: 'overview' | 'accounts' | 'categories' | 'operations' | 'statistics'
  icon: LucideIcon
  // In the tab bar only: from `md` up the overview holds the feed itself
  phoneOnly?: true
  // In the sidebar only: the tab bar is full, and a phone reaches it from the workspace's settings
  desktopOnly?: true
}

export const workspaceCategories = (workspaceId: string) => `/w/${workspaceId}/categories`

// On a phone the tab bar puts the add button between Accounts and Operations, in its middle
export const workspaceSections = (workspaceId: string): Section[] => [
  { to: `/w/${workspaceId}`, key: 'overview', icon: LayoutDashboard },
  { to: `/w/${workspaceId}/accounts`, key: 'accounts', icon: Wallet },
  { to: `/w/${workspaceId}/operations`, key: 'operations', icon: List, phoneOnly: true },
  { to: workspaceCategories(workspaceId), key: 'categories', icon: Tags, desktopOnly: true },
  { to: `/w/${workspaceId}/statistics`, key: 'statistics', icon: ChartPie },
]

export const workspaceSettings = (workspaceId: string) => `/w/${workspaceId}/settings`
