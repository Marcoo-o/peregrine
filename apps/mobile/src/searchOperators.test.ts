import { describe, expect, it } from 'vitest'
import { hasOperator, tagOperator, toggleOperator } from './searchOperators'

describe('the operators of a search that a button sets', () => {
  it('adds the operator at the end of what is typed, and takes it out again', () => {
    expect(toggleOperator('', 'ist:ungelesen')).toBe('ist:ungelesen')
    expect(toggleOperator('rechnung', 'ist:ungelesen')).toBe('rechnung ist:ungelesen')
    expect(toggleOperator('rechnung ist:ungelesen', 'ist:ungelesen')).toBe('rechnung')
    expect(toggleOperator('ist:ungelesen hat:anhang', 'ist:ungelesen')).toBe('hat:anhang')
  })

  it('knows the operator in any case and does not take a word that only begins with it', () => {
    expect(hasOperator('Ist:Ungelesen', 'ist:ungelesen')).toBe(true)
    expect(hasOperator('ist:ungelesenes', 'ist:ungelesen')).toBe(false)
    expect(hasOperator('von:anna', 'ist:ungelesen')).toBe(false)
  })

  it('keeps a tag with a space in it as one word', () => {
    expect(tagOperator('Rechnung')).toBe('tag:Rechnung')
    expect(tagOperator('Rote Rechnung')).toBe('tag:"Rote Rechnung"')
    expect(toggleOperator('x tag:"Rote Rechnung" y', 'tag:"Rote Rechnung"')).toBe('x y')
  })
})
