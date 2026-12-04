import { afterEach, describe, expect, it, vi } from 'vitest'
import { setStrictTls, tlsPolicyOnly, tlsSettings } from './tlsPolicy'

afterEach(() => setStrictTls(false, {}))

describe('the settings every encrypted connection is made with', () => {
  it('ask for TLS 1.2 or more, and name the host the certificate has to be valid for', () => {
    expect(tlsSettings('mail.example.org')).toMatchObject({ servername: 'mail.example.org', minVersion: 'TLSv1.2' })
  })

  it('leave the server name out for an address, which Node refuses', () => {
    expect(tlsSettings('192.0.2.7')).not.toHaveProperty('servername')
    expect(tlsSettings('2001:db8::1')).not.toHaveProperty('servername')
  })

  it('do not turn the check of the certificate on or off in development: a server of its own needs the environment', () => {
    setStrictTls(false, {})
    expect(tlsSettings('mail.example.org')).not.toHaveProperty('rejectUnauthorized')
  })

  it('check the certificate outright in the installed application', () => {
    setStrictTls(true, {})
    expect(tlsSettings('mail.example.org').rejectUnauthorized).toBe(true)
    expect(tlsPolicyOnly().rejectUnauthorized).toBe(true)
  })

  it('and remove the variable that would switch the check off, where the application is installed', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const env: NodeJS.ProcessEnv = { NODE_TLS_REJECT_UNAUTHORIZED: '0' }
    setStrictTls(true, env)
    expect(env['NODE_TLS_REJECT_UNAUTHORIZED']).toBeUndefined()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  it('leave the environment alone in development', () => {
    const env: NodeJS.ProcessEnv = { NODE_TLS_REJECT_UNAUTHORIZED: '0' }
    setStrictTls(false, env)
    expect(env['NODE_TLS_REJECT_UNAUTHORIZED']).toBe('0')
  })
})
