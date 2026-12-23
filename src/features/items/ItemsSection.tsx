import { Search } from 'lucide-react'
import { useState } from 'react'
import { useMediaQuery } from '../../utils/useMediaQuery'
import type { OrderView } from '../order/orderView'
import { filterItems, groupByShipping, matchesFilter, type ItemFilter } from './filterItems'
import { ItemCards } from './ItemCards'
import { ItemsTable } from './ItemsTable'
import { MatchingProgress } from './MatchingProgress'
import { PricedTotal } from './PricedTotal'
import { ShippingSummary } from './ShippingSummary'

const filters: { id: ItemFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'matched', label: 'Подобраны' },
  { id: 'pending', label: 'Ожидают' },
]

interface Props {
  view: OrderView
  questionIds: number[]
  onToggleQuestion?: (id: number) => void
}

export function ItemsSection({ view, questionIds, onToggleQuestion }: Props) {
  const [filter, setFilter] = useState<ItemFilter>('all')
  const [query, setQuery] = useState('')
  // undefined: любой срок, null: срок неизвестен
  const [eta, setEta] = useState<string | null | undefined>()
  const isWide = useMediaQuery('(min-width: 1024px)')
  const shipping = groupByShipping(view.items)
  const visible = filterItems(view.items, filter, query).filter(
    (item) => eta === undefined || item.shippingEta === eta,
  )

  function reset() {
    setFilter('all')
    setQuery('')
    setEta(undefined)
  }

  return (
    <section id="items" aria-labelledby="items-title" className="min-w-0 rounded-xl border border-line bg-white">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <h2 id="items-title" className="text-xl font-semibold">
            Товары в заявке
          </h2>
          <MatchingProgress view={view} />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
          <div role="group" aria-label="Фильтр по подбору" className="flex rounded-md border border-line p-0.5">
            {filters.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className="min-h-10 flex-1 rounded px-1.5 sm:px-3 whitespace-nowrap transition-colors hover:bg-ground active:bg-line aria-pressed:bg-accent-soft aria-pressed:font-medium aria-pressed:text-accent-dark"
              >
                {label} <span className="tabular-nums">{view.items.filter((item) => matchesFilter(item, id)).length}</span>
              </button>
            ))}
          </div>
          <label className="relative block min-w-0 flex-1 lg:w-60">
            <span className="sr-only">Поиск по товарам</span>
            <Search aria-hidden size={18} className="pointer-events-none absolute top-3.5 left-3 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Найти товар"
              className="h-[46px] w-full rounded-md border border-line bg-white pr-3 pl-10 placeholder:text-muted"
            />
          </label>
        </div>
      </div>

      {shipping.length > 1 && <ShippingSummary groups={shipping} selected={eta} onSelect={setEta} />}

      <p role="status" className="sr-only">
        Показано позиций: {visible.length}
      </p>
      {visible.length === 0 ? (
        <div className="border-t border-line px-5 py-10 text-center">
          <p>По этим условиям ничего не нашлось.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-2 min-h-11 rounded-md px-4 text-accent transition-colors hover:bg-accent-soft active:bg-line"
          >
            Показать все товары
          </button>
        </div>
      ) : isWide ? (
        <ItemsTable items={visible} questionIds={questionIds} onToggleQuestion={onToggleQuestion} />
      ) : (
        <ItemCards items={visible} questionIds={questionIds} onToggleQuestion={onToggleQuestion} />
      )}
      <PricedTotal view={view} />
    </section>
  )
}
