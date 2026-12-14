import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import type { ApiKey } from '@/types'
import ConnectGuideView from '../ConnectGuideView.vue'

const { listKeys, showError, copyToClipboard, routeState, replace } = vi.hoisted(() => ({
  listKeys: vi.fn(),
  showError: vi.fn(),
  copyToClipboard: vi.fn(),
  routeState: { params: { agent: 'claude-code' } } as { params: { agent?: string } },
  replace: vi.fn(),
}))

vi.mock('@/api/keys', () => ({
  keysAPI: { list: listKeys },
}))

vi.mock('@/stores/app', () => ({
  useAppStore: () => ({
    apiBaseUrl: 'https://relay.example.com/api/v1',
    siteName: 'Relay',
    showError,
  }),
}))

vi.mock('@/composables/useClipboard', async () => {
  const { ref } = await import('vue')
  return { useClipboard: () => ({ copied: ref(false), copyToClipboard }) }
})

vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return {
    ...actual,
    useI18n: () => ({ t: (key: string) => key, locale: { value: 'zh' } }),
  }
})

vi.mock('vue-router', () => ({
  useRoute: () => routeState,
  useRouter: () => ({ replace }),
}))

const createApiKey = (overrides: Partial<ApiKey> = {}): ApiKey => ({
  id: 7,
  user_id: 1,
  key: 'sk-conn-guide-913195',
  name: 'guide-key',
  group_id: null,
  status: 'active',
  ip_whitelist: [],
  ip_blacklist: [],
  last_used_at: null,
  last_used_ip: null,
  quota: 0,
  quota_used: 0,
  expires_at: null,
  created_at: '2026-06-27T00:00:00Z',
  updated_at: '2026-06-27T00:00:00Z',
  current_concurrency: 0,
  rate_limit_5h: 0,
  rate_limit_1d: 0,
  rate_limit_7d: 0,
  usage_5h: 0,
  usage_1d: 0,
  usage_7d: 0,
  window_5h_start: null,
  window_1d_start: null,
  window_7d_start: null,
  reset_5h_at: null,
  reset_1d_at: null,
  reset_7d_at: null,
  ...overrides,
})

const AppLayoutStub = { template: '<div><slot /></div>' }
const SelectStub = {
  name: 'Select',
  props: ['modelValue', 'options', 'placeholder', 'disabled'],
  template: '<div data-test="key-select" />',
}

function mountView() {
  return mount(ConnectGuideView, {
    global: {
      stubs: {
        AppLayout: AppLayoutStub,
        Select: SelectStub,
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  routeState.params.agent = 'claude-code'
  listKeys.mockResolvedValue({ items: [createApiKey()], total: 1, page: 1, page_size: 100, pages: 1 })
})

describe('ConnectGuideView', () => {
  it('renders the site address and fills the selected key into the Claude Code snippet', async () => {
    const wrapper = mountView()
    await flushPromises()

    const endpoint = wrapper.get('#connect-endpoint').element as HTMLInputElement
    expect(endpoint.value).toBe('https://relay.example.com')
    expect(listKeys).toHaveBeenCalledWith(1, 100, { status: 'active' })

    const keyInput = wrapper.get('#connect-key').element as HTMLInputElement
    expect(keyInput.value).toBe('sk-conn-guide-913195')

    const text = wrapper.text()
    expect(text).toContain('ANTHROPIC_BASE_URL="https://relay.example.com"')
    expect(text).toContain('ANTHROPIC_AUTH_TOKEN="sk-conn-guide-913195"')
  })

  it('renders the guide for the route agent and loads keys once', async () => {
    routeState.params.agent = 'codex'
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('wire_api = "responses"')
    expect(wrapper.text()).toContain('base_url = "https://relay.example.com/v1"')
    expect(wrapper.text()).not.toContain('ANTHROPIC_BASE_URL')
    expect(listKeys).toHaveBeenCalledTimes(1)
  })

  it('offers the one-click import only for the desktop clients', async () => {
    routeState.params.agent = 'cc-switch'
    const ccSwitch = mountView()
    await flushPromises()
    expect(ccSwitch.text()).toContain('connectGuide.importCcSwitch')

    routeState.params.agent = 'claude-code'
    const claudeCode = mountView()
    await flushPromises()
    expect(claudeCode.text()).not.toContain('connectGuide.importCcSwitch')
  })

  it('redirects unknown clients to the default guide', async () => {
    routeState.params.agent = 'not-a-client'
    const wrapper = mountView()
    await flushPromises()

    expect(replace).toHaveBeenCalledWith('/connect/magpie')
    // 参数非法时按默认客户端渲染，页面不会空白
    expect(wrapper.text()).toContain('connectGuide.steps')
  })

  it('keeps the placeholder when no key is available', async () => {
    listKeys.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 100, pages: 1 })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.get('#connect-key').element).toHaveProperty('value', '')
    expect(wrapper.text()).toContain('sk-your-key')
  })
})
