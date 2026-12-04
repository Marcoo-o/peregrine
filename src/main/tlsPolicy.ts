import net from 'node:net'

/**
 * What every encrypted connection of the main process is made with: IMAP, SMTP and the built-in client alike.
 *
 * Encryption is not opportunistic. A connection that is asked to be encrypted either is, with a certificate that is valid for the host that was asked for, or it does not
 * come up: nothing falls back to a clear line, a weaker version or a certificate that is not checked. That is partly decided where each protocol upgrades (STARTTLS is
 * required, never "if offered": see `toStartTlsFlag` and the clients of `@waxy/imap` and `@waxy/smtp`), and partly here, in the settings the socket is made with.
 *
 * - **A version of 1.2 or more.** Node's own default is the same today. It is written out so that it stays so whatever a later Node or Electron makes of its defaults.
 * - **The certificate is checked, and that cannot be switched off from outside.** Node reads `NODE_TLS_REJECT_UNAUTHORIZED=0` from the environment and then accepts anything,
 *   so a variable set by a script, a shortcut or a program that starts this one would turn the whole check off without a word. In the application as it is installed
 *   `rejectUnauthorized` is therefore set to true outright, which the variable cannot override (and `setStrictTls` removes the variable besides, so that nothing else in the
 *   process is led by it). Development and the tests keep the variable, where a server with a certificate of its own cannot be reached otherwise.
 */

let strict = false

/** Switched on at the start of the installed application. Left off in development and in tests. */
export function setStrictTls(on: boolean, env: NodeJS.ProcessEnv = process.env): void {
  strict = on
  if (on && env['NODE_TLS_REJECT_UNAUTHORIZED'] !== undefined) {
    console.error('NODE_TLS_REJECT_UNAUTHORIZED is ignored: the certificates of mail servers are always checked')
    delete env['NODE_TLS_REJECT_UNAUTHORIZED']
  }
}

export interface TlsSettings {
  /** The name the certificate has to be valid for. Left out for an address, which Node refuses as a server name. */
  servername?: string
  minVersion: 'TLSv1.2'
  rejectUnauthorized?: true
}

/** The TLS settings for a connection to `host`. */
export function tlsSettings(host: string): TlsSettings {
  return {
    ...(net.isIP(host) ? {} : { servername: host }),
    minVersion: 'TLSv1.2',
    ...(strict ? { rejectUnauthorized: true as const } : {})
  }
}

/** The same without the server name, for libraries that take the host separately (they check the certificate against it). */
export function tlsPolicyOnly(): Omit<TlsSettings, 'servername'> {
  return { minVersion: 'TLSv1.2', ...(strict ? { rejectUnauthorized: true as const } : {}) }
}
