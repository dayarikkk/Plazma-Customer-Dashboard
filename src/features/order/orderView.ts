import type { Order, OrderItem } from '../../types/order'
import { keepUnits } from '../../utils/keepUnits'
import { formatMoney, sumPriced } from '../../utils/money'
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
  /** kind определяет кнопку: согласовать, скачать счёт или никакой. */
  action: { kind: 'none' | 'approve' | 'download'; text: string }
  payment: { status: PaymentStatus; title: string; description: string }
  invoice: { available: true } | { available: false; reason: string }
  /** note стоит рядом с главной суммой, footerNote под списком товаров. */
  total: { title: string; value: string; note: string; footerNote: string }
}

const stageOrder: ProcessingStage[] = ['received', 'matching', 'approval', 'invoiced']

// Неразрывные пробелы, чтобы число не отрывалось от слова.
const positions = (count: number) => `${count}\u00a0${plural(count, 'позиция', 'позиции', 'позиций')}`
const positionsGenitive = (count: number) =>
  `${count}\u00a0${plural(count, 'позиции', 'позиций', 'позиций')}`
const outOf = (part: number, total: number) => `${part}\u00a0из\u00a0${total}`

/** Единственное место, где из данных и сценария получается всё, что видит покупатель. */
export function buildOrderView(order: Order, scenario: Scenario): OrderView {
  const items = order.items.map((item) => toViewItem(item, scenario))
  const { totalKopecks, pricedCount } = sumPriced(items)
  const facts: Facts = {
    total: items.length,
    matched: items.filter(isMatched).length,
    priced: pricedCount,
    totalKopecks,
    pending: nameItems(items.filter((item) => item.state === 'pending')),
    unpriced: nameItems(items.filter((item) => item.unitPriceKopecks === null)),
  }

  return {
    scenario,
    items,
    totalCount: facts.total,
    matchedCount: facts.matched,
    pricedCount,
    totalKopecks,
    stages: buildStages(scenario, facts),
    status: describeStatus(scenario, facts),
    action: describeAction(scenario, facts),
    payment: describePayment(scenario.payment),
    invoice: describeInvoice(scenario),
    total: describeTotal(scenario, facts),
  }
}

interface Facts {
  total: number
  matched: number
  priced: number
  totalKopecks: number
  /** Как назвать позиции, которые ещё ищут, или null, если таких нет. */
  pending: string | null
  /** То же для позиций без цены. */
  unpriced: string | null
}

