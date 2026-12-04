import { appError } from '@waxy/core/errorText'
import { safeStorage } from 'electron'

/**
 * Whether what the system keeps secrets with is worth the name.
 *
 * On Linux Electron falls back to `basic_text` where there is no keyring (no GNOME Keyring, no KWallet): the key is then a fixed string, and `isEncryptionAvailable()` says
 * yes all the same. A password "encrypted" like that is a password in the clear with an extra step, so it is not stored. The other systems have one store, and no such fall back.
 */
export function isStrongStorage(platform: NodeJS.Platform, available: boolean, backend: string | undefined): boolean {
  if (!available) return false
  if (platform !== 'linux') return true
  return backend !== undefined && backend !== 'basic_text' && backend !== 'unknown'
}

export function encryptSecret(plain: string): Buffer {
  const backend = process.platform === 'linux' ? safeStorage.getSelectedStorageBackend?.() : undefined
  if (!isStrongStorage(process.platform, safeStorage.isEncryptionAvailable(), backend)) {
    throw appError('osEncryptionUnavailable')
  }
  return safeStorage.encryptString(plain)
}

export function decryptSecret(encrypted: Buffer): string {
  return safeStorage.decryptString(encrypted)
}
