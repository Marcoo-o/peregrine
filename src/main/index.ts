import { app, dialog, ipcMain, session, shell, BrowserWindow } from 'electron'
import { pathToFileURL } from 'url'
import { IpcChannels } from '@shared/ipcContracts'
import { clearAttachmentCache, clearAttachmentCacheSync, pruneAttachmentCache } from './attachments/cache'
import { clearAttachmentLocalPaths } from './db/repositories/attachmentsRepo'
import { initialWindowBounds, trackWindowState } from './windowState'
import { applyWindowTheme, titleBarOverlay, windowBackground } from './windowTheme'
import { join } from 'path'
import type { BetterSqliteDb } from './db/sqlDb'
import { applyAppIdentity, registerDevShortcut } from './appIdentity'
import { keepExistingDataDirectory } from './dataDirectory'
import { setStrictTls } from './tlsPolicy'
import { getAppSettings } from './db/repositories/appSettingsRepo'
import { attachEditingMenu, configureSpellChecker, menuTexts } from './spellcheck'
import { ensureProfileExists, unlockProfile } from './profiles/unlockWindow'
import { ProfilesFileError } from './profiles/profilesFile'
import { registerProfileSettingsIpc } from './ipc/profileSettings'
import { AccountManager } from './accounts/AccountManager'
import { registerAccountsIpc } from './ipc/accounts'
import { registerFoldersIpc } from './ipc/folders'
import { registerMessagesIpc } from './ipc/messages'
import { registerComposeIpc } from './ipc/compose'
import { registerAttachmentsIpc } from './ipc/attachments'
import { registerMailContentIpc } from './ipc/mailContent'
import { registerPrintIpc } from './ipc/print'
import { registerSearchIpc } from './ipc/search'
import { registerFilterRulesIpc } from './ipc/filterRules'
import { registerContactsIpc } from './ipc/contacts'
import { registerTasksIpc } from './ipc/tasks'
import { registerTagsIpc } from './ipc/tags'
import { registerMessageSourceIpc } from './ipc/messageSource'
import { registerDiagnosticsIpc } from './ipc/diagnostics'
import { registerPgpIpc } from './ipc/pgp'
import { registerSettingsIpc } from './ipc/settings'
import { registerIdentitiesIpc } from './ipc/identities'
import { registerMailContentProtocolHandler, registerMailContentSchemePrivileges } from './protocols/mailContentProtocol'

// The certificates of mail servers are checked in the installed application whatever the environment says (see tlsPolicy.ts).
setStrictTls(app.isPackaged)

// Before anything asks where the data is: what was made under the old name stays where it is.
keepExistingDataDirectory()
registerMailContentSchemePrivileges()
applyAppIdentity()

let mainWindow: BrowserWindow | undefined

