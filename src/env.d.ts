// Set at build time by vite.config.ts
interface ImportMetaEnv {
  readonly APP_VERSION: string
  readonly APP_BUILD: string
  readonly COPYRIGHT_YEARS: string
}

declare module '@/content/*.yml' {
  const document: import('@/content/types').InfoDocument
  export default document
}
