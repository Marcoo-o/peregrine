import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { existingDataDirectory, LEGACY_DATA_FOLDER } from './dataDirectory'

describe('where the data of the application is kept', () => {
  const appData = join('C:', 'Users', 'someone', 'AppData', 'Roaming')

  it('is the folder of the old name where there is one, so that nobody loses their accounts by the new name', () => {
    const legacy = join(appData, LEGACY_DATA_FOLDER)
    expect(existingDataDirectory(appData, (path) => path === legacy)).toBe(legacy)
  })

  it('is left to the application where there is no folder of the old name: a new start makes its own', () => {
    expect(existingDataDirectory(appData, () => false)).toBeNull()
  })

  it('looks only for the folder of the old name, and not for one of the new', () => {
    const asked: string[] = []
    existingDataDirectory(appData, (path) => (asked.push(path), false))
    expect(asked).toEqual([join(appData, 'peregrine')])
  })
})
