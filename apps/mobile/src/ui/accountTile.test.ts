import { describe, expect, it } from 'vitest'
import { accountInitial, onAccountColor } from './accountTile'

describe('the tile of an account', () => {
  it('has the letter that can be read on its colour', () => {
    expect(onAccountColor('#2f5d9f')).toBe('#ffffff')
    expect(onAccountColor('#f4d03f')).toBe('#000000')
    expect(onAccountColor('#000000')).toBe('#ffffff')
    expect(onAccountColor('#ffffff')).toBe('#000000')
    expect(onAccountColor('blue')).toBe('#ffffff')
  })

  it('has the first letter or digit of the name, in capitals', () => {
    expect(accountInitial('work@demo.test')).toBe('W')
    expect(accountInitial('  ärger')).toBe('Ä')
    expect(accountInitial('+49 1')).toBe('4')
    expect(accountInitial('...')).toBe('?')
    expect(accountInitial('')).toBe('?')
  })
})
