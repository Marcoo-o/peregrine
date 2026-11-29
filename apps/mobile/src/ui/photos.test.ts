import { describe, expect, it } from 'vitest'
import { PhotoStore } from './photos'

function loaderOf(pictures: Record<string, string>) {
  const asked: string[][] = []
  return {
    asked,
    load: async (addresses: string[]) => (asked.push(addresses), Object.fromEntries(addresses.filter((a) => pictures[a]).map((a) => [a, pictures[a]])))
  }
}

describe('the pictures of the people messages are from', () => {
  it('knows nothing until it has been asked, asks for all that were wanted in one go, and then knows', async () => {
    const store = new PhotoStore()
    const { asked, load } = loaderOf({ 'kim@example.net': 'content://kim' })
    store.attach(load)
    expect(store.uriOf('Kim@Example.net')).toBeUndefined()
    expect(store.uriOf('lee@example.net')).toBeUndefined()
    await store.flush()
    expect(asked).toEqual([['kim@example.net', 'lee@example.net']])
    expect(store.uriOf('kim@example.net')).toBe('content://kim')
    expect(store.uriOf('lee@example.net')).toBeUndefined()
  })

  it('asks about an address once, also when there was no picture', async () => {
    const store = new PhotoStore()
    const { asked, load } = loaderOf({})
    store.attach(load)
    store.uriOf('lee@example.net')
    await store.flush()
    store.uriOf('lee@example.net')
    await store.flush()
    expect(asked).toHaveLength(1)
  })

  it('goes in batches of a hundred', async () => {
    const store = new PhotoStore()
    const { asked, load } = loaderOf({})
    store.attach(load)
    for (let n = 0; n < 250; n++) store.uriOf(`p${n}@example.net`)
    await store.flush()
    expect(asked.map((batch) => batch.length)).toEqual([100, 100, 50])
  })

  it('tells those who watch when pictures arrive, and when it is reset', async () => {
    const store = new PhotoStore()
    const { load } = loaderOf({ 'kim@example.net': 'content://kim' })
    store.attach(load)
    let told = 0
    const stop = store.subscribe(() => told++)
    const before = store.snapshot()
    store.uriOf('kim@example.net')
    await store.flush()
    expect(store.snapshot()).toBeGreaterThan(before)
    expect(told).toBe(1)
    store.reset()
    expect(told).toBe(2)
    expect(store.uriOf('kim@example.net')).toBeUndefined()
    stop()
  })

  it('shows no pictures where there is no loader, and does not stop at a loader that fails', async () => {
    const store = new PhotoStore()
    expect(store.uriOf('kim@example.net')).toBeUndefined()
    store.attach(async () => {
      throw new Error('no address book')
    })
    store.uriOf('kim@example.net')
    await expect(store.flush()).resolves.toBeUndefined()
    expect(store.uriOf('kim@example.net')).toBeUndefined()
  })

  it('leaves what a replaced loader was asked to the new one', async () => {
    const store = new PhotoStore()
    let release: (found: Record<string, string>) => void = () => undefined
    store.attach(() => new Promise((resolve) => (release = resolve)))
    store.uriOf('kim@example.net')
    const flushing = store.flush()
    const { load } = loaderOf({ 'kim@example.net': 'content://new' })
    store.attach(load)
    release({ 'kim@example.net': 'content://old' })
    await flushing
    expect(store.uriOf('kim@example.net')).toBeUndefined()
    await store.flush()
    expect(store.uriOf('kim@example.net')).toBe('content://new')
  })
})
