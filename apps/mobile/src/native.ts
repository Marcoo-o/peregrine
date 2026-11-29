import { DeviceEventEmitter, NativeModules } from 'react-native'
import { RnNotifications, RnSyncSchedule } from './background/RnNotifications'
import { RnPush } from './background/RnPush'
import { RnContacts } from './RnContacts'
import { RnDeviceLock } from './RnDeviceLock'
import { RnPrinter } from './RnPrinter'
import { RnFiles } from './RnFiles'
import { RnPgp } from './RnPgp'
import { RnTransport } from './RnTransport'
import { RnBackupCipher } from './RnBackupCipher'
import { RnBackupFolder } from './RnBackupFolder'

/**
 * Where the application meets the two native modules in `android/app/.../com/waxymobile`.
 * Everything that needs the device is reached from here, and nothing else imports `react-native`
 * for it, so the rest can be tested without one.
 */
export function createTransport(): RnTransport {
  return new RnTransport(NativeModules.WaxyTransport, DeviceEventEmitter)
}

/** The files of the device: picking, reading what was picked, saving, handing a file to another application. */
export function createFiles(): RnFiles {
  return new RnFiles(NativeModules.WaxyFiles)
}

/** The folder of the scheduled backups, the password kept for them and the platform's scheduler. */
export function createBackupFolder(): RnBackupFolder {
  return new RnBackupFolder(NativeModules.WaxyBackup)
}

/** The sealing of a backup with a password. */
export function createBackupCipher(): RnBackupCipher {
  return new RnBackupCipher(NativeModules.WaxyBackup)
}

/** The print service of the device, which also makes a PDF. */
export function createPrinter(): RnPrinter {
  return new RnPrinter(NativeModules.WaxyPrint)
}

/** The screen lock of the device, which locks the application. */
export function createDeviceLock(): RnDeviceLock {
  return new RnDeviceLock(NativeModules.WaxyLock)
}

/** The address book of the device, to suggest people from. */
export function createContacts(): RnContacts {
  return new RnContacts(NativeModules.WaxyContacts)
}

/** The notifications of the device: the permission to show them, showing one, and where a tap on one led. */
export function createNotifications(): RnNotifications {
  return new RnNotifications(NativeModules.WaxyNotifications)
}

/** The platform's schedule for looking for new mail while the application is closed. */
export function createSyncSchedule(): RnSyncSchedule {
  return new RnSyncSchedule(NativeModules.WaxySync)
}

/** The push service of the system, where there is one. */
export function createPush(): RnPush {
  return new RnPush(NativeModules.WaxyPush)
}

/** The hashing of the platform that opens a sealed OpenPGP key. */
export function createPgp(): RnPgp {
  return new RnPgp(NativeModules.WaxyPgp)
}

/** The passphrase of the database, 64 hexadecimal characters, made on the first call. */
export function getDatabasePassphrase(): Promise<string> {
  return NativeModules.WaxyKeystore.getDatabasePassphrase()
}
