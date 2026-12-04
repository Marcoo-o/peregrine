import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { existingDataDirectory, LEGACY_DATA_FOLDER, ownDataDirectory } from './dataDirectory'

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

describe('the folder that the environment names', () => {
  it('is used in development, for trying the application with a profile of its own', () => {
    expect(ownDataDirectory({ WAXY_USER_DATA: 'C:\temp\profile' }, false)).toBe('C:\temp\profile')
  })

  it('is not used in the installed application, where a variable of the environment does not say where the mail is kept', () => {
    expect(ownDataDirectory({ WAXY_USER_DATA: 'C:\temp\profile' }, true)).toBeNull()
  })

  it('is nothing where it is not set', () => {
    expect(ownDataDirectory({}, false)).toBeNull()
    expect(ownDataDirectory({ WAXY_USER_DATA: '' }, false)).toBeNull()
  })
})
