import { isMatched, type ViewItem } from '../order/orderView'

export type ItemFilter = 'all' | 'matched' | 'pending'

const normalize = (text: string) => text.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()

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
