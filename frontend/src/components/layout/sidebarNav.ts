/**
 * 侧边栏导航项的数据结构与过滤规则。
 *
 * 抽出来是因为 AppSidebar（负责组装管理员/个人/用户三组菜单）与
 * SidebarNavItems（负责统一渲染）都要用同一份定义。
 */

export interface NavItem {
  path: string
  label: string
  icon: unknown
  iconSvg?: string
  hideInSimpleMode?: boolean
  children?: NavItem[]
  /**
   * When true, the parent item only toggles the expand/collapse state and
   * does NOT navigate to its `path`. The `path` is purely a stable key.
   */
  expandOnly?: boolean
  /** 渲染到链接上的 id（引导流程与测试用它定位菜单项）。 */
  domId?: string
  /** 渲染到链接上的 data-tour，供新手引导高亮。 */
  dataTour?: string
  /**
   * 可选的功能开关 getter。返回 false 时菜单项被隐藏；返回 undefined/true 时显示。
   * 宽容策略（undefined → 显示）避免 public settings 未加载完成时菜单闪烁消失。
   * Getter 里访问的 reactive 来源（store / composable）会被 computed 自动追踪，
   * 开关切换时菜单自动更新。
   */
  featureFlag?: () => boolean | undefined
}

/** applyFeatureFlags 递归过滤掉 featureFlag() === false 的节点（含子节点）。 */
export function applyFeatureFlags(items: NavItem[]): NavItem[] {
  const out: NavItem[] = []
  for (const item of items) {
    if (item.featureFlag && item.featureFlag() === false) continue
    if (item.children) {
      out.push({ ...item, children: applyFeatureFlags(item.children) })
    } else {
      out.push(item)
    }
  }
  return out
}
