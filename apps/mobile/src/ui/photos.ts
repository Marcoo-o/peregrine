import { useSyncExternalStore } from 'react'

/** What fetches the pictures of the people among some addresses: those who have one, by address in lower case. */
export type PhotoLoader = (addresses: string[]) => Promise<Record<string, string>>

/** How many addresses are asked about in one go, and how long what is asked for during a draw is gathered first. */
const BATCH = 100
const GATHER_MS = 30

/**
 * The pictures of the people messages are from, which are in the address book of the phone and nowhere else: nothing is looked up on the web, so nobody
 * learns who writes to whom, or that a message was opened. A list asks for each sender as its rows are drawn; the asking is gathered and goes out
 * in batches, and what comes back (or that there is nothing) is kept, so that a sender is asked about once.
 */
export class PhotoStore {
  private readonly known = new Map<string, string | null>()
  private readonly wanted = new Set<string>()
  private readonly listeners = new Set<() => void>()
  private loader: PhotoLoader | null = null
  private scheduled = false
  private version = 0

  /** What loads the pictures, or nothing where they are not to be shown. A new loader makes the rows ask again. */
  attach(loader: PhotoLoader | null): void {
    this.loader = loader
    this.reset()
  }

  /** Forgets what is known, for when the address book is allowed or not any more, and tells the rows. */
  reset(): void {
    this.known.clear()
    this.wanted.clear()
    this.changed()
  }

  /** The picture of an address, if it is known to have one. An address that is not known yet is asked about. */
  uriOf(address: string): string | undefined {
    const key = address.trim().toLowerCase()
    if (key === '' || !this.loader) return undefined
    const known = this.known.get(key)
    if (known !== undefined) return known ?? undefined
    this.wanted.add(key)
    this.schedule()
    return undefined
  }

  private schedule(): void {
    if (this.scheduled) return
    this.scheduled = true
    setTimeout(() => void this.flush(), GATHER_MS)
  }

  /** Asks about what is wanted, in batches, and tells the rows once it is known. Public so that a test does not have to wait for the timer. */
  async flush(): Promise<void> {
    this.scheduled = false
    const loader = this.loader
    const addresses = [...this.wanted]
    this.wanted.clear()
    if (!loader || addresses.length === 0) return
    for (let start = 0; start < addresses.length; start += BATCH) {
      const batch = addresses.slice(start, start + BATCH)
      let found: Record<string, string> = {}
      try {
        found = await loader(batch)
      } catch {
        // Not being able to read the address book is no reason to have no list: the initials are shown.
      }
      // A loader that was replaced while this ran is the business of the new one.
      if (this.loader !== loader) return
      for (const address of batch) this.known.set(address, found[address] ?? null)
    }
    this.changed()
  }

  private changed(): void {
    this.version++
    this.listeners.forEach((listener) => listener())
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  readonly snapshot = (): number => this.version
}

/** The one store of the application. */
export const photos = new PhotoStore()

/** The picture of the person an address belongs to, or nothing; the row draws again when it arrives. */
export function usePhoto(address: string): string | undefined {
  useSyncExternalStore(photos.subscribe, photos.snapshot)
  return photos.uriOf(address)
}
