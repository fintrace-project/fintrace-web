import { t } from './i18n'

export const NAME_MAX = 60

export type NameProblem = 'required' | 'tooLong' | 'characters'

// Core's NAME_PATTERN (§4.13.2), so a name is refused here rather than halfway through sending
const NAME_PATTERN = /^[^\p{C}\p{Z}\p{M}](?:[^\p{C}\p{Z}]| )*$/u

export function nameProblem(name: string): NameProblem | null {
  if (name.trim() === '') {
    return 'required'
  }
  // Code points, as Core and PostgreSQL count them: an emoji is one, not two
  if ([...name].length > NAME_MAX) {
    return 'tooLong'
  }
  return NAME_PATTERN.test(name) ? null : 'characters'
}

export function nameMessage(name: string): string | null {
  const problem = nameProblem(name)
  return problem && t(`workspaceNew.nameProblem.${problem}`)
}
