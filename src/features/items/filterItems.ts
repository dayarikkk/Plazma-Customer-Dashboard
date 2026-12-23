import { lineTotal } from '../../utils/money'
import { isMatched, type ViewItem } from '../order/orderView'

export type ItemFilter = 'all' | 'matched' | 'pending'

/** Приводит к одному виду регистр, «ё» и диаметр: «Ду 160», «ду160» и «DN160» для поиска одно и то же. */
const normalize = (text: string) =>
  text
    .toLocaleLowerCase('ru')
    .replaceAll('ё', 'е')
    .replace(/(?:ду|dn)\s*(?=\d)/g, 'dn')
    .trim()

export function matchesFilter(item: ViewItem, filter: ItemFilter): boolean {
  return filter === 'all' || isMatched(item) === (filter === 'matched')
}

/** Ищет каждое слово запроса и в названии из заявки, и в предложении поставщика, и в артикуле. */
export function filterItems(items: ViewItem[], filter: ItemFilter, query: string): ViewItem[] {
  const words = normalize(query).split(/\s+/)
  return items.filter((item) => {
    const text = normalize([item.clientName, item.supplierName, item.supplierSku].join(' '))
    return matchesFilter(item, filter) && words.every((word) => text.includes(word))
  })
}

export interface ShippingGroup {
  /** null: срок ещё неизвестен */
  eta: string | null
  count: number
  totalKopecks: number | null
}

/** Группы по сроку отгрузки, неизвестный срок в конце. */
export function groupByShipping(items: ViewItem[]): ShippingGroup[] {
  const groups = new Map<string | null, ShippingGroup>()
  for (const item of items) {
    const group = groups.get(item.shippingEta) ?? { eta: item.shippingEta, count: 0, totalKopecks: null }
    const total = lineTotal(item)
    group.count += 1
    if (total !== null) group.totalKopecks = (group.totalKopecks ?? 0) + total
    groups.set(item.shippingEta, group)
  }
  return [...groups.values()].sort((a, b) => Number(a.eta === null) - Number(b.eta === null))
}
