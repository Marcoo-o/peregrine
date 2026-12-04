import { describe, expect, it } from 'vitest'
import { fetchText } from './autodiscover'

const answer = (body: string, url: string, status = 200): typeof fetch =>
  (async () => Object.defineProperty(new Response(body, { status }), 'url', { value: url })) as unknown as typeof fetch

describe('fetching a document of the autoconfiguration', () => {
  it('takes what an https address answers', async () => {
    expect(await fetchText('https://autoconfig.example.org/x', answer('<clientConfig/>', 'https://autoconfig.example.org/x'))).toBe('<clientConfig/>')
  })

  it('does not believe a document that a redirect led to over a line that is not encrypted', async () => {
    expect(await fetchText('https://autoconfig.example.org/x', answer('<clientConfig/>', 'http://autoconfig.example.org/x'))).toBeNull()
  })

  it('takes nothing from an answer that is an error', async () => {
    expect(await fetchText('https://autoconfig.example.org/x', answer('no', 'https://autoconfig.example.org/x', 404))).toBeNull()
  })

  it('takes nothing where the request fails', async () => {
    const failing = (async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch
    expect(await fetchText('https://autoconfig.example.org/x', failing)).toBeNull()
  })
})
