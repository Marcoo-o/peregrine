import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

/**
 * The list of profiles on disk (`profiles.json`), read and written so that it cannot be lost by accident.
 *
 * It holds, for every profile, the salt and the verifier its password is checked with. Without the salt the key of an encrypted database cannot be derived: a profile
 * whose record is gone is a database nobody can open any more. So a file that cannot be read is **never** taken for "there are no profiles" (which would make the
 * next start create a new, empty one and write it over the old list): it is an error, which is reported, and the last good copy (`.bak`) is tried first.
 */

export interface ProfileRecord {
  id: string
  name: string
  /** Random per profile, so identical passwords in two profiles yield different keys. */
  salt: string
  /** No password set: the database is created unencrypted and opens without asking. */
  encrypted: boolean
  /**
   * Encrypted proof that a given password is the right one, so a wrong entry is reported as
   * such instead of surfacing as "file is not a database" from somewhere deep in a query.
   */
  verifier?: string
  createdAt: string
}

interface ProfilesFile {
  version: 1
  profiles: ProfileRecord[]
}

/** The list exists but neither it nor its copy can be read. */
export class ProfilesFileError extends Error {
  constructor(
    readonly path: string,
    readonly reason: string
  ) {
    super(`The list of profiles at ${path} cannot be read: ${reason}`)
    this.name = 'ProfilesFileError'
  }
}

const backupPath = (path: string): string => `${path}.bak`

function isRecord(value: unknown): value is ProfileRecord {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    record.id !== '' &&
    typeof record.name === 'string' &&
    typeof record.salt === 'string' &&
    typeof record.encrypted === 'boolean' &&
    (record.verifier === undefined || typeof record.verifier === 'string') &&
    typeof record.createdAt === 'string'
  )
}

/** The profiles in a file, or why it is not one. */
function parse(text: string): ProfileRecord[] {
  const parsed = JSON.parse(text) as Partial<ProfilesFile> | null
  if (!parsed || !Array.isArray(parsed.profiles) || !parsed.profiles.every(isRecord)) {
    throw new Error('it is not a list of profiles')
  }
  return parsed.profiles
}

function readFile(path: string): { profiles: ProfileRecord[] } | { missing: true } | { error: string } {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { missing: true }
    return { error: err instanceof Error ? err.message : String(err) }
  }
  try {
    return { profiles: parse(text) }
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) }
  }
}

/**
 * The profiles. An empty list only where there never was one (neither the file nor its copy exist); a file that is damaged is replaced by its copy where that is good,
 * and is an error where it is not.
 */
export function readProfilesFile(path: string): ProfileRecord[] {
  const main = readFile(path)
  if ('profiles' in main) return main.profiles

  const copy = readFile(backupPath(path))
  if ('profiles' in copy) {
    // The copy is what the list was before its last change: better than nothing, and the one thing that keeps the salts. Put back, so that the next write
    // starts from a good file.
    copyFileSync(backupPath(path), path)
    return copy.profiles
  }

  if ('missing' in main && 'missing' in copy) return []
  throw new ProfilesFileError(path, 'error' in main ? main.error : 'the file is missing and its copy is damaged')
}

/**
 * Writes the list so that a crash in the middle leaves the old one: to a file of its own first, then moved over the real one (one step on the same disk). The list
 * as it was is kept as a copy beside it.
 */
export function writeProfilesFile(path: string, profiles: ProfileRecord[]): void {
  const file: ProfilesFile = { version: 1, profiles }
  const temporary = `${path}.tmp`
  if (existsSync(path) && 'profiles' in readFile(path)) copyFileSync(path, backupPath(path))
  writeFileSync(temporary, JSON.stringify(file, null, 2))
  renameSync(temporary, path)
}
