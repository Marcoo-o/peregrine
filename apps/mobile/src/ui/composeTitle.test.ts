import { describe, expect, it } from 'vitest'
import { composeTitle } from './composeTitle'

describe('what the head of the writing screen is called', () => {
  it('says answer for a subject that begins with Re: or AW:, in either case', () => {
    expect(composeTitle('Re: Budget')).toBe('Antworten')
    expect(composeTitle('AW: Budget')).toBe('Antworten')
    expect(composeTitle('  re:budget')).toBe('Antworten')
  })

  it('says forward for Fwd: and WG:', () => {
    expect(composeTitle('Fwd: Budget')).toBe('Weiterleiten')
    expect(composeTitle('WG: Budget')).toBe('Weiterleiten')
    expect(composeTitle('Fw: Budget')).toBe('Weiterleiten')
  })

  it('says new for anything else, also for a subject that only has these letters inside', () => {
    expect(composeTitle('')).toBe('Neue Nachricht')
    expect(composeTitle('Budget')).toBe('Neue Nachricht')
    expect(composeTitle('Are you there? Re: nothing')).toBe('Neue Nachricht')
  })
})
