import { describe, expect, it } from 'vitest'
import type { Screen } from '../app/screens'
import { screenKey } from './screenKey'

const screen = (value: unknown) => value as Screen

describe('what a screen is, for the transition between screens', () => {
  it('is the name for a list, whichever folder it shows, so that a tab is not a new screen', () => {
    expect(screenKey(screen({ name: 'messages', folder: { id: 'a' } }))).toBe('messages')
    expect(screenKey(screen({ name: 'messages', folder: { id: 'b' } }))).toBe('messages')
    expect(screenKey(screen({ name: 'unified', role: 'inbox' }))).toBe('unified')
  })

  it('is the folder and the number for a message, so that the next one is a new screen and the same one brought up to date is not', () => {
    const open = (uid: number) => screenKey(screen({ name: 'message', folder: { id: 'a' }, summary: { uid } }))
    expect(open(1)).toBe(open(1))
    expect(open(1)).not.toBe(open(2))
  })
})
