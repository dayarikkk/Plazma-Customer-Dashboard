import { keepUnits } from '../../utils/keepUnits'
import { lineTotal } from '../../utils/money'
import type { ViewItem } from '../order/orderView'
import { etaOrUnknown, moneyOrUnknown, Offer, QuestionToggle, StateBadge } from './itemText'

interface Props {
  items: ViewItem[]
  questionIds: number[]
  /** Есть только на этапе согласования. */
  onToggleQuestion?: (id: number) => void
}

export function ItemCards({ items, questionIds, onToggleQuestion }: Props) {
  return (
    <ul>
      {items.map((item) => (
        <li
          key={item.id}
          data-testid="item"
          data-state={item.state}
          className={`border-t border-line px-5 py-5 sm:px-7 ${item.state === 'pending' ? 'bg-wait-soft/50' : ''}`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted">Позиция {item.id}</span>
            <StateBadge item={item} />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 sm:gap-6">
            <div className="min-w-0">
              <p className="text-sm text-muted">Вы запросили</p>
              <p className="mt-0.5 leading-snug break-words">{keepUnits(item.clientName)}</p>
            </div>
            <div
              className={`min-w-0 border-l-2 pl-3 ${item.state === 'pending' ? 'border-wait-line' : 'border-accent'}`}
            >
              <p className="text-sm text-muted">Мы предлагаем</p>
              <div className="mt-0.5">
                <Offer item={item} />
              </div>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-[auto_1fr_auto] gap-x-5 gap-y-3 sm:grid-cols-[auto_auto_auto_1fr] sm:gap-x-10">
            <div>
              <dt className="text-sm text-muted">Кол-во</dt>
              <dd className="tabular-nums">
                {item.quantity} {item.unit}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Цена</dt>
              <dd className="tabular-nums">{moneyOrUnknown(item.unitPriceKopecks)}</dd>
            </div>
            <div className="text-right sm:text-left">
              <dt className="text-sm text-muted">Сумма</dt>
              <dd className="font-semibold tabular-nums">{moneyOrUnknown(lineTotal(item))}</dd>
            </div>
            <div className="col-span-3 sm:col-span-1">
              <dt className="text-sm text-muted">Отгрузка</dt>
              <dd>{etaOrUnknown(item.shippingEta)}</dd>
            </div>
          </dl>
          {onToggleQuestion && item.state === 'matched' && (
            <div className="mt-3">
              <QuestionToggle
                item={item}
                pressed={questionIds.includes(item.id)}
                onToggle={onToggleQuestion}
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
