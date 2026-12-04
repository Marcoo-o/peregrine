import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ProfilesFileError, readProfilesFile, writeProfilesFile, type ProfileRecord } from './profilesFile'

const record = (id: string): ProfileRecord => ({
  id,
  name: `Profile ${id}`,
  salt: 'ab'.repeat(16),
  encrypted: true,
  verifier: 'cd'.repeat(32),
  createdAt: '2026-12-04T00:00:00Z'
})

describe('the list of profiles on disk', () => {
  let dir: string
  let path: string
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'waxy-profiles-'))
    path = join(dir, 'profiles.json')
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('is empty only where there never was one', () => {
    expect(readProfilesFile(path)).toEqual([])
  })

  it('is read back as it was written', () => {
    writeProfilesFile(path, [record('one'), record('two')])
    expect(readProfilesFile(path).map((profile) => profile.id)).toEqual(['one', 'two'])
  })

  it('is an error, and not an empty list, where the file is damaged and there is no copy: what is in it (the salts) cannot be made again', () => {
    writeFileSync(path, '{"version":1,"profiles":[{"id":"one"')
    expect(() => readProfilesFile(path)).toThrow(ProfilesFileError)
    // Nothing was written over it.
    expect(readFileSync(path, 'utf8')).toBe('{"version":1,"profiles":[{"id":"one"')
  })

  it('is an error where the file has the wrong shape', () => {
    writeFileSync(path, JSON.stringify({ version: 1, profiles: [{ id: 'one' }] }))
    expect(() => readProfilesFile(path)).toThrow(ProfilesFileError)
  })

  it('comes back from the copy where the file is damaged, and the file is made good again', () => {
    writeProfilesFile(path, [record('one')])
    writeProfilesFile(path, [record('one'), record('two')]) // the copy is now the list with one profile
    writeFileSync(path, 'not json at all')
    const profiles = readProfilesFile(path)
    expect(profiles.map((profile) => profile.id)).toEqual(['one'])
    expect(JSON.parse(readFileSync(path, 'utf8')).profiles).toHaveLength(1)
  })

  it('comes back from the copy where the file is gone', () => {
    writeProfilesFile(path, [record('one')])
    writeProfilesFile(path, [record('one'), record('two')])
    rmSync(path)
    expect(readProfilesFile(path).map((profile) => profile.id)).toEqual(['one'])
  })

  it('keeps the old list where a write is cut short: the new one is written to a file of its own first', () => {
    writeProfilesFile(path, [record('one')])
    // A write that died after the temporary file was begun.
    writeFileSync(`${path}.tmp`, '{"version":1,"prof')
    expect(readProfilesFile(path).map((profile) => profile.id)).toEqual(['one'])
  })

  it('does not take a damaged file for the copy of a good one', () => {
    writeProfilesFile(path, [record('one')])
    writeProfilesFile(path, [record('one')]) // now there is a copy
    writeFileSync(path, 'broken')
    writeProfilesFile(path, [record('two')]) // must not put "broken" over the good copy
    expect(JSON.parse(readFileSync(`${path}.bak`, 'utf8')).profiles[0].id).toBe('one')
    expect(existsSync(`${path}.tmp`)).toBe(false)
  })
})
