import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

// Heads the pages open without signing in
export function PublicHeader() {
  const { t } = useTranslation()
  return (
    <header className="mx-auto flex h-14 w-full max-w-5xl items-center px-4">
      <Link
        to="/"
        className="flex min-h-11 items-center rounded-control font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {t('app.name')}
      </Link>
      {/* A plain link, not a router Link: sign-in is the BFF's route, a full page load. */}
      <Button asChild variant="ghost" className="ml-auto h-11 md:h-8">
        <a href="/auth/login">{t('home.signIn')}</a>
      </Button>
    </header>
  )
}
