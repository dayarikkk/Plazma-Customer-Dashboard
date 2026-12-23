import { Check, CircleHelp, Clock } from 'lucide-react'
import { keepUnits } from '../../utils/keepUnits'
import { formatMoney } from '../../utils/money'
import { compareNames } from './compareNames'
import { isMatched, type ItemState, type ViewItem } from '../order/orderView'

export const UNKNOWN = 'Уточняется'

const offerPlaceholder: Record<Exclude<ItemState, 'matched'>, string> = {
  not_started: 'Подбор ещё не начали',
  pending: 'Подбираем товар у поставщиков. Предложение появится здесь',
  matched_no_data: 'Товар подобран. Его названия и цены в учебных данных нет',
}

export const moneyOrUnknown = (kopecks: number | null) =>
  kopecks === null ? (
    <span className="font-normal text-muted">{UNKNOWN}</span>
  ) : (
    formatMoney(kopecks)
  )

export const etaOrUnknown = (eta: string | null) =>
  eta ?? <span className="text-muted">{UNKNOWN}</span>

export function Offer({ item }: { item: ViewItem }) {
  if (item.supplierName) {
    return (
      <>
        <span className="block leading-snug font-medium break-words">
          {keepUnits(item.supplierName)}
        </span>
        <span className="mt-1 block text-sm text-muted">Артикул {item.supplierSku}</span>
        <Comparison clientName={item.clientName} supplierName={item.supplierName} />
      </>
    )
  }
  return (
    <span className={`block leading-snug ${item.state === 'pending' ? 'text-wait' : 'text-muted'}`}>
      {item.state !== 'matched' && offerPlaceholder[item.state]}
    </span>
  )
}

/** Что совпало в названиях, а на что стоит посмотреть. Ничего не распознали: ничего не показываем. */
function Comparison({ clientName, supplierName }: { clientName: string; supplierName: string }) {
  const { same, different, added, missing } = compareNames(clientName, supplierName)
  const doubts = [
    { label: 'Отличается', values: different },
    { label: 'В заявке не указано', values: added },
    { label: 'Нет в предложении', values: missing },
  ].filter(({ values }) => values.length > 0)

  return (
    <span className="mt-1.5 block space-y-1 text-sm leading-snug">
      {same.length > 0 && <span className="block text-done">Совпадает: {joinParams(same)}</span>}
      {doubts.map(({ label, values }) => (
        <span key={label} className="block font-medium text-wait">
          {label}: {joinParams(values)}
        </span>
      ))}
    </span>
  )
}

const joinParams = (values: string[]) =>
  values.map((value) => value.replaceAll(' ', '\u00a0')).join(', ')

export function QuestionToggle({
  item,
  pressed,
  onToggle,
}: {
  item: ViewItem
  pressed: boolean
  onToggle: (id: number) => void
}) {
  return (
    <span className="flex flex-wrap items-center gap-x-3">
      <button
        type="button"
        aria-pressed={pressed}
        aria-label={`Есть вопрос по позиции ${item.id}`}
        onClick={() => onToggle(item.id)}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-sm whitespace-nowrap transition-colors hover:bg-ground active:bg-line aria-pressed:border-wait-line aria-pressed:bg-wait-soft aria-pressed:text-wait"
      >
        <CircleHelp aria-hidden size={16} />
        Есть вопрос
      </button>
      {pressed && (
        <a
          href="#question"
          className="inline-flex min-h-10 items-center text-sm text-accent underline underline-offset-4 hover:text-accent-dark"
        >
          Открыть сообщение
        </a>
      )}
    </span>
  )
}

export function StateBadge({ item }: { item: ViewItem }) {
  const matched = isMatched(item)
  const Icon = matched ? Check : Clock
  const color = matched ? 'text-done' : item.state === 'pending' ? 'text-wait' : 'text-muted'
  return (
    <span className={`inline-flex items-start gap-1.5 text-sm leading-snug font-medium ${color}`}>
      <Icon aria-hidden size={16} className="mt-px shrink-0" />
      {matched ? 'Подобран' : 'Ожидает подбора'}
    </span>
  )
}
