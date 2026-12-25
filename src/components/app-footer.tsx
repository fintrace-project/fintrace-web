import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formatMinutesAgo } from '@/core/format'
import { useLastSynced } from '@/hooks/use-last-synced'

const links = ['privacy', 'terms', 'help'] as const

export function AppFooter() {
  const { t } = useTranslation()
  const version = import.meta.env.APP_VERSION || t('app.devVersion')
  const build = import.meta.env.APP_BUILD

  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-6 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-6">
        <span>{t('app.allRightsReserved', { years: import.meta.env.COPYRIGHT_YEARS })}</span>
        <nav aria-label={t('app.about')} className="-mx-2 flex">
          {links.map((page) => (
            <Link
              key={page}
              to={`/${page}`}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-control px-2 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-9"
            >
              {t(`info.${page}`)}
            </Link>
          ))}
        </nav>
      </div>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Synced />
        <span>{build ? t('app.versionBuild', { version, build }) : t('app.version', { version })}</span>
      </span>
    </footer>
  )
}

function Synced() {
  const { t } = useTranslation()
  const syncedAt = useLastSynced()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  if (syncedAt === 0) {
    return null
  }
  const minutes = Math.floor((now - syncedAt) / 60_000)
  return (
    <>
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="size-2 rounded-full bg-positive" />
        {minutes < 1 ? t('app.syncedNow') : t('app.synced', { ago: formatMinutesAgo(minutes) })}
      </span>
      <span aria-hidden className="h-3 w-px bg-border" />
    </>
  )
}
