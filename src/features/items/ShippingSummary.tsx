import { formatMoney } from '../../utils/money'
import { plural } from '../../utils/plural'
import type { ShippingGroup } from './filterItems'

interface Props {
  groups: ShippingGroup[]
  /** undefined: выбраны все сроки, null: неизвестный срок */
  selected: string | null | undefined
  onSelect: (eta: string | null | undefined) => void
}

/** Сроки отгрузки одним взглядом. Нажатие оставляет в списке одну группу, повторное возвращает все. */
export function ShippingSummary({ groups, selected, onSelect }: Props) {
  return (
    <div className="border-t border-line px-5 py-4 sm:px-7">
      <h3 id="shipping-title" className="text-sm text-muted">
        Когда отгрузим
      </h3>
      <div role="group" aria-labelledby="shipping-title" className="mt-2 grid gap-2 sm:grid-cols-3">
        {groups.map(({ eta, count, totalKopecks }) => (
          <button
            key={eta}
            type="button"
            aria-pressed={selected === eta}
            onClick={() => onSelect(selected === eta ? undefined : eta)}
            className="rounded-md border border-line px-3.5 py-2.5 text-left leading-snug transition-colors hover:bg-ground active:bg-line aria-pressed:border-accent aria-pressed:bg-accent-soft"
          >
            <span className="block font-medium">{eta ?? 'Срок уточняется'}</span>
            <span className="mt-0.5 block text-sm text-muted tabular-nums">
              {count} {plural(count, 'позиция', 'позиции', 'позиций')}
              {totalKopecks === null ? ' без цены' : ` на ${formatMoney(totalKopecks)}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
