import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({ safeStorage: { isEncryptionAvailable: () => true, encryptString: () => Buffer.alloc(0), decryptString: () => '' } }))

import { isStrongStorage } from './secureStore'

describe('whether the secrets of the accounts are kept in a store that is worth the name', () => {
  it('is yes on Windows and macOS, where there is one store', () => {
    expect(isStrongStorage('win32', true, undefined)).toBe(true)
    expect(isStrongStorage('darwin', true, undefined)).toBe(true)
  })

  it('is no where the system says it cannot', () => {
    expect(isStrongStorage('win32', false, undefined)).toBe(false)
    expect(isStrongStorage('linux', false, 'gnome_libsecret')).toBe(false)
  })

  it('is yes on Linux with a keyring, and no with the fixed string Electron falls back to', () => {
    for (const backend of ['gnome_libsecret', 'kwallet', 'kwallet5', 'kwallet6']) expect(isStrongStorage('linux', true, backend)).toBe(true)
    expect(isStrongStorage('linux', true, 'basic_text')).toBe(false)
    expect(isStrongStorage('linux', true, 'unknown')).toBe(false)
    expect(isStrongStorage('linux', true, undefined)).toBe(false)
  })
})
