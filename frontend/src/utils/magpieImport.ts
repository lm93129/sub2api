/**
 * magpie 导入链接构造（官方规范：https://usemagpie.ai/docs/import）。
 *
 * 一个链接同时声明 OpenAI Chat / Responses、Anthropic Messages 与 Gemini 三种原生端点，
 * 用户在 magpie 里确认导入后，Claude Code、Codex、Gemini CLI 等 Agent 都能复用同一份密钥，
 * 不必逐个手工填写 base URL 和 API Key。
 */

export const MAGPIE_IMPORT_DOCS_URL = 'https://usemagpie.ai/docs/import'
export const MAGPIE_DOWNLOAD_URL = 'https://usemagpie.ai/#get'

/** magpie 对供应商名称的长度限制。 */
const MAX_PROVIDER_NAME_LENGTH = 80
/** magpie 供应商 id 的长度上限，避免 agent 侧 `id/model` 过长。 */
const MAX_PROVIDER_ID_LENGTH = 60

export interface MagpieImportDeeplinkInput {
  /** 站点根地址，可带 /api/v1、/v1、/v1beta 后缀，构造时会去掉。 */
  baseUrl: string
  /** 供应商名称，显示在 magpie 的供应商列表里。 */
  providerName: string
  /** 用户的 API 密钥；留空时 magpie 会让用户自己粘贴。 */
  apiKey?: string
}

/** 控制字符与反斜杠会破坏链接结构，magpie 侧也会直接拒绝。 */
function hasUnsafeChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code === 0x7f || value[i] === '\\') return true
  }
  return false
}

function stripUnsafeChars(value: string): string {
  let out = ''
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code >= 0x20 && code !== 0x7f && value[i] !== '\\') out += value[i]
  }
  return out
}

/** magpie 允许明文 http 的只有本机、回环、内网和 *.local。 */
function isLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '')
  if (!host) return true
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true
  }
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (ipv4) {
    const first = Number(ipv4[1])
    const second = Number(ipv4[2])
    return (
      first === 0 ||
      first === 10 ||
      first === 127 ||
      (first === 192 && second === 168) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 169 && second === 254)
    )
  }
  if (host.includes(':')) {
    if (host === '::' || host === '::1') return true
    if (/^f[cd][0-9a-f]{2}:/.test(host)) return true // fc00::/7 唯一本地
    if (/^fe[89ab][0-9a-f]:/.test(host)) return true // fe80::/10 链路本地
  }
  return false
}

function tryParseUrl(value: string): URL | null {
  try {
    return new URL(value)
  } catch {
    return null
  }
}

/**
 * 把站点配置的地址规整成 magpie 需要的“站点根地址”：
 * 去掉 /api/v1、/v1、/v1beta 等 API 前缀与末尾斜杠，只留协议 + 主机 + 自定义路径前缀。
 * 相对路径（如 /api/v1）用当前页面 origin 补全；不合规时返回空字符串。
 */
export function resolveMagpieSiteRoot(rawBaseUrl: string): string {
  const raw = (rawBaseUrl ?? '').trim()
  if (!raw || hasUnsafeChar(raw)) return ''

  let candidate = raw
  if (candidate.startsWith('/')) {
    const origin = typeof window === 'undefined' ? '' : window.location?.origin ?? ''
    if (!origin) return ''
    candidate = `${origin}${candidate}`
  }

  const parsed = tryParseUrl(candidate)
  if (!parsed) return ''
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return ''
  if (parsed.username || parsed.password) return ''
  if (parsed.search || parsed.hash) return ''
  // magpie 只接受 https；明文 http 仅限本机与内网地址
  if (parsed.protocol === 'http:' && !isLocalHostname(parsed.hostname)) return ''

  let path = parsed.pathname.replace(/\/+$/, '')
  while (/(?:\/api)?\/(?:v1beta|v1)$/i.test(path)) {
    path = path.replace(/(?:\/api)?\/(?:v1beta|v1)$/i, '')
  }
  return `${parsed.origin}${path}`
}

/** 供应商 id：magpie 默认取名称的小写连字符形式；非 ASCII 名称转不出 slug 时退回域名。 */
export function resolveMagpieProviderId(providerName: string, siteRoot: string): string {
  const fromName = providerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (fromName) return fromName.slice(0, MAX_PROVIDER_ID_LENGTH)

  const host = tryParseUrl(siteRoot)?.hostname ?? ''
  const fromHost = host.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return (fromHost || 'gateway').slice(0, MAX_PROVIDER_ID_LENGTH)
}

/** 构造 `magpie://import?...` 桌面协议链接；站点地址不可用时返回空字符串。 */
export function buildMagpieImportDeeplink(input: MagpieImportDeeplinkInput): string {
  const siteRoot = resolveMagpieSiteRoot(input.baseUrl)
  if (!siteRoot) return ''

  const rawKey = input.apiKey ?? ''
  if (hasUnsafeChar(rawKey)) return ''
  const apiKey = rawKey.trim()

  const hostname = tryParseUrl(siteRoot)?.hostname ?? ''
  const providerName = (stripUnsafeChars(input.providerName ?? '').trim() || hostname || 'Sub2API').slice(
    0,
    MAX_PROVIDER_NAME_LENGTH
  )

  const entries: [string, string][] = [
    ['name', providerName],
    ['id', resolveMagpieProviderId(providerName, siteRoot)],
    ['chat', `${siteRoot}/v1`],
    ['responses', `${siteRoot}/v1`],
    ['anthropic', siteRoot],
    ['gemini', `${siteRoot}/v1beta`]
  ]
  if (apiKey) {
    entries.push(['key', apiKey])
  }

  return `magpie://import?${new URLSearchParams(entries).toString()}`
}
