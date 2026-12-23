import type { OrderView } from '../order/orderView'

/** Итог по всей заявке. От поиска и фильтров не зависит. */
export function PricedTotal({ view: { total } }: { view: OrderView }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t-2 border-ink px-5 py-5 sm:px-7">
      <p>
        <span className="font-medium">{total.title}</span>
        <span className="block text-sm text-muted">{total.footerNote}</span>
      </p>
      <p className="text-2xl font-semibold tabular-nums">{total.value}</p>
    </div>
  )
}
