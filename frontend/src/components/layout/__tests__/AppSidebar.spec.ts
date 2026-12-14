import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const componentPath = resolve(dirname(fileURLToPath(import.meta.url)), '../AppSidebar.vue')
const componentSource = readFileSync(componentPath, 'utf8')
const navItemsPath = resolve(dirname(fileURLToPath(import.meta.url)), '../SidebarNavItems.vue')
const navItemsSource = readFileSync(navItemsPath, 'utf8')
const stylePath = resolve(dirname(fileURLToPath(import.meta.url)), '../../../style.css')
const styleSource = readFileSync(stylePath, 'utf8')

describe('Sidebar item styles', () => {
  it('does not override uploaded SVG fill or stroke colors', () => {
    const svgIconBlock = styleSource.match(/\.sidebar-svg-icon \{[\s\S]*?\n {2}\}/)
    const svgChildBlock = styleSource.match(/\.sidebar-svg-icon svg \{[\s\S]*?\n {2}\}/)

    expect(svgIconBlock).not.toBeNull()
    expect(svgIconBlock?.[0]).toContain('color: currentColor;')
    expect(svgIconBlock?.[0]).not.toContain('stroke: currentColor;')
    expect(svgIconBlock?.[0]).not.toContain('fill: none;')
    expect(svgChildBlock?.[0]).toContain('display: block;')
  })

  it('keeps the label and chevron on one row and hides labels when collapsed', () => {
    // 菜单项渲染在 SidebarNavItems 子组件里，scoped 样式作用不到它的 DOM，
    // 因此这些类必须留在全局样式表中，否则箭头会掉到文字下一行。
    expect(styleSource).toMatch(/\.sidebar-label-flex \{[\s\S]*?display: flex;/)
    expect(styleSource).toMatch(/\.sidebar-label-collapsed \{[\s\S]*?max-width: 0;/)
    expect(styleSource).toMatch(/\.sidebar-link-collapsed \{[\s\S]*?gap: 0;/)
    expect(componentSource).not.toContain('.sidebar-label {')
    expect(componentSource).not.toContain(':deep(svg)')
  })
})

describe('AppSidebar scroll position persistence', () => {
  it('binds a template ref to the sidebar nav element', () => {
    expect(componentSource).toContain('ref="sidebarNavRef"')
    expect(componentSource).toContain('sidebar-nav')
  })

  it('declares sidebarNavRef in script setup', () => {
    expect(componentSource).toContain("const sidebarNavRef = ref<HTMLElement | null>(null)")
  })

  it('saves scroll position on beforeUnmount', () => {
    expect(componentSource).toContain('onBeforeUnmount')
    expect(componentSource).toContain('appStore.sidebarScrollTop')
    expect(componentSource).toContain('sidebarNavRef.value.scrollTop')
  })

  it('restores scroll position on mount', () => {
    expect(componentSource).toContain('onMounted')
    expect(componentSource).toContain('appStore.sidebarScrollTop')
    expect(componentSource).toContain('nextTick')
  })
})

describe('SidebarNavItems collapsible groups', () => {
  it('lets the user collapse a group even while a child route is active', () => {
    // The expand state must come from the user's override first, falling back
    // to the active-route heuristic only when the user has not clicked yet.
    expect(navItemsSource).toContain('const groupExpandOverrides = ref<Map<string, boolean>>(new Map())')
    expect(navItemsSource).not.toContain('expandedGroups.value.has(item.path) || isGroupActive(item)')
  })

  it('renders both plain links and expand-only groups through one component', () => {
    // 管理员菜单、个人区与用户端共用同一套渲染，避免三处模板各写一份分组逻辑。
    expect(componentSource.match(/<SidebarNavItems /g)).toHaveLength(3)
    expect(navItemsSource).toContain('v-if="item.children?.length"')
    expect(navItemsSource).toContain('item.expandOnly')
  })
})

describe('AppSidebar connect guide group', () => {
  it('adds a collapsible 接入指南 group with the six client entries', () => {
    expect(componentSource).toContain("label: t('nav.connectGuide')")
    expect(componentSource).toContain("path: '#group-connect'")
    expect(componentSource).toContain('expandOnly: true')
    expect(componentSource).toContain('children: connectGuideNavItems.value')
    for (const path of ['/connect/cc-switch', '/connect/magpie', '/connect/claude-code', '/connect/codex', '/connect/deepseek-harness', '/connect/pi']) {
      expect(componentSource).toContain(`path: '${path}'`)
    }
  })

  it('hides the CC Switch entry when the deployment disables CCS import', () => {
    expect(componentSource).toContain(
      'const flagCcsImportVisible = () => appStore.cachedPublicSettings?.hide_ccs_import_button !== true',
    )
    expect(componentSource).toMatch(/path: '\/connect\/cc-switch'[^\n]*featureFlag: flagCcsImportVisible/)
  })
})

describe('AppSidebar header styles', () => {
  it('does not clip the version badge dropdown', () => {
    const sidebarHeaderBlockMatch = styleSource.match(/\.sidebar-header\s*\{[\s\S]*?\n {2}\}/)
    const sidebarBrandBlockMatch = componentSource.match(/\.sidebar-brand\s*\{[\s\S]*?\n\}/)

    expect(sidebarHeaderBlockMatch).not.toBeNull()
    expect(sidebarBrandBlockMatch).not.toBeNull()
    expect(sidebarHeaderBlockMatch?.[0]).not.toContain('@apply overflow-hidden;')
    expect(sidebarBrandBlockMatch?.[0]).not.toContain('overflow: hidden;')
  })
})

describe('AppSidebar subscription feature flag', () => {
  it('gates the My Subscriptions entry behind the subscription public-settings flag', () => {
    expect(componentSource).toContain('const flagSubscription = makeSidebarFlag(FeatureFlags.subscription)')
    expect(componentSource).toMatch(/path: '\/subscriptions'[^\n]*featureFlag: flagSubscription/)
  })

  it('also hides the admin Subscription Management entry on recharge-only sites', () => {
    expect(componentSource).toMatch(/path: '\/admin\/subscriptions'[^\n]*featureFlag: flagSubscription/)
  })

  it('derives the purchase entry label from the site billing mode', () => {
    expect(componentSource).toContain("import { resolveSiteBillingMode } from '@/utils/siteBillingMode'")
    expect(componentSource).toMatch(/case 'recharge_only':\s*return t\('nav\.recharge'\)/)
    expect(componentSource).toMatch(/case 'subscription_only':\s*return t\('nav\.subscribe'\)/)
    expect(componentSource).toMatch(/path: '\/purchase'[^\n]*label: purchaseNavLabel\.value/)
  })
})

describe('AppSidebar MCP entry', () => {
  it('uses the MCP logo and shows the entry only when the deployment enables MCP', () => {
    expect(componentSource).toContain("render: () => h(Icon, { name: 'mcp' })")
    expect(componentSource).toContain('const flagMCP = makeSidebarFlag(FeatureFlags.mcp)')
    expect(componentSource).toMatch(/path: '\/settings\/mcp'[^\n]*icon: MCPIcon, featureFlag: flagMCP/)
    expect(componentSource).toMatch(/if \(flagMCP\(\)\) filtered\.push\(\{ path: '\/settings\/mcp'[^\n]*icon: MCPIcon/)
    expect(componentSource).not.toMatch(/path: '\/settings\/mcp'[^\n]*PluginIcon/)
  })
})
