<template>
  <AppLayout>
    <div class="mx-auto max-w-5xl space-y-6">
      <!-- 头部：当前客户端与接入参数 -->
      <section class="card p-5 sm:p-6">
        <div class="flex items-start gap-3">
          <div class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gray-100 p-2 text-gray-700 dark:bg-dark-700 dark:text-gray-200">
            <ConnectBrandIcon :name="active.id" size="lg" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-lg font-semibold text-gray-900 dark:text-white">{{ active.name }}</h1>
              <span class="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-dark-700 dark:text-gray-300">{{ t('connectGuide.title') }}</span>
            </div>
            <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{{ active.summary }}</p>
            <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <a
                class="inline-flex items-center gap-1 text-primary-600 hover:underline dark:text-primary-400"
                :href="active.docsUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('connectGuide.officialDocs') }}
                <Icon name="externalLink" size="xs" />
              </a>
              <a
                v-if="active.downloadUrl"
                class="inline-flex items-center gap-1 text-primary-600 hover:underline dark:text-primary-400"
                :href="active.downloadUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('connectGuide.download') }}
                <Icon name="externalLink" size="xs" />
              </a>
            </div>
          </div>
        </div>

        <div class="mt-5 grid gap-4 lg:grid-cols-2">
          <div>
            <label for="connect-endpoint" class="input-label">{{ t('connectGuide.endpoint') }}</label>
            <div class="flex flex-col gap-2 sm:flex-row">
              <input
                id="connect-endpoint"
                :value="origin"
                readonly
                class="input min-w-0 flex-1 font-mono text-sm"
              />
              <button type="button" class="btn btn-secondary shrink-0" :disabled="!origin" @click="copyToClipboard(origin)">
                {{ t('connectGuide.copy') }}
              </button>
            </div>
          </div>
          <div>
            <label for="connect-key" class="input-label">{{ t('connectGuide.apiKey') }}</label>
            <div class="flex flex-col gap-2 sm:flex-row">
              <input
                id="connect-key"
                v-model="keyInput"
                :placeholder="CONNECT_KEY_PLACEHOLDER"
                autocomplete="off"
                spellcheck="false"
                class="input min-w-0 flex-1 font-mono text-sm"
                @input="selectedKeyId = null"
              />
              <button type="button" class="btn btn-secondary shrink-0" :disabled="!apiKey" @click="copyToClipboard(apiKey)">
                {{ t('connectGuide.copy') }}
              </button>
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <Select
                v-model="selectedKeyId"
                :options="keyOptions"
                :placeholder="keysLoading ? t('connectGuide.loadingKeys') : t('connectGuide.pickKey')"
                :disabled="keysLoading"
                class="w-full sm:w-64"
              />
              <router-link to="/keys" class="text-xs text-primary-600 hover:underline dark:text-primary-400">
                {{ t('connectGuide.manageKeys') }}
              </router-link>
            </div>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">{{ t('connectGuide.apiKeyHint') }}</p>
          </div>
        </div>
      </section>

      <!-- 接入步骤（桌面客户端 / 一键导入） -->
      <section v-if="active.steps.length || active.importKind" class="card p-5 sm:p-6">
        <h2 class="text-base font-semibold text-gray-900 dark:text-white">{{ t('connectGuide.steps') }}</h2>
        <ol v-if="active.steps.length" class="mt-3 list-decimal space-y-2 pl-5 text-sm text-gray-600 dark:text-gray-300">
          <li v-for="(step, index) in active.steps" :key="index">{{ step }}</li>
        </ol>
        <button v-if="active.importKind" type="button" class="btn btn-primary mt-4" @click="importToClient">
          <Icon :name="active.importKind === 'ccswitch' ? 'link' : 'download'" size="sm" class="mr-2" />
          {{ active.importKind === 'ccswitch' ? t('connectGuide.importCcSwitch') : t('connectGuide.importMagpie') }}
        </button>
      </section>

      <!-- 安装 -->
      <section v-if="active.install.length" class="card p-5 sm:p-6">
        <h2 class="text-base font-semibold text-gray-900 dark:text-white">{{ t('connectGuide.install') }}</h2>
        <div class="mt-3">
          <CodeSnippetGroup :tabs="active.install" />
        </div>
      </section>

      <!-- 配置 -->
      <section class="card p-5 sm:p-6">
        <h2 class="text-base font-semibold text-gray-900 dark:text-white">{{ t('connectGuide.configure') }}</h2>
        <div class="mt-3">
          <CodeSnippetGroup :tabs="active.manual" />
        </div>
      </section>

      <!-- 启动 -->
      <section v-if="active.launch" class="card p-5 sm:p-6">
        <h2 class="text-base font-semibold text-gray-900 dark:text-white">{{ t('connectGuide.launch') }}</h2>
        <div class="mt-3">
          <CodeSnippetGroup :tabs="[active.launch]" />
        </div>
      </section>

      <!-- 注意事项 -->
      <section v-if="active.notes.length" class="card p-5 sm:p-6">
        <h2 class="text-base font-semibold text-gray-900 dark:text-white">{{ t('connectGuide.notes') }}</h2>
        <ul class="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300">
          <li v-for="(note, index) in active.notes" :key="index" class="flex gap-2">
            <Icon name="infoCircle" size="sm" class="mt-0.5 flex-shrink-0 text-gray-400" />
            <span>{{ note }}</span>
          </li>
        </ul>
      </section>

      <!-- 其他客户端 -->
      <section class="card p-5 sm:p-6">
        <h2 class="text-base font-semibold text-gray-900 dark:text-white">{{ t('connectGuide.otherClients') }}</h2>
        <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <router-link
            v-for="guide in otherGuides"
            :key="guide.id"
            :to="`/connect/${guide.id}`"
            class="flex items-start gap-3 rounded-xl border border-gray-200 p-3 transition-colors hover:border-primary-300 hover:bg-primary-50/40 dark:border-dark-700 dark:hover:border-primary-700 dark:hover:bg-primary-900/10"
          >
            <span class="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100 p-1.5 text-gray-700 dark:bg-dark-700 dark:text-gray-200">
              <ConnectBrandIcon :name="guide.id" size="sm" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-medium text-gray-900 dark:text-white">{{ guide.name }}</span>
              <span class="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{{ guide.summary }}</span>
            </span>
          </router-link>
        </div>
      </section>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { keysAPI } from '@/api/keys'
