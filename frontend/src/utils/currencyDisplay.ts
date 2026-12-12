import { ref } from 'vue'

/** 余额、额度、消费额等以美元记账的金额默认展示的货币符号。 */
export const DEFAULT_DISPLAY_CURRENCY_SYMBOL = '$'

/**
 * 记账金额的展示货币符号，由后台「站点设置 → 展示货币符号」配置。
 * 只影响展示，不做任何汇率换算。
 */
export const displayCurrencySymbol = ref<string>(DEFAULT_DISPLAY_CURRENCY_SYMBOL)

/**
 * 应用公开设置里的展示货币符号；空值回退默认符号。
 */
export function setDisplayCurrencySymbol(value?: string | null): void {
  displayCurrencySymbol.value = String(value ?? '').trim() || DEFAULT_DISPLAY_CURRENCY_SYMBOL
}
