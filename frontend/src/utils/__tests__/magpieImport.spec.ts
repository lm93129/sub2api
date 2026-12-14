import { describe, expect, it } from 'vitest'
import {
  buildMagpieImportDeeplink,
  resolveMagpieProviderId,
  resolveMagpieSiteRoot
} from '@/utils/magpieImport'

function paramsFromDeeplink(deeplink: string): URLSearchParams {
  return new URLSearchParams(deeplink.slice('magpie://import?'.length))
}

describe('magpieImport utils', () => {
  it.each([
    ['https://relay.example.com', 'https://relay.example.com'],
    ['https://relay.example.com/', 'https://relay.example.com'],
    ['https://relay.example.com/v1', 'https://relay.example.com'],
    ['https://relay.example.com/api/v1/', 'https://relay.example.com'],
    ['https://relay.example.com/v1beta', 'https://relay.example.com'],
    ['https://relay.example.com/prefix/v1', 'https://relay.example.com/prefix'],
    ['http://127.0.0.1:8080/api/v1', 'http://127.0.0.1:8080']
  ])('normalizes site root for %s', (baseUrl, expected) => {
    expect(resolveMagpieSiteRoot(baseUrl)).toBe(expected)
  })

  it('fills relative api base URLs from the current page origin', () => {
    expect(resolveMagpieSiteRoot('/api/v1')).toBe(window.location.origin)
  })

  it('rejects non-local plain http and credential/query URLs', () => {
    expect(resolveMagpieSiteRoot('http://relay.example.com/v1')).toBe('')
    expect(resolveMagpieSiteRoot('https://user:pw@relay.example.com/v1')).toBe('')
    expect(resolveMagpieSiteRoot('https://relay.example.com/v1?tenant=1')).toBe('')
    expect(resolveMagpieSiteRoot('')).toBe('')
  })

  it('declares every native endpoint plus the api key', () => {
    const deeplink = buildMagpieImportDeeplink({
      baseUrl: 'https://relay.example.com/api/v1',
      providerName: 'Sub2API',
      apiKey: 'sk-test'
    })

    expect(deeplink.startsWith('magpie://import?')).toBe(true)
    const params = paramsFromDeeplink(deeplink)
    expect(params.get('name')).toBe('Sub2API')
    expect(params.get('id')).toBe('sub2api')
    expect(params.get('chat')).toBe('https://relay.example.com/v1')
    expect(params.get('responses')).toBe('https://relay.example.com/v1')
    expect(params.get('anthropic')).toBe('https://relay.example.com')
    expect(params.get('gemini')).toBe('https://relay.example.com/v1beta')
    expect(params.get('key')).toBe('sk-test')
  })

  it('omits the key so magpie asks the user for it', () => {
    const params = paramsFromDeeplink(
      buildMagpieImportDeeplink({ baseUrl: 'https://relay.example.com', providerName: 'Sub2API' })
    )
    expect(params.has('key')).toBe(false)
  })

  it('returns an empty link for unusable input', () => {
    expect(buildMagpieImportDeeplink({ baseUrl: '', providerName: 'Sub2API' })).toBe('')
    expect(
      buildMagpieImportDeeplink({
        baseUrl: 'https://relay.example.com',
        providerName: 'Sub2API',
        apiKey: 'sk-test\nsk-other'
      })
    ).toBe('')
  })

  it('falls back to the hostname when the name has no ascii slug', () => {
    expect(resolveMagpieProviderId('中转站', 'https://relay.example.com')).toBe('relay-example-com')
    expect(resolveMagpieProviderId('Acme Relay', 'https://relay.example.com')).toBe('acme-relay')
  })
})
