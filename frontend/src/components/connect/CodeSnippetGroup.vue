<template>
  <div>
    <!-- 多平台/多文件时用标签切换，只有一项时直接展示代码块 -->
    <div v-if="tabs.length > 1" class="mb-2 flex flex-wrap gap-1.5" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="tab.id === activeId"
        class="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
        :class="tab.id === activeId
          ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
          : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-dark-700'"
        @click="activeId = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="relative rounded-lg border border-gray-200 bg-gray-50 dark:border-dark-700 dark:bg-dark-900">
      <pre class="overflow-x-auto p-3 pr-11 text-xs leading-relaxed text-gray-800 dark:text-gray-200"><code>{{ activeCode }}</code></pre>
      <button
        type="button"
        class="absolute right-2 top-2 rounded-md p-1.5 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-dark-700 dark:hover:text-gray-200"
        :title="t('connectGuide.copy')"
        :aria-label="t('connectGuide.copy')"
        @click="copy"
      >
        <Icon :name="copied ? 'check' : 'copy'" size="sm" />
      </button>
    </div>

    <p v-if="activeHint" class="mt-2 text-xs text-gray-500 dark:text-gray-400">{{ activeHint }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import { useClipboard } from '@/composables/useClipboard'
import type { ConnectSnippet } from '@/data/connectGuides'

const props = defineProps<{ tabs: ConnectSnippet[] }>()

const { t } = useI18n()
const { copied, copyToClipboard } = useClipboard()

const activeId = ref(props.tabs[0]?.id ?? '')

// 客户端切换后 tabs 会被替换，回落到第一个标签，避免停在已不存在的项上。
watch(
  () => props.tabs.map((tab) => tab.id).join(','),
  () => {
    if (!props.tabs.some((tab) => tab.id === activeId.value)) {
      activeId.value = props.tabs[0]?.id ?? ''
    }
  },
)

const activeTab = computed(() => props.tabs.find((tab) => tab.id === activeId.value) ?? props.tabs[0])
const activeCode = computed(() => activeTab.value?.code ?? '')
const activeHint = computed(() => activeTab.value?.hint ?? '')

function copy() {
  void copyToClipboard(activeCode.value)
}
</script>
