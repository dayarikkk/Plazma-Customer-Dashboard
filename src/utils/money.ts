import type { OrderItem } from '../types/order'

const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const rublesWithKopecks = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 })

/** Копейки показываем, только если они есть: 131 786 ₽, но 10,50 ₽. */
export function formatMoney(kopecks: number): string {
  const format = kopecks % 100 === 0 ? rubles : rublesWithKopecks
  return `${format.format(kopecks / 100)}\u00a0₽`
}

/** Сумма строки или null, если цены ещё нет. Null нельзя превращать в ноль: это не бесплатный товар. */
export function lineTotal(item: Pick<OrderItem, 'quantity' | 'unitPriceKopecks'>): number | null {
  return item.unitPriceKopecks === null ? null : item.quantity * item.unitPriceKopecks
}

export function sumPriced(items: Pick<OrderItem, 'quantity' | 'unitPriceKopecks'>[]): {
  totalKopecks: number
  pricedCount: number
} {
  const totals = items.map(lineTotal).filter((total) => total !== null)
  return { totalKopecks: totals.reduce((sum, total) => sum + total, 0), pricedCount: totals.length }
}
