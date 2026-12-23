import type { Order, OrderItem } from '../../types/order'
import { sumPriced } from '../../utils/money'
import { plural } from '../../utils/plural'
import type { PaymentStatus, ProcessingStage, Scenario } from './scenarios'

/**
 * not_started: подбор ещё не начинали; pending: ищем, предложения пока нет;
 * matched_no_data: условный сценарий, где товар найден, а его названия и цены в учебных данных нет.
 */
export type ItemState = 'not_started' | 'pending' | 'matched' | 'matched_no_data'
export type ViewItem = OrderItem & { state: ItemState }

export const isMatched = ({ state }: ViewItem) => state === 'matched' || state === 'matched_no_data'

/** partial: этап пройден для части позиций, остальные ещё в работе. */
export type StageState = 'done' | 'partial' | 'current' | 'upcoming'
export interface StageView {
  id: ProcessingStage
  title: string
  state: StageState
  note: string
}

export interface OrderView {
  scenario: Scenario
  items: ViewItem[]
  totalCount: number
  matchedCount: number
  pricedCount: number
  totalKopecks: number
  stages: StageView[]
  status: { title: string; description: string; next: string }
  action: { required: boolean; text: string; canApprove: boolean }
  payment: { status: PaymentStatus; title: string; description: string }
  invoice: { available: true } | { available: false; reason: string }
  totalNote: string
}

const stageOrder: ProcessingStage[] = ['received', 'matching', 'approval', 'invoiced']
const stageTitles: Record<ProcessingStage, string> = {
  received: 'Заявка получена',
  matching: 'Подбираем товары',
  approval: 'Согласовываем предложение',
  invoiced: 'Счёт подготовлен',
}

const positions = (count: number) => `${count} ${plural(count, 'позиция', 'позиции', 'позиций')}`
const positionsGenitive = (count: number) => `${count} ${plural(count, 'позиции', 'позиций', 'позиций')}`

/** Единственное место, где из данных и сценария получается всё, что видит покупатель. */
export function buildOrderView(order: Order, scenario: Scenario): OrderView {
  const items = order.items.map((item) => toViewItem(item, scenario))
  const matchedCount = items.filter(isMatched).length
  const { totalKopecks, pricedCount } = sumPriced(items)
  const base = { matched: matchedCount, priced: pricedCount, total: items.length, items }

  return {
    scenario,
    items,
    totalCount: items.length,
    matchedCount,
    pricedCount,
    totalKopecks,
    stages: buildStages(scenario, base),
    status: describeStatus(scenario, base),
    action: describeAction(scenario, base),
    payment: describePayment(scenario.payment),
    invoice: describeInvoice(scenario),
    totalNote: describeTotal(scenario, base),
  }
}

interface Counts {
  matched: number
  priced: number
  total: number
  items: ViewItem[]
}

function toViewItem(item: OrderItem, { matching }: Scenario): ViewItem {
  if (matching === 'none') {
    return {
      ...item,
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      state: 'not_started',
    }
  }
  if (item.status === 'matched') return { ...item, state: 'matched' }
  return { ...item, state: matching === 'complete' ? 'matched_no_data' : 'pending' }
}

function buildStages(scenario: Scenario, counts: Counts): StageView[] {
  const current = stageOrder.indexOf(scenario.stage)
  const progress = `Подобрано ${counts.matched} из ${counts.total}`

  return stageOrder.map((id, index) => {
    let state: StageState = index < current ? 'done' : index === current ? 'current' : 'upcoming'
    // Счёт готов: это последний этап, ждать внутри него нечего.
    if (id === 'invoiced' && state === 'current') state = 'done'
    if (id === 'matching' && state === 'done' && counts.matched < counts.total) state = 'partial'

    const notes: Record<ProcessingStage, string> = {
      received: `${positions(counts.total)} в работе`,
      matching: state === 'upcoming' ? 'Следующий этап' : progress,
      approval:
        state === 'current'
          ? 'Ждём вашего решения'
          : state === 'done'
            ? 'Предложение согласовано'
            : 'Вы проверите товары и цены',
      invoiced:
        state === 'done' ? `Счёт на ${positions(counts.priced)}` : 'После согласования предложения',
    }
    return { id, title: stageTitles[id], state, note: notes[id] }
  })
}

/** «позицию 10 «Тройник…»» либо «3 позиции», если ожидающих несколько. */
function pendingLabel(items: ViewItem[]): string {
  const pending = items.filter((item) => item.state === 'pending')
  const [only] = pending
  return pending.length === 1 && only
    ? `позицию ${only.id} «${only.clientName}»`
    : positions(pending.length)
}

