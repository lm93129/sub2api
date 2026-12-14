/**
 * 接入指南：把本站 API 接入各家编程智能体的清单与配置片段。
 *
 * 安装命令、配置文件路径、TOML/JSON 片段与代码强相关，改动时必须和
 * `utils/ccswitchImport.ts`、`utils/magpieImport.ts`、`components/keys/UseKeyModal.vue`
 * 里的片段保持一致，所以集中放在这里；页面上的通用文案仍然走 i18n。
 */
import { buildCodexApiKeyAuthConfig } from '@/utils/codexAuthConfig'
import { resolveMagpieProviderId, resolveMagpieSiteRoot } from '@/utils/magpieImport'

export type ConnectAgentId =
  | 'cc-switch'
  | 'magpie'
  | 'claude-code'
  | 'codex'
  | 'deepseek-harness'
  | 'pi'

/** 侧边栏与页面卡片的统一顺序。 */
export const CONNECT_AGENT_IDS: readonly ConnectAgentId[] = [
  'cc-switch',
  'magpie',
  'claude-code',
  'codex',
  'deepseek-harness',
  'pi',
]

export interface ConnectSnippet {
  id: string
  label: string
  code: string
  hint?: string
}

export interface ConnectGuide {
  id: ConnectAgentId
  name: string
  summary: string
  docsUrl: string
  /** 需要下载桌面客户端时给出的官方下载页。 */
  downloadUrl?: string
  /** 无需命令行安装时的分步说明。 */
  steps: string[]
  install: ConnectSnippet[]
  manual: ConnectSnippet[]
  launch?: ConnectSnippet
  notes: string[]
  /** 有值时页面显示一键导入按钮。 */
  importKind?: 'ccswitch' | 'magpie'
}

export interface ConnectGuideContext {
  /** 站点根地址：协议 + 主机 + 自定义路径前缀，不含 /v1、/v1beta。 */
  origin: string
  /** 当前选中的 API 密钥；未选择时为占位符。 */
  apiKey: string
  /** 站点名称，用于供应商名称。 */
  siteName: string
}

/** 未选择密钥时配置片段里的占位符。 */
export const CONNECT_KEY_PLACEHOLDER = 'sk-your-key'

/** 模型 ID 占位符：必须替换为密钥可用分组里的真实模型。 */
export const CONNECT_MODEL_PLACEHOLDER = 'YOUR_MODEL_ID'

/**
 * 把站点配置里的 API 地址规整成「站点根地址」。
 * 复用 magpie 的解析规则（去 /api/v1、/v1、/v1beta 与末尾斜杠），解析失败时退回当前页面 origin。
 */
export function resolveConnectOrigin(rawBaseUrl: string): string {
  const siteRoot = resolveMagpieSiteRoot(rawBaseUrl)
  if (siteRoot) return siteRoot
  return typeof window === 'undefined' ? '' : window.location.origin
}

function isZh(locale: string): boolean {
  return String(locale || '').toLowerCase().startsWith('zh')
}

