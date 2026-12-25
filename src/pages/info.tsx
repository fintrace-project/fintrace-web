import { useTranslation } from 'react-i18next'
import { Link, ScrollRestoration } from 'react-router'
import { AppFooter } from '@/components/app-footer'
import { PublicHeader } from '@/components/public-header'
import help from '@/content/en/help.yml'
import privacy from '@/content/en/privacy.yml'
import terms from '@/content/en/terms.yml'
import type { InfoDocument } from '@/content/types'
import { formatShortDate } from '@/core/format'

// "what-fintrace-stores", a section's place in the address
const anchorOf = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')

// The pages the footer links to, open without signing in
function InfoPage({ content }: { content: InfoDocument }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh flex-col">
      <title>{t('app.pageTitle', { page: content.title })}</title>
      <ScrollRestoration />
      <PublicHeader />
      <main className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-8 px-4 pt-6 pb-12 lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] lg:gap-x-16">
        <div className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">{content.title}</h1>
          {content.updated && (
            <p className="text-sm text-muted-foreground">
              {t('info.updated', { date: formatShortDate(content.updated) })}
            </p>
          )}
          <p>{content.intro}</p>
        </div>
        <Contents headings={content.sections.map(({ heading }) => heading)} />
        <div className="flex max-w-2xl flex-col gap-8">
          {content.sections.map(({ heading, body }) => (
            <section
              key={heading}
              id={anchorOf(heading)}
              tabIndex={-1}
              // Negative: index.css keeps room for the shell's sticky header, which these pages lack; 24 px is left
              className="flex -scroll-mt-38 flex-col gap-3 outline-none md:-scroll-mt-22"
            >
              <h2 className="text-lg font-bold">{heading}</h2>
              {body.map((block, index) =>
                typeof block === 'string' ? (
                  <p key={index}>{block}</p>
                ) : (
                  <ul
                    key={index}
                    className="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground"
                  >
                    {block.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ),
              )}
            </section>
          ))}
        </div>
      </main>
      <div className="mx-auto w-full max-w-5xl px-4 pb-6">
        <AppFooter />
      </div>
    </div>
  )
}

// Under the introduction, or beside the text and following it where there is room
function Contents({ headings }: { headings: string[] }) {
  const { t } = useTranslation()
  return (
    <nav
      aria-labelledby="contents"
      className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
    >
      <h2 id="contents" className="text-sm font-bold">
        {t('info.contents')}
      </h2>
      <ul className="mt-1 flex flex-col">
        {headings.map((heading) => (
          <li key={heading}>
            <Link
              to={`#${anchorOf(heading)}`}
              // The router only scrolls: focus moves too, so the next Tab goes on from the section
              onClick={() => document.getElementById(anchorOf(heading))?.focus({ preventScroll: true })}
              className="flex min-h-11 items-center rounded-control text-sm text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 lg:min-h-8"
            >
              {heading}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export const PrivacyPage = () => <InfoPage content={privacy} />
export const TermsPage = () => <InfoPage content={terms} />
export const HelpPage = () => <InfoPage content={help} />