import Select from '@/components/common/Select.vue'
import ConnectBrandIcon from '@/components/connect/ConnectBrandIcon.vue'
import CodeSnippetGroup from '@/components/connect/CodeSnippetGroup.vue'
import Icon from '@/components/icons/Icon.vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { useClipboard } from '@/composables/useClipboard'
import {
  buildConnectGuides,
  CONNECT_KEY_PLACEHOLDER,
  isConnectAgentId,
  resolveConnectOrigin,
  type ConnectAgentId,
} from '@/data/connectGuides'
import { useAppStore } from '@/stores/app'
import type { ApiKey } from '@/types'
import { buildCcSwitchImportDeeplink, CC_SWITCH_USAGE_SCRIPT } from '@/utils/ccswitchImport'
import { buildMagpieImportDeeplink } from '@/utils/magpieImport'
import { maskApiKey } from '@/utils/maskApiKey'

/** 直接访问 /connect 时的默认客户端（magpie 不受公开设置开关限制）。 */
const DEFAULT_AGENT: ConnectAgentId = 'magpie'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const { copyToClipboard } = useClipboard()

const apiKeys = ref<ApiKey[]>([])
const keysLoading = ref(false)
const selectedKeyId = ref<string | number | null>(null)
const keyInput = ref('')

const origin = computed(() => resolveConnectOrigin(appStore.apiBaseUrl || ''))
const siteName = computed(() => appStore.siteName)
const apiKey = computed(() => keyInput.value.trim())

const keyOptions = computed(() =>
  apiKeys.value.map((item) => ({ value: item.id, label: `${item.name} · ${maskApiKey(item.key)}` })),
)

const agentId = computed<ConnectAgentId>(() => {
  const raw = String(route.params.agent ?? '')
  return isConnectAgentId(raw) ? raw : DEFAULT_AGENT
})

const guides = computed(() =>
  buildConnectGuides(locale.value, {
    origin: origin.value,
    apiKey: apiKey.value,
    siteName: siteName.value,
  }),
)

const active = computed(() => guides.value.find((guide) => guide.id === agentId.value) ?? guides.value[0])
const otherGuides = computed(() => guides.value.filter((guide) => guide.id !== active.value.id))

// 选中已有密钥时把明文填进输入框，配置片段随之更新；手动编辑输入框则取消下拉选择。
watch(selectedKeyId, (id) => {
  if (id === null) return
  const picked = apiKeys.value.find((item) => String(item.id) === String(id))
  if (picked) keyInput.value = picked.key
})

async function loadKeys() {
  keysLoading.value = true
  try {
    const response = await keysAPI.list(1, 100, { status: 'active' })
    apiKeys.value = response.items ?? []
    // 默认选中第一个可用密钥，页面上的片段可以直接复制使用
    if (!keyInput.value && apiKeys.value.length > 0) {
      selectedKeyId.value = apiKeys.value[0].id
    }
  } catch {
    appStore.showError(t('connectGuide.loadKeysFailed'))
  } finally {
    keysLoading.value = false
  }
}

/** 打开 ccswitch:// 或 magpie:// 深链；仍停留在本页说明协议处理程序没有接管。 */
function openDeeplink(deeplink: string, failMessage: string) {
  try {
    window.open(deeplink, '_self')
    window.setTimeout(() => {
      if (document.hasFocus()) appStore.showError(failMessage)
    }, 100)
  } catch {
    appStore.showError(failMessage)
  }
}

function importToClient() {
  if (!apiKey.value) {
    appStore.showError(t('connectGuide.importNoKey'))
    return
  }
  if (active.value.importKind === 'ccswitch') {
    const deeplink = buildCcSwitchImportDeeplink({
      baseUrl: origin.value,
      platform: 'anthropic',
      clientType: 'claude',
      providerName: siteName.value,
      apiKey: apiKey.value,
      usageScript: CC_SWITCH_USAGE_SCRIPT,
    })
    openDeeplink(deeplink, t('connectGuide.importCcSwitchFailed'))
    return
  }
  if (active.value.importKind === 'magpie') {
    const deeplink = buildMagpieImportDeeplink({
      baseUrl: origin.value,
      providerName: siteName.value,
      apiKey: apiKey.value,
    })
    if (!deeplink) {
      appStore.showError(t('connectGuide.magpieImportUnavailable'))
      return
    }
    openDeeplink(deeplink, t('connectGuide.importMagpieFailed'))
  }
}

onMounted(() => {
  const raw = String(route.params.agent ?? '')
  if (raw && !isConnectAgentId(raw)) {
    void router.replace(`/connect/${DEFAULT_AGENT}`)
  }
  void loadKeys()
})

// 侧边栏或卡片切换客户端时滚动回页面顶部，避免停在上一页的滚动位置。
watch(agentId, () => {
  if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
})
</script>
