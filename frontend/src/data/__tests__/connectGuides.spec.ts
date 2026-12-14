import { describe, expect, it } from 'vitest'

import {
  buildConnectGuides,
  CONNECT_AGENT_IDS,
  CONNECT_KEY_PLACEHOLDER,
  isConnectAgentId,
  resolveConnectOrigin,
  type ConnectGuideContext,
} from '../connectGuides'

const context: ConnectGuideContext = {
  origin: 'https://relay.example.com',
  apiKey: 'sk-live-123456',
  siteName: 'Relay',
}

describe('buildConnectGuides', () => {
  it('keeps the sidebar order and exposes all six clients', () => {
    const guides = buildConnectGuides('zh', context)
    expect(guides.map((guide) => guide.id)).toEqual([...CONNECT_AGENT_IDS])
    expect(guides.map((guide) => guide.name)).toEqual([
      'CC Switch',
      'magpie',
      'Claude Code / Desktop',
      'Codex',
      'DeepSeek Harness',
      'pi',
    ])
  })

  it('gives every client a configuration snippet and notes', () => {
    for (const guide of buildConnectGuides('zh', context)) {
      expect(guide.manual.length, guide.id).toBeGreaterThan(0)
      expect(guide.manual.every((tab) => tab.code.trim().length > 0), guide.id).toBe(true)
      expect(guide.notes.length, guide.id).toBeGreaterThan(0)
      expect(guide.docsUrl, guide.id).toMatch(/^https:\/\//)
    }
  })

  it('fills the selected key and site address into the snippets', () => {
    const guides = buildConnectGuides('zh', context)
    const byId = new Map(guides.map((guide) => [guide.id, guide]))

    expect(byId.get('claude-code')?.manual[0].code).toContain('ANTHROPIC_BASE_URL="https://relay.example.com"')
    expect(byId.get('claude-code')?.manual[0].code).toContain('sk-live-123456')

    const codexConfig = byId.get('codex')?.manual[0].code ?? ''
    expect(codexConfig).toContain('base_url = "https://relay.example.com/v1"')
    expect(codexConfig).toContain('wire_api = "responses"')
    expect(codexConfig).toContain('experimental_bearer_token = "sk-live-123456"')

    expect(byId.get('pi')?.manual[0].code).toContain('"apiKey": "sk-live-123456"')
    expect(byId.get('magpie')?.manual[0].code).toContain('Base URL: https://relay.example.com')
  })

  it('falls back to placeholders when no key is selected', () => {
    const guides = buildConnectGuides('en', { ...context, apiKey: '  ' })
    const claude = guides.find((guide) => guide.id === 'claude-code')
    expect(claude?.manual[0].code).toContain(CONNECT_KEY_PLACEHOLDER)
    expect(claude?.manual[0].code).not.toContain('sk-live-123456')
  })

  it('marks the desktop clients that support one-click import', () => {
    const guides = buildConnectGuides('zh', context)
    expect(guides.filter((guide) => guide.importKind).map((guide) => guide.id)).toEqual(['cc-switch', 'magpie'])
    expect(guides.find((guide) => guide.id === 'cc-switch')?.steps.length).toBeGreaterThan(0)
    expect(guides.find((guide) => guide.id === 'codex')?.install.length).toBeGreaterThan(0)
  })

  it('switches the prose with the locale', () => {
    const zh = buildConnectGuides('zh-CN', context).find((guide) => guide.id === 'codex')
    const en = buildConnectGuides('en-US', context).find((guide) => guide.id === 'codex')
    expect(zh?.summary).not.toBe(en?.summary)
    expect(zh?.notes[0]).not.toBe(en?.notes[0])
    // 命令与文件路径与语言无关
    expect(zh?.install).toEqual(en?.install)
  })
})

describe('resolveConnectOrigin', () => {
  it('strips API path suffixes and trailing slashes', () => {
    expect(resolveConnectOrigin('https://relay.example.com/api/v1')).toBe('https://relay.example.com')
    expect(resolveConnectOrigin('https://relay.example.com/v1beta/')).toBe('https://relay.example.com')
    expect(resolveConnectOrigin('https://relay.example.com/gateway/')).toBe('https://relay.example.com/gateway')
  })

  it('falls back to the page origin when the configured address is unusable', () => {
    expect(resolveConnectOrigin('')).toBe(window.location.origin)
  })
})

describe('isConnectAgentId', () => {
  it('accepts only the known client ids', () => {
    expect(isConnectAgentId('codex')).toBe(true)
    expect(isConnectAgentId('cc-switch')).toBe(true)
    expect(isConnectAgentId('unknown')).toBe(false)
    expect(isConnectAgentId(undefined)).toBe(false)
  })
})
