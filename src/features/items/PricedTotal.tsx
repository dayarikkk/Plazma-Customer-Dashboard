import { formatMoney } from '../../utils/money'
import { plural } from '../../utils/plural'
import type { OrderView } from '../order/orderView'

/** Итог по всей заявке. От поиска и фильтра не зависит. */
export function PricedTotal({ view }: { view: OrderView }) {
  const unpriced = view.totalCount - view.pricedCount
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t-2 border-ink px-5 py-5 sm:px-7">
      <p>
        <span className="font-medium">
          {view.pricedCount > 0
            ? `Предварительно за ${view.pricedCount} ${plural(view.pricedCount, 'позицию', 'позиции', 'позиций')} с ценой`
            : 'Предварительная стоимость'}
        </span>
        {unpriced > 0 && (
          <span className="block text-sm text-muted">
            {unpriced} {plural(unpriced, 'позиция', 'позиции', 'позиций')} без цены, в сумму не{' '}
            {plural(unpriced, 'входит', 'входят', 'входят')}
          </span>
        )}
      </p>
      <p className="text-2xl font-semibold tabular-nums">
        {view.pricedCount > 0 ? formatMoney(view.totalKopecks) : 'Уточняется'}
      </p>
    </div>
  )
}