function createWindow(): BrowserWindow {
  const bounds = initialWindowBounds()
  const win = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: bounds.minWidth,
    minHeight: bounds.minHeight,
    show: false,
    autoHideMenuBar: true,
    // In the packaged application Windows takes the icon from the .exe that electron-builder
    // stamps. During development there is no such .exe, and without this line the window wears
    // the default Electron mark, and so does every screenshot.
    icon: join(__dirname, '../../resources/icon.png'),
    backgroundColor: windowBackground(),
    // Our own title bar. Otherwise Windows paints the whole bar itself and takes the system
    // accent colour for it, which has nothing to do with the application theme. This way it
    // paints only the three buttons, in colours that belong here.
    titleBarStyle: 'hidden',
    titleBarOverlay: titleBarOverlay(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  if (bounds.maximized) win.maximize()
  trackWindowState(win)

  // Links are not opened here. A link inside a message can be built to read as one address
  // and resolve as another, so it goes back to the renderer first. That is where it can be
  // examined and, if it looks like a forgery, put in front of the user before anything opens.
  win.webContents.setWindowOpenHandler(({ url }) => {
    win.webContents.send(IpcChannels.linkActivated, { url })
    return { action: 'deny' }
  })

  // The window shows the application and nothing else. Its own policy already limits it to
  // itself, but that policy is a tag in a document, and this is the process that owns the
  // window. If anything ever manages to navigate the shell away from the app, the renderer
  // stops being the sandboxed page it was built as and becomes a remote page holding a preload
  // bridge. Frames are not covered here: a message frame is held to waxy-mail:// by the
  // application's own frame-src, and that is where it belongs.
  win.webContents.on('will-navigate', (event, url) => {
    const expected = process.env['ELECTRON_RENDERER_URL']
    // In the installed application the window may go to its own page and to nothing else: not to any file of the disk (which would keep the bridge of the preload script).
    const permitted = expected ? url.startsWith(expected) : url.startsWith(pathToFileURL(join(__dirname, '../renderer/index.html')).href)
    if (permitted) return
    event.preventDefault()
    console.error('refused to navigate the window to:', url)
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    // The four loose arguments this used to take are deprecated since Electron 35. They are
    // still passed, so the old form kept working, but the event now carries the same fields
    // itself and that is the one that will survive.
    win.webContents.on('console-message', (details) => {
      console.log(`[renderer] ${details.message} (${details.sourceId}:${details.lineNumber})`)
    })
  }

  win.on('ready-to-show', () => {
    win.show()
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

app.whenReady().then(async () => {
  // The application asks for nothing from the system that a page may ask for (camera, microphone, position, notifications of the web, ...) and is granted nothing:
  // Electron grants every request that nobody answers. What it does need (the clipboard to copy to, notifications) does not go through here.
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)

  registerMailContentProtocolHandler()
  registerDevShortcut()

  // The gate: no database, no mail IPC and no connections until a profile is unlocked. The
  // server credentials live inside the encrypted database, so before this there is literally
  // nothing to connect with.
  try {
    ensureProfileExists()
  } catch (err) {
    // The list of profiles is there and cannot be read. Nothing is written over it and nothing is created beside it: what is in it (the salts) cannot be made again.
    if (err instanceof ProfilesFileError) {
      const german = app.getLocale().toLowerCase().startsWith('de')
      dialog.showErrorBox(
        german ? 'Die Profilliste kann nicht gelesen werden' : 'The list of profiles cannot be read',
        german
          ? `Waxy hat nichts verändert. Die Datei
${err.path}
ist beschädigt, und ihre Sicherungskopie (.bak) auch. Bitte lege beide Dateien nicht weg und stelle sie aus einer Datensicherung wieder her.

${err.reason}`
          : `Waxy changed nothing. The file
${err.path}
is damaged, and so is its copy (.bak). Please keep both files and restore them from a backup.

${err.reason}`
      )
      app.quit()
      return
    }
    throw err
  }
  let db: BetterSqliteDb
  let profileId: string
  let profileEncrypted = false
  const currentKey = { value: null as string | null }
  try {
    const opened = await unlockProfile()
    db = opened.db
    profileId = opened.profile.id
    profileEncrypted = opened.profile.encrypted
    currentKey.value = opened.key
  } catch {
    // Chooser closed without unlocking. There is no application to show.
    app.quit()
    return
  }

  // The attachments of a message are kept in files beside the database, in the clear. For a profile with a password that would undo what the password is for, so for
  // one the cache is emptied when the application ends (and here, for the case where it did not end properly). A message that is opened again has its attachments
  // written anew from the server.
  if (profileEncrypted) {
    await clearAttachmentCache()
    await clearAttachmentLocalPaths(db)
    app.on('will-quit', () => {
      try {
        clearAttachmentCacheSync()
      } catch (err) {
        console.error('emptying the attachment cache failed:', err instanceof Error ? err.message : err)
      }
    })
  }

  // Dictionaries are per session, so this is set once for every window that follows.
  configureSpellChecker()

  // Before the first window, because `windowBackground()` reads from this which shade to
  // paint before there is any content. Setting it afterwards would come too late.
  const startSettings = await getAppSettings(db)
  applyWindowTheme(startSettings.theme, startSettings.style)

  mainWindow = createWindow()
  // Read at click time rather than captured: the language can change while the app runs.
  const editingTexts = async (): Promise<ReturnType<typeof menuTexts>> => menuTexts((await getAppSettings(db)).language, app.getLocale())
  attachEditingMenu(mainWindow, editingTexts)

  const accountManager = new AccountManager(db, () => mainWindow?.webContents)

  registerAccountsIpc(ipcMain, db, accountManager)
  registerFoldersIpc(ipcMain, db, accountManager)
  registerMessagesIpc(ipcMain, db, accountManager)
  registerComposeIpc(ipcMain, db, accountManager)
  registerAttachmentsIpc(ipcMain, db, () => mainWindow)
  registerMailContentIpc(ipcMain)
  registerPrintIpc(ipcMain, () => mainWindow)
  registerSearchIpc(ipcMain, db)
  registerFilterRulesIpc(ipcMain, db, accountManager)
  registerContactsIpc(ipcMain, db, () => mainWindow)
  registerTasksIpc(ipcMain, db)
  registerTagsIpc(ipcMain, db, accountManager)
  registerMessageSourceIpc(ipcMain, db, accountManager, () => mainWindow)
  registerPgpIpc(ipcMain, db, () => mainWindow)
  registerSettingsIpc(ipcMain, db)
  registerIdentitiesIpc(ipcMain, db)
  registerProfileSettingsIpc(ipcMain, db, profileId, currentKey)
  registerDiagnosticsIpc(ipcMain, () => mainWindow)

  // Reached only once the renderer has vetted the link (and asked, where that was warranted).
  // Three schemes get through: http, https and mailto, the last because writing to an address
  // in a message is the ordinary thing to want. Everything else is refused, so a message can
  // never hand the shell a file:// path or one of the protocols any installed program is free
  // to register for itself.
  ipcMain.handle(IpcChannels.linksOpenExternal, async (_event, { url }: { url: string }) => {
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      return
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'mailto:') {
      return
    }
    await shell.openExternal(url)
  })

  // Housekeeping runs alongside the account startup rather than delaying the first window.
  void pruneAttachmentCache().catch((err) => {
    console.error('attachment cache prune failed:', err instanceof Error ? err.message : err)
  })

  await accountManager.startAllAccounts()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow()
      // The same as at the start: without it the new window has no menu to correct a word or to paste.
      attachEditingMenu(mainWindow, editingTexts)
    }
  })

  app.on('before-quit', () => {
    void accountManager.stopAll()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