export function buildConnectGuides(locale: string, ctx: ConnectGuideContext): ConnectGuide[] {
  const zh = isZh(locale)
  const l = (cn: string, en: string) => (zh ? cn : en)
  const origin = ctx.origin.replace(/\/+$/, '') || 'https://api.example.com'
  const v1Base = `${origin}/v1`
  const apiKey = ctx.apiKey.trim() || CONNECT_KEY_PLACEHOLDER
  const siteName = ctx.siteName.trim() || 'Sub2API'
  const providerId = resolveMagpieProviderId(siteName, origin)
  const providerParams = [
    l('名称', 'Name') + `: ${siteName}`,
    `Base URL: ${origin}`,
    `API Key: ${apiKey}`,
  ].join('\n')

  const claudeSettings = JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/claude-code-settings.json',
      env: {
        ANTHROPIC_BASE_URL: origin,
        ANTHROPIC_AUTH_TOKEN: apiKey,
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
      },
    },
    null,
    2,
  )

  const codexConfig = [
    'model_provider = "sub2api"',
    `model = "${CONNECT_MODEL_PLACEHOLDER}"`,
    `review_model = "${CONNECT_MODEL_PLACEHOLDER}"`,
    '',
    '[model_providers.sub2api]',
    `name = ${JSON.stringify(siteName)}`,
    `base_url = "${v1Base}"`,
    'wire_api = "responses"',
    buildCodexApiKeyAuthConfig(apiKey),
  ].join('\n')

  const piModels = JSON.stringify(
    {
      providers: {
        [providerId]: {
          baseUrl: v1Base,
          apiKey,
          api: 'openai-completions',
          models: [{ id: CONNECT_MODEL_PLACEHOLDER, name: CONNECT_MODEL_PLACEHOLDER }],
        },
      },
    },
    null,
    2,
  )

  const guides: Record<ConnectAgentId, ConnectGuide> = {
    'cc-switch': {
      id: 'cc-switch',
      name: 'CC Switch',
      summary: l(
        '桌面端配置管理工具：把本站供应商一键写进 Claude Code、Codex、Gemini CLI 等客户端。',
        'Desktop config manager that writes this site into Claude Code, Codex, Gemini CLI and friends.',
      ),
      docsUrl: zh ? 'https://ccswitch.io/zh/' : 'https://ccswitch.io/en/',
      downloadUrl: zh ? 'https://ccswitch.io/zh/' : 'https://ccswitch.io/en/',
      steps: [
        l(
          '下载并安装 CC Switch。Windows 建议用安装版；便携版请先手动启动一次，才会注册 ccswitch:// 协议。',
          'Download and install CC Switch. On Windows prefer the installer; launch the portable build once so it registers the ccswitch:// handler.',
        ),
        l(
          '在本页上方选择一个 API 密钥，然后点「导入到 CC Switch」；也可以到「API 密钥」页在密钥行上点「导入到 CC Switch」。',
          'Pick an API key above and click Import to CC Switch, or use the import action on the API Keys page.',
        ),
        l(
          '浏览器询问是否打开 CC Switch 时选择「允许」，在 CC Switch 里确认供应商并切换到它。',
          'Allow the browser to open CC Switch, then confirm the provider and switch to it.',
        ),
        l(
          '重启对应的终端或桌面客户端；Claude Desktop 需要完全退出（托盘退出）后再打开。',
          'Restart the terminal or desktop client; Claude Desktop must be fully quit (tray exit) and reopened.',
        ),
      ],
      install: [],
      manual: [
        {
          id: 'provider',
          label: l('供应商参数', 'Provider fields'),
          code: providerParams,
          hint: l(
            '在 CC Switch 里点「+」新增供应商时逐项填入；Codex、Gemini 的接口路径由 CC Switch 按应用自动补全。',
            'Fill these in when adding a provider in CC Switch; Codex and Gemini API paths are appended by CC Switch itself.',
          ),
        },
      ],
      notes: [
        l(
          '导入使用 ccswitch:// 深链。浏览器拦截外部协议时，请在地址栏的提示里允许打开。',
          'Imports use the ccswitch:// deeplink; allow the external protocol when the browser asks.',
        ),
        l(
          '未安装 CC Switch 时深链不会生效，可以按上面的参数在 CC Switch 里手动新增供应商。',
          'Without CC Switch installed the deeplink does nothing — add the provider manually with the fields above.',
        ),
      ],
      importKind: 'ccswitch',
    },
    magpie: {
      id: 'magpie',
      name: 'magpie',
      summary: l(
        '本地模型路由：导入一次本站供应商，Claude Code、Codex、dsh、pi 共用同一份密钥与模型列表。',
        'Local model router: import this site once and share one key and model list across Claude Code, Codex, dsh and pi.',
      ),
      docsUrl: 'https://usemagpie.ai/docs/import',
      downloadUrl: 'https://usemagpie.ai/#get',
      steps: [
        l('下载并安装 magpie。', 'Download and install magpie.'),
        l(
          '在本页上方选择一个 API 密钥，点「导入到 magpie」，在 magpie 中确认导入。',
          'Pick an API key above, click Import to magpie, and confirm the import inside magpie.',
        ),
        l(
          '在 magpie 里给各个 Agent 选择模型；地址与密钥由 magpie 统一托管。',
          'Choose a model per agent inside magpie — it keeps the base URL and key for you.',
        ),
      ],
      install: [],
      manual: [
        {
          id: 'provider',
          label: l('供应商参数', 'Provider fields'),
          code: providerParams,
        },
      ],
      launch: { id: 'cli', label: 'magpie CLI', code: 'magpie ls' },
      notes: [
        l(
          '一个 magpie://import 链接同时声明 OpenAI Chat/Responses、Anthropic Messages 与 Gemini 端点。',
          'One magpie://import link declares the OpenAI Chat/Responses, Anthropic Messages and Gemini endpoints at once.',
        ),
        l(
          '导入后可以直接在 magpie 里用 `magpie ls` 查看，再给各 Agent 切换模型。',
          'After importing, run `magpie ls` to review the provider and switch models per agent.',
        ),
      ],
      importKind: 'magpie',
    },
    'claude-code': {
      id: 'claude-code',
      name: 'Claude Code / Desktop',
      summary: l(
        'Anthropic 的编程智能体，终端与桌面客户端都通过 Anthropic Messages 协议直连本站。',
        'Anthropic coding agent; terminal and desktop clients both speak the Anthropic Messages API to this site.',
      ),
      docsUrl: 'https://docs.anthropic.com/en/docs/claude-code',
      steps: [],
      install: [
        { id: 'npm', label: 'npm', code: 'npm install -g @anthropic-ai/claude-code' },
        { id: 'unix', label: 'macOS / Linux', code: 'curl -fsSL https://claude.ai/install.sh | bash' },
        { id: 'windows', label: 'Windows', code: 'irm https://claude.ai/install.ps1 | iex' },
      ],
      manual: [
        {
          id: 'shell',
          label: 'macOS / Linux',
          code: [
            `export ANTHROPIC_BASE_URL="${origin}"`,
            `export ANTHROPIC_AUTH_TOKEN="${apiKey}"`,
            'export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1',
          ].join('\n'),
          hint: l(
            '写进 ~/.zshrc 或 ~/.bashrc 后开一个新终端。',
            'Add these to ~/.zshrc or ~/.bashrc, then open a new terminal.',
          ),
        },
        {
          id: 'powershell',
          label: 'PowerShell',
          code: [
            `$env:ANTHROPIC_BASE_URL="${origin}"`,
            `$env:ANTHROPIC_AUTH_TOKEN="${apiKey}"`,
            '$env:CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1',
          ].join('\n'),
        },
        {
          id: 'cmd',
          label: 'Windows CMD',
          code: [
            `set ANTHROPIC_BASE_URL=${origin}`,
            `set ANTHROPIC_AUTH_TOKEN=${apiKey}`,
            'set CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1',
          ].join('\n'),
        },
        {
          id: 'settings',
          label: '~/.claude/settings.json',
          code: claudeSettings,
          hint: l(
            'Windows 路径为 %USERPROFILE%\\.claude\\settings.json。',
            'On Windows the path is %USERPROFILE%\\.claude\\settings.json.',
          ),
        },
      ],
      launch: { id: 'cli', label: l('终端', 'Terminal'), code: 'claude' },
      notes: [
        l(
          `Claude Code 请求 ${origin}/v1/messages，Base URL 末尾不要加 /v1。`,
          `Claude Code calls ${origin}/v1/messages, so do not append /v1 to the base URL.`,
        ),
        l(
          '在 Claude Code 里用 /model 切换当前密钥可用的模型。',
          'Run /model inside Claude Code to switch between models available to your key.',
        ),
        l(
          '桌面客户端建议通过 CC Switch 或 magpie 接入，配置完成后完全退出再打开。',
          'Connect Claude Desktop through CC Switch or magpie, then fully quit and reopen it.',
        ),
      ],
    },
    codex: {
      id: 'codex',
      name: 'Codex',
      summary: l(
        'OpenAI 开源的终端编程智能体，通过 Responses 协议直连本站。',
        'OpenAI open-source terminal coding agent that talks to this site over the Responses API.',
      ),
      docsUrl: 'https://developers.openai.com/codex/',
      steps: [],
      install: [
        { id: 'npm', label: 'npm', code: 'npm install -g @openai/codex' },
        { id: 'brew', label: 'Homebrew', code: 'brew install --cask codex' },
      ],
      manual: [
        {
          id: 'config',
          label: '~/.codex/config.toml',
          code: codexConfig,
          hint: l(
            'Windows 路径为 %USERPROFILE%\\.codex\\config.toml；把 YOUR_MODEL_ID 换成密钥可用的模型 ID。',
            'On Windows the path is %USERPROFILE%\\.codex\\config.toml; replace YOUR_MODEL_ID with a model your key can use.',
          ),
        },
      ],
      launch: { id: 'cli', label: l('终端', 'Terminal'), code: 'codex' },
      notes: [
        l(
          `Codex 请求 ${v1Base}/responses。`,
          `Codex calls ${v1Base}/responses.`,
        ),
        l(
          'model 必须是你的密钥可用分组里的模型 ID，可先在「模型广场」确认。',
          'model must be a model ID available to your key — check the Model Plaza first.',
        ),
        l(
          '改完配置后重启正在运行的 Codex 会话。',
          'Restart any running Codex session after editing the config.',
        ),
      ],
    },
    'deepseek-harness': {
      id: 'deepseek-harness',
      name: 'DeepSeek Harness',
      summary: l(
        'DeepSeek 的终端编程智能体（dsh），支持自定义 OpenAI 兼容供应商。',
        'DeepSeek terminal coding agent (dsh) that accepts custom OpenAI-compatible providers.',
      ),
      docsUrl: 'https://github.com/deepseek-ai/deepseek-harness',
      steps: [],
      install: [
        { id: 'npm', label: 'npm', code: 'npm install -g @deepseek-ai/dsh' },
        { id: 'npx', label: 'npx', code: 'npx @deepseek-ai/dsh web' },
      ],
      manual: [
        {
          id: 'provider',
          label: l('OpenAI 兼容供应商', 'OpenAI-compatible provider'),
          code: [
            `Base URL: ${v1Base}`,
            `API Key: ${apiKey}`,
            `Model: ${CONNECT_MODEL_PLACEHOLDER}`,
          ].join('\n'),
          hint: l(
            '在 dsh 的供应商设置里新增「OpenAI 兼容」供应商，填入这三项即可。',
            'Add an OpenAI-compatible provider in dsh settings with these three fields.',
          ),
        },
      ],
      launch: { id: 'cli', label: l('终端', 'Terminal'), code: 'dsh web' },
      notes: [
        l(
          '推荐直接用 CC Switch 或 magpie 导入：导入后无需手填地址与密钥。',
          'Importing through CC Switch or magpie is easier — no manual URL or key entry needed.',
        ),
        l(
          '模型 ID 可在「模型广场」查看，或用密钥请求 /v1/models 获取。',
          'Look up model IDs in the Model Plaza, or request /v1/models with your key.',
        ),
      ],
    },
    pi: {
      id: 'pi',
      name: 'pi',
      summary: l(
        '极简的终端编程智能体，用 ~/.pi/agent/models.json 声明自定义供应商。',
        'Minimal terminal coding agent that declares custom providers in ~/.pi/agent/models.json.',
      ),
      docsUrl: 'https://github.com/earendil-works/pi',
      steps: [],
      install: [
        { id: 'unix', label: 'macOS / Linux', code: 'curl -fsSL https://pi.dev/install.sh | sh' },
        { id: 'windows', label: 'Windows', code: 'powershell -c "irm https://pi.dev/install.ps1 | iex"' },
        {
          id: 'npm',
          label: 'npm',
          code: 'npm install -g --ignore-scripts @earendil-works/pi-coding-agent',
        },
      ],
      manual: [
        {
          id: 'models',
          label: '~/.pi/agent/models.json',
          code: piModels,
          hint: l(
            '把 YOUR_MODEL_ID 换成密钥可用模型；Windows 路径为 %USERPROFILE%\\.pi\\agent\\models.json。',
            'Replace YOUR_MODEL_ID with an available model; on Windows the path is %USERPROFILE%\\.pi\\agent\\models.json.',
          ),
        },
      ],
      launch: { id: 'cli', label: l('终端', 'Terminal'), code: 'pi' },
      notes: [
        l('需要 Node.js ≥ 22.19。', 'Requires Node.js 22.19 or newer.'),
        l(
          '在 pi 里用 /model 切换当前会话的模型。',
          'Use /model inside pi to switch models for the current session.',
        ),
      ],
    },
  }

  return CONNECT_AGENT_IDS.map((id) => guides[id])
}

export function findConnectGuide(
  locale: string,
  ctx: ConnectGuideContext,
  id: string | undefined,
): ConnectGuide | undefined {
  return buildConnectGuides(locale, ctx).find((guide) => guide.id === id)
}

export function isConnectAgentId(value: string | undefined): value is ConnectAgentId {
  return Boolean(value) && CONNECT_AGENT_IDS.includes(value as ConnectAgentId)
}
