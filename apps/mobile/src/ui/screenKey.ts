import type { Screen } from '../app/screens'

/**
 * What a screen is, for the one place that has to tell a new screen from the same one brought up to date: the transition between screens runs when this changes
 * and not when the screen is refreshed. The lists are one screen whichever folder they show, so that a tab does not make the head of a list flicker; one message is
 * not the same as the next one.
 */
export function screenKey(screen: Screen): string {
  if (screen.name === 'message') return `message:${screen.folder.id}:${screen.summary.uid}`
  return screen.name
}
