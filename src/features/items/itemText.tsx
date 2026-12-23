import { Check, Clock } from 'lucide-react'
import { formatMoney } from '../../utils/money'
import { isMatched, type ItemState, type ViewItem } from '../order/orderView'

export const UNKNOWN = 'Уточняется'

/** Не даёт числу оторваться от единицы измерения при переносе: «2 м», «3000 мм». */
export const keepUnits = (name: string) => name.replace(/(\d) (?=мм?(?:$|[\s,]))/g, '$1\u00a0')

const offerPlaceholder: Record<Exclude<ItemState, 'matched'>, string> = {
  not_started: 'Подбор ещё не начали',
  pending: 'Подбираем товар у поставщиков. Предложение появится здесь',
  matched_no_data: 'Товар подобран. Его названия и цены в учебных данных нет',
}

export const moneyOrUnknown = (kopecks: number | null) =>
  kopecks === null ? <span className="font-normal text-muted">{UNKNOWN}</span> : formatMoney(kopecks)

export const etaOrUnknown = (eta: string | null) => eta ?? <span className="text-muted">{UNKNOWN}</span>

export function Offer({ item }: { item: ViewItem }) {
  if (item.supplierName) {
    return (
      <>
        <span className="block leading-snug font-medium break-words">{keepUnits(item.supplierName)}</span>
        <span className="mt-1 block text-sm text-muted">Артикул {item.supplierSku}</span>
      </>
    )
  }
  return (
    <span className={`block leading-snug ${item.state === 'pending' ? 'text-wait' : 'text-muted'}`}>
      {item.state !== 'matched' && offerPlaceholder[item.state]}
    </span>
  )
}

export function StateBadge({ item }: { item: ViewItem }) {
  const matched = isMatched(item)
  const Icon = matched ? Check : Clock
  const color = matched ? 'text-done' : item.state === 'pending' ? 'text-wait' : 'text-muted'
  return (
    <span
      className={`inline-flex items-start gap-1.5 text-sm leading-snug font-medium ${color}`}
    >
      <Icon aria-hidden size={16} className="mt-px shrink-0" />
      {matched ? 'Подобран' : 'Ожидает подбора'}
    </span>
  )
}
