import { describe, it, expect, beforeEach } from 'vitest'
import { displayCurrencySymbol, setDisplayCurrencySymbol } from '../currencyDisplay'
import { formatCurrency } from '../format'

describe('formatCurrency', () => {
  beforeEach(() => {
    setDisplayCurrencySymbol('$')
  })

  it('默认使用美元符号并保留两位小数', () => {
    expect(formatCurrency(1.234)).toBe('$1.23')
    expect(formatCurrency(12)).toBe('$12.00')
  })

  it('使用后台配置的展示符号', () => {
    setDisplayCurrencySymbol('¥')
    expect(formatCurrency(99.5)).toBe('¥99.50')
  })

  it('空配置回退默认符号', () => {
    setDisplayCurrencySymbol('   ')
    expect(displayCurrencySymbol.value).toBe('$')
  })

  it('极小金额保留六位小数', () => {
    expect(formatCurrency(0.000123)).toBe('$0.000123')
  })

  it('负数把负号放在符号之前', () => {
    expect(formatCurrency(-3.5)).toBe('-$3.50')
  })

  it('空金额按 0 处理', () => {
    expect(formatCurrency(null)).toBe('$0.00')
    expect(formatCurrency(undefined)).toBe('$0.00')
    expect(formatCurrency(Number.NaN)).toBe('$0.00')
  })
})
