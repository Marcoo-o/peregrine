package com.waxymobile

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/** The native modules the application has of its own: the network, the database key, the files, notifications, the schedule of the look for mail, the hashing that opens a sealed key, the address book, the screen lock, and printing. */
class WaxyPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(
      WaxyTransportModule(context),
      WaxyKeystoreModule(context),
      WaxyFilesModule(context),
      WaxyNotificationsModule(context),
      WaxySyncModule(context),
      WaxyPushModule(context),
      WaxyPgpModule(context),
      WaxyContactsModule(context),
      WaxyLockModule(context),
      WaxyPrintModule(context),
      WaxyBackupModule(context)
    )

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
