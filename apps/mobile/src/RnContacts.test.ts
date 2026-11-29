import { describe, expect, it } from 'vitest'
import { RnContacts, type NativeContacts } from './RnContacts'

function fakeNative(over: Partial<NativeContacts> = {}) {
  const calls: string[] = []
  const native: NativeContacts = {
    permitted: async () => true,
    ensurePermission: async () => true,
    search: async (typed, limit) => {
      calls.push(`search ${typed} ${limit}`)
      return [{ name: 'Kim', address: 'kim@example.net' }]
    },
    photos: async (addresses) => {
      calls.push(`photos ${addresses.join(',')}`)
      return { 'kim@example.net': 'content://contacts/1/photo' }
    },
    ...over
  }
  return { contacts: new RnContacts(native), calls }
}

describe('the address book of the device', () => {
  it('asks the native module for the people that match, as many as were asked for', async () => {
    const { contacts, calls } = fakeNative()
    expect(await contacts.search('ki', 4)).toEqual([{ name: 'Kim', address: 'kim@example.net' }])
    expect(calls).toEqual(['search ki 4'])
  })

  it('asks for nothing when nothing was typed', async () => {
    const { contacts, calls } = fakeNative()
    expect(await contacts.search('  ', 4)).toEqual([])
    expect(calls).toEqual([])
  })

  it('asks for the pictures of the people it was given, and for none of nobody', async () => {
    const { contacts, calls } = fakeNative()
    expect(await contacts.photos(['kim@example.net', 'lee@example.net'])).toEqual({ 'kim@example.net': 'content://contacts/1/photo' })
    expect(await contacts.photos([])).toEqual({})
    expect(calls).toEqual(['photos kim@example.net,lee@example.net'])
  })

  it('passes on whether it may be read, and the answer to being asked', async () => {
    const { contacts } = fakeNative({ permitted: async () => false, ensurePermission: async () => false })
    expect(await contacts.permitted()).toBe(false)
    expect(await contacts.ensurePermission()).toBe(false)
  })
})