function describeStatus(scenario: Scenario, counts: Counts): OrderView['status'] {
  switch (scenario.id) {
    case 'received':
      return {
        title: 'Заявка получена',
        description: `Все ${positions(counts.total)} у нас в работе. Скоро начнём подбирать товары поставщиков.`,
        next: 'Подберём товары и покажем по каждой позиции предложение, цену и срок отгрузки.',
      }
    case 'matching':
      return {
        title: 'Подбираем товары',
        description: `Нашли предложения для ${positionsGenitive(counts.matched)} из ${counts.total}. Ещё ищем ${pendingLabel(counts.items)}.`,
        next: 'Попросим вас проверить предложение и согласовать его.',
      }
    case 'approval':
      return {
        title: 'Предложение ждёт вашего согласования',
        description: `Подобрали ${positions(counts.matched)} из ${counts.total}. Их можно согласовать сейчас, не дожидаясь остального: ${pendingLabel(counts.items)} подберём отдельно.`,
        next: `Выставим счёт на ${positions(counts.priced)}.`,
      }
    case 'invoiced':
      return {
        title: 'Счёт готов',
        description: `Счёт выставлен на ${positions(counts.priced)} из ${counts.total}. Продолжаем искать ${pendingLabel(counts.items)}, в счёт она не входит.`,
        next: 'После оплаты начнётся отсчёт срока отгрузки. Он указан у каждой позиции.',
      }
    case 'paid':
      return {
        title: 'Счёт оплачен, готовим отгрузку',
        description: `Оплата за ${positions(counts.priced)} получена. Продолжаем искать ${pendingLabel(counts.items)}.`,
        next: 'Отгрузим оплаченные товары в сроки, указанные у позиций. По недостающей пришлём отдельное предложение.',
      }
    case 'complete':
      return {
        title: 'Все товары подобраны',
        description: `Подобрали все ${positions(counts.total)}. Условный сценарий: в учебных данных нет товара и цены для позиции 10, поэтому мы их не показываем.`,
        next: 'После согласования полного предложения выставим счёт.',
      }
  }
}

function describeAction(scenario: Scenario, counts: Counts): OrderView['action'] {
  switch (scenario.id) {
    case 'received':
    case 'matching':
      return { required: false, text: 'Сейчас от вас ничего не требуется', canApprove: false }
    case 'approval':
      return {
        required: true,
        text: `Проверьте товары, цены и сроки, затем согласуйте ${positions(counts.priced)}`,
        canApprove: true,
      }
    case 'invoiced':
      return {
        required: true,
        text: 'Скачайте счёт, проверьте его и оплатите. В демо платить не нужно, счёт учебный',
        canApprove: false,
      }
    case 'paid':
      return { required: false, text: 'Сейчас от вас ничего не требуется', canApprove: false }
    case 'complete':
      return {
        required: true,
        text: 'Проверьте полное предложение. В демо согласовать его нельзя: цена позиции 10 неизвестна',
        canApprove: false,
      }
  }
}

function describePayment(status: PaymentStatus): OrderView['payment'] {
  switch (status) {
    case 'not_issued':
      return { status, title: 'Счёт ещё не выставлен', description: 'Платить пока не нужно.' }
    case 'awaiting':
      return { status, title: 'Ожидает оплаты', description: 'Оплату по счёту ещё не получили.' }
    case 'paid':
      return { status, title: 'Оплачено', description: 'Счёт оплачен полностью.' }
  }
}

function describeInvoice(scenario: Scenario): OrderView['invoice'] {
  if (scenario.stage === 'invoiced') return { available: true }
  const reasons: Record<Exclude<ProcessingStage, 'invoiced'>, string> = {
    received: 'Счёт появится после подбора товаров и согласования предложения.',
    matching: 'Счёт появится, когда вы согласуете подобранные товары.',
    approval: 'Счёт появится сразу после согласования предложения.',
  }
  return { available: false, reason: reasons[scenario.stage] }
}

function describeTotal(scenario: Scenario, counts: Counts): string {
  if (counts.priced === 0) return 'Стоимость появится, когда подберём первые товары.'
  if (scenario.matching === 'complete') {
    return `Это сумма ${positionsGenitive(counts.priced)} с известной ценой, а не полный итог: цены позиции 10 в учебных данных нет.`
  }
  return `Это сумма ${positionsGenitive(counts.priced)} с ценой. Когда подберём ${pendingLabel(counts.items)}, общая стоимость заявки изменится.`
}
