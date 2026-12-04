import { app } from 'electron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * The folder the application's data was kept in while it was still called Peregrine.
 *
 * Electron names the folder of the data (the profiles, their databases, the attachments, the window's place) after the application. Renaming the application would
 * make the new one look in a folder that has nothing in it, and the accounts of everybody who had one would seem to be gone. So the folder that is there stays the
 * folder, whatever the application is called; only a start with nothing before it makes the one of the new name.
 */
export const LEGACY_DATA_FOLDER = 'peregrine'

/** The folder of the data from before the new name, if there is one, and nothing if the application is to make its own. Apart from Electron so that it can be tested. */
/** The folder `WAXY_USER_DATA` names, where it may be used: not in the installed application. */
export function ownDataDirectory(env: NodeJS.ProcessEnv, packaged: boolean): string | null {
  const own = env['WAXY_USER_DATA']
  return !packaged && own ? own : null
}

export function existingDataDirectory(appData: string, exists: (path: string) => boolean = existsSync): string | null {
  const legacy = join(appData, LEGACY_DATA_FOLDER)
  return exists(legacy) ? legacy : null
}

/**
 * Has to run before anything asks where the data is, which is before the application is ready.
 *
 * `WAXY_USER_DATA` names a folder to use instead of both: for trying the application with a profile of its own (a screenshot, a demo, a test), without touching the one
 * that holds somebody's mail. Only in development: in the installed application a variable of the environment does not say where somebody's mail is kept.
 */
export function keepExistingDataDirectory(): void {
  const own = ownDataDirectory(process.env, app.isPackaged)
  if (own) {
    app.setPath('userData', own)
    return
  }
  const legacy = existingDataDirectory(app.getPath('appData'))
  if (legacy) app.setPath('userData', legacy)
}
