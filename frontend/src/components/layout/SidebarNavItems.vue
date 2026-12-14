<template>
  <template v-for="item in items" :key="item.path">
    <!-- 可折叠分组（有子项） -->
    <template v-if="item.children?.length">
      <button
        type="button"
        class="sidebar-link mb-1 w-full"
        :class="{
          'sidebar-link-active': isGroupActive(item) && !isGroupExpanded(item),
          'sidebar-link-collapsed': collapsed
        }"
        :title="collapsed ? item.label : undefined"
        :data-tour="item.dataTour"
        @click="handleGroupClick(item)"
      >
        <span
          v-if="item.iconSvg"
          class="sidebar-svg-icon h-5 w-5 flex-shrink-0"
          v-html="sanitizeSvg(item.iconSvg)"
        ></span>
        <component v-else-if="item.icon" :is="item.icon" class="h-5 w-5 flex-shrink-0" />
        <span
          class="sidebar-label sidebar-label-flex"
          :class="{ 'sidebar-label-collapsed': collapsed }"
          :aria-hidden="collapsed ? 'true' : 'false'"
        >
          <span class="min-w-0 truncate">{{ item.label }}</span>
          <Icon
            name="chevronDown"
            size="sm"
            class="flex-shrink-0 transition-transform duration-200"
            :class="isGroupExpanded(item) ? 'rotate-180' : ''"
          />
        </span>
      </button>
      <!-- 子项：折叠态下隐藏，展开时缩进显示 -->
      <div
        v-if="!collapsed && isGroupExpanded(item)"
        class="mb-1 ml-4 border-l border-gray-200 pl-2 dark:border-dark-600"
      >
        <router-link
          v-for="child in item.children"
          :key="child.path"
          :to="child.path"
          class="sidebar-link mb-0.5 py-1.5 text-sm"
          :class="{ 'sidebar-link-active': route.path === child.path }"
          :data-tour="child.dataTour"
          @click="emit('navigate', child.path)"
        >
          <span
            v-if="child.iconSvg"
            class="sidebar-svg-icon h-4 w-4 flex-shrink-0"
            v-html="sanitizeSvg(child.iconSvg)"
          ></span>
          <component v-else-if="child.icon" :is="child.icon" class="h-4 w-4 flex-shrink-0" />
          <span class="min-w-0 truncate">{{ child.label }}</span>
        </router-link>
      </div>
    </template>

    <!-- 普通菜单项 -->
    <router-link
      v-else
      :to="item.path"
      class="sidebar-link mb-1"
      :class="{
        'sidebar-link-active': isActive(item.path),
        'sidebar-link-collapsed': collapsed
      }"
      :title="collapsed ? item.label : undefined"
      :id="item.domId"
      :data-tour="item.dataTour"
      @click="emit('navigate', item.path)"
    >
      <span
        v-if="item.iconSvg"
        class="sidebar-svg-icon h-5 w-5 flex-shrink-0"
        v-html="sanitizeSvg(item.iconSvg)"
      ></span>
      <component v-else-if="item.icon" :is="item.icon" class="h-5 w-5 flex-shrink-0" />
      <span
        class="sidebar-label"
        :class="{ 'sidebar-label-collapsed': collapsed }"
        :aria-hidden="collapsed ? 'true' : 'false'"
      >{{ item.label }}</span>
    </router-link>
  </template>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from '@/components/icons/Icon.vue'
import { sanitizeSvg } from '@/utils/sanitize'
import type { NavItem } from './sidebarNav'

const props = defineProps<{
  items: NavItem[]
  /** 侧边栏收起时只显示图标，子项与文字隐藏。 */
  collapsed: boolean
}>()

const emit = defineEmits<{
  /** 任一菜单项被点击（用于关闭移动端抽屉、推进新手引导）。 */
  navigate: [path: string]
}>()

const route = useRoute()
const router = useRouter()

// Per-group expand/collapse overrides. A group with no entry follows the
// automatic behavior (expanded while the active route is one of its children);
// a chevron click records the user's choice, which wins over the automatic
// state so an active group can still be collapsed manually.
const groupExpandOverrides = ref<Map<string, boolean>>(new Map())

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(path + '/')
}

function isGroupActive(item: NavItem): boolean {
  if (!item.children) return false
  return item.children.some((child) => route.path === child.path)
}

function isGroupExpanded(item: NavItem): boolean {
  const override = groupExpandOverrides.value.get(item.path)
  if (override !== undefined) return override
  return isGroupActive(item)
}

function toggleGroup(item: NavItem) {
  groupExpandOverrides.value.set(item.path, !isGroupExpanded(item))
}

/**
 * 折叠分组的点击行为：
 * - 侧边栏收起时不做任何事（子项本来就不可见）。
 * - expandOnly 分组只切换展开状态。
 * - 其余分组（如 /admin/orders）跳转到自身路径并确保展开。
 */
function handleGroupClick(item: NavItem) {
  if (props.collapsed) return
  if (item.expandOnly) {
    toggleGroup(item)
    return
  }
  if (route.path !== item.path) {
    void router.push(item.path)
  }
  groupExpandOverrides.value.set(item.path, true)
}
</script>
