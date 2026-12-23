import type { ItemState, OrderView } from '../order/orderView'

const segmentStyle: Record<ItemState, string> = {
  matched: 'bg-accent',
  matched_no_data: 'bg-accent',
  pending: 'hatched',
  not_started: 'bg-line',
}

/** Один сегмент равен одной позиции: видно не только сколько подобрано, но и какая ещё в работе. */
export function MatchingProgress({ view }: { view: OrderView }) {
  const label = `Подобрано ${view.matchedCount} из ${view.totalCount}`
  return (
    <div className="mt-2 max-w-md">
      <p className="text-muted">{label}</p>
      <div
        role="progressbar"
        aria-label="Прогресс подбора"
        aria-valuemin={0}
        aria-valuemax={view.totalCount}
        aria-valuenow={view.matchedCount}
        aria-valuetext={label}
        className="mt-2 flex gap-1"
      >
        {view.items.map((item) => (
          <span
            key={item.id}
            title={`Позиция ${item.id}: ${item.clientName}`}
            className={`h-2.5 flex-1 rounded-[2px] ${segmentStyle[item.state]}`}
          />
        ))}
      </div>
    </div>
  )
}