/** «позиция 10 «Тройник…»», если она одна, иначе «3 позиции». */
function nameItems(items: ViewItem[]): string | null {
  const [first, second] = items
  if (!first) return null
  return second ? positions(items.length) : `позиция\u00a0${first.id} «${keepUnits(first.clientName)}»`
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

function buildStages(scenario: Scenario, facts: Facts): StageView[] {
  const current = stageOrder.indexOf(scenario.stage)

  return stageOrder.map((id, index) => {
    let state: StageState = index < current ? 'done' : index === current ? 'current' : 'upcoming'
    // Счёт готов: это последний этап, ждать внутри него нечего.
    if (id === 'invoiced' && state === 'current') state = 'done'
    if (id === 'matching' && state === 'done' && facts.matched < facts.total) state = 'partial'
    return { id, state, ...describeStage(id, state, facts) }
  })
}

function describeStage(id: ProcessingStage, state: StageState, facts: Facts) {
  const done = state === 'done'
  switch (id) {
    case 'received':
      return { title: 'Заявка получена', note: positions(facts.total) }
    case 'matching':
      return {
        title: done ? 'Товары подобраны' : 'Подбираем товары',
        note: state === 'upcoming' ? 'Следующий этап' : `Подобрано ${outOf(facts.matched, facts.total)}`,
      }
    case 'approval':
      return {
        title: done ? 'Предложение согласовано' : 'Согласовываем предложение',
        note: done
          ? positions(facts.priced)
          : state === 'current'
            ? 'Ждём вашего решения'
            : 'Вы проверите товары и\u00a0цены',
      }
    case 'invoiced':
      return {
        title: 'Счёт подготовлен',
        note: done ? `На ${positions(facts.priced)}` : 'После согласования предложения',
      }
  }
}

function describeStatus(scenario: Scenario, facts: Facts): OrderView['status'] {
  const { pending } = facts
  switch (scenario.id) {
    case 'received':
      return {
        title: 'Заявка получена',
        description: `В заявке ${positions(facts.total)}. Скоро начнём подбирать товары поставщиков.`,
        next: 'Подберём товары и покажем по каждой позиции предложение, цену и срок отгрузки.',
      }
    case 'matching':
      return {
        title: 'Подбираем товары',
        description: `Нашли предложения для ${positionsGenitive(facts.matched)} из\u00a0${facts.total}.${pending ? ` Ещё в поиске ${pending}.` : ''}`,
        next: 'Попросим вас проверить предложение и согласовать его.',
      }
    case 'approval':
      return {
        title: 'Предложение ждёт вашего согласования',
        description: `Подобрали ${positions(facts.matched)} из\u00a0${facts.total}. ${
          pending
            ? `Их можно согласовать сейчас, не дожидаясь остального. Ещё в поиске ${pending}.`
            : 'Проверьте их и согласуйте.'
        }`,
        next: `Выставим счёт на ${positions(facts.priced)}.`,
      }
    case 'invoiced':
      return {
        title: 'Счёт готов',
        description: `Счёт выставлен на ${positions(facts.priced)} из\u00a0${facts.total}.${pending ? ` Ещё в поиске ${pending}.` : ''}`,
        next: 'После оплаты начнётся отсчёт срока отгрузки. Он указан у каждой позиции.',
      }
    case 'paid':
      return {
        title: 'Счёт оплачен, готовим отгрузку',
        description: `Оплата за ${positions(facts.priced)} получена.${pending ? ` Ещё в поиске ${pending}.` : ''}`,
        next: `Отгрузим оплаченные товары в сроки, указанные у позиций.${pending ? ' По недостающим товарам пришлём отдельное предложение.' : ''}`,
      }
    case 'complete':
      return {
        title: 'Все товары подобраны',
        description: `Подобрали все ${positions(facts.total)}.`,
        next: 'После согласования полного предложения выставим счёт.',
      }
  }
}

function describeAction(scenario: Scenario, facts: Facts): OrderView['action'] {
  switch (scenario.id) {
    case 'received':
    case 'matching':
    case 'paid':
      return { kind: 'none', text: 'Сейчас от вас ничего не требуется.' }
    case 'approval':
      return {
        kind: 'approve',
        text: `Проверьте товары и согласуйте ${positions(facts.priced)} на ${formatMoney(facts.totalKopecks)}.`,
      }
    case 'invoiced':
      return {
        kind: 'download',
        text: 'Скачайте счёт, проверьте его и оплатите. В демо платить не нужно, счёт учебный.',
      }
    case 'complete':
      return {
        kind: 'none',
        text: `Условный сценарий, согласование здесь отключено.${facts.unpriced ? ` В учебных данных нет цены: ${facts.unpriced}.` : ''}`,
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
  switch (scenario.stage) {
    case 'received':
      return { available: false, reason: 'Счёт появится после подбора товаров и согласования предложения.' }
    case 'matching':
      return { available: false, reason: 'Счёт появится, когда вы согласуете подобранные товары.' }
    case 'approval':
      return { available: false, reason: 'Счёт появится сразу после согласования предложения.' }
    case 'invoiced':
      return { available: true }
  }
}

/** Сумма выставленного счёта окончательная, предварительной остаётся только стоимость всей заявки. */
function describeTotal(scenario: Scenario, facts: Facts): OrderView['total'] {
  const { priced, unpriced } = facts
  const value = priced > 0 ? formatMoney(facts.totalKopecks) : 'Уточняется'
  const footerNote = unpriced ? `Без цены и не входит в сумму: ${unpriced}` : 'Цены есть у всех позиций'

  if (scenario.stage === 'invoiced') {
    return {
      title: scenario.payment === 'paid' ? 'Оплачено по счёту' : 'К оплате по счёту',
      value,
      note: `За ${positions(priced)}.${unpriced ? ` В счёт не входит ${unpriced}. Когда её цена станет известна, общая стоимость заявки изменится.` : ''}`,
      footerNote,
    }
  }
  const title = 'Предварительная стоимость'
  if (priced === 0) {
    return { title, value, note: 'Стоимость появится, когда подберём первые товары.', footerNote }
  }
  return {
    title,
    value,
    note: `Это сумма ${positionsGenitive(priced)} с ценой.${unpriced ? ` Итог изменится, когда станет известна цена: ${unpriced}.` : ''}`,
    footerNote,
  }
}
