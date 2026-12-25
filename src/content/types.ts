// A long text kept as a YAML file per language rather than as messages in en.yml
export interface InfoDocument {
  title: string
  // The day it last changed, YYYY-MM-DD, where the reader needs it
  updated?: string
  intro: string
  // In a body, a string is a paragraph and a list of strings is a bulleted list
  sections: { heading: string; body: (string | string[])[] }[]
}
