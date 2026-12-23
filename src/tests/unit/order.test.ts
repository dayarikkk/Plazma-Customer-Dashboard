import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { order } from '../../data/order'
import { filterItems } from '../../features/items/filterItems'
import { buildOrderView } from '../../features/order/orderView'
import {
  defaultScenarioId,
  parseScenarioId,
  scenarioIds,
  scenarios,
} from '../../features/order/scenarios'
import { formatMoney, lineTotal, sumPriced } from '../../utils/money'
import { plural } from '../../utils/plural'

const view = (id: (typeof scenarioIds)[number]) => buildOrderView(order, scenarios[id])
const plain = (text: string) => text.replace(/\s/g, ' ')

describe('исходные данные', () => {
  it('10 позиций: 9 подобраны, 1 ожидает', () => {
    expect(order.items).toHaveLength(order.totalCount)
    expect(order.items.filter((item) => item.status === 'matched')).toHaveLength(order.processedCount)
    expect(order.items.filter((item) => item.status === 'pending').map((item) => item.id)).toEqual([10])
  })

  it('сумма каждой строки равна количеству, умноженному на цену', () => {
    for (const item of order.items) expect(lineTotal(item), item.clientName).toBe(item.lineTotalKopecks)
  })

  it('рассчитанный итог совпадает с order.json и равен 131 786 ₽', () => {
    const { totalKopecks, pricedCount } = sumPriced(order.items)
    expect(totalKopecks).toBe(order.totalKopecks)
    expect(pricedCount).toBe(9)
    expect(plain(formatMoney(totalKopecks))).toBe('131 786 ₽')
  })

  it('PDF из order.json лежит в public/documents и не изменён', () => {
    const path = `public/documents/${order.invoice.filename}`
    expect(existsSync(path)).toBe(true)
    expect(createHash('sha256').update(readFileSync(path)).digest('hex')).toBe(
      '2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd',
    )
  })
})

describe('деньги', () => {
  it('отсутствие цены остаётся null, а не нулём', () => {
    expect(lineTotal({ quantity: 4, unitPriceKopecks: null })).toBeNull()
  })

  it('копейки показываются только когда они есть', () => {
    expect(plain(formatMoney(1050))).toBe('10,50 ₽')
    expect(plain(formatMoney(90500))).toBe('905 ₽')
  })

  it('склонение', () => {
    const words = [1, 2, 9, 11, 21].map((count) => plural(count, 'позиция', 'позиции', 'позиций'))
    expect(words).toEqual(['позиция', 'позиции', 'позиций', 'позиций', 'позиция'])
  })
})

describe('сценарии', () => {
  it('по умолчанию открывается состояние из order.json', () => {
    expect(defaultScenarioId).toBe('invoiced')
    expect(order.paymentStatus).toBe('unpaid')
    expect(view(defaultScenarioId).payment.status).toBe('awaiting')
    expect(parseScenarioId('нет такого')).toBe(defaultScenarioId)
    expect(parseScenarioId('approval')).toBe('approval')
  })

  it.each(scenarioIds)('%s: оплата возможна только при готовом счёте', (id) => {
    const { payment, invoice } = view(id)
    expect(payment.status !== 'not_issued').toBe(invoice.available)
  })

  it.each(scenarioIds)('%s: неизвестная цена не превращается в число', (id) => {
    for (const item of view(id).items) {
      if (item.state !== 'matched') {
        expect([item.unitPriceKopecks, item.lineTotalKopecks, item.shippingEta]).toEqual([null, null, null])
      }
    }
  })

  it('до начала подбора нет ни предложений, ни суммы', () => {
    const { matchedCount, pricedCount, items } = view('received')
    expect([matchedCount, pricedCount]).toEqual([0, 0])
    expect(items.every((item) => item.supplierName === null)).toBe(true)
    expect(filterItems(items, 'pending', '')).toHaveLength(10)
  })

  it('после подбора 9 из 10 этап показан как частично завершённый', () => {
    const states = view('invoiced').stages.map((stage) => stage.state)
    expect(states).toEqual(['done', 'partial', 'done', 'done'])
  })

  it('оплата не меняет этапы обработки', () => {
    expect(view('paid').stages).toEqual(view('invoiced').stages)
    expect(view('paid').payment).not.toEqual(view('invoiced').payment)
  })

  it('условный сценарий: 10 из 10, но цена есть только у 9', () => {
    const { matchedCount, pricedCount, totalKopecks } = view('complete')
    expect([matchedCount, pricedCount, totalKopecks]).toEqual([10, 9, order.totalKopecks])
  })

  it('действие покупателя требуется при согласовании и ожидании оплаты', () => {
    const required = scenarioIds.filter((id) => view(id).action.required)
    expect(required).toEqual(['approval', 'invoiced', 'complete'])
    expect(scenarioIds.filter((id) => view(id).action.canApprove)).toEqual(['approval'])
  })
})

describe('поиск и фильтр', () => {
  const { items } = view('invoiced')

  it('ищет по названию из заявки, по предложению и артикулу', () => {
    expect(filterItems(items, 'all', 'нпвх').map((item) => item.id)).toEqual([1, 2])
    expect(filterItems(items, 'all', 'sinikon').map((item) => item.id)).toEqual([1])
    expect(filterItems(items, 'all', 'demo-009').map((item) => item.id)).toEqual([9])
    expect(filterItems(items, 'all', '45° тройник').map((item) => item.id)).toEqual([5, 10])
  })

  it('фильтрует по статусу подбора', () => {
    expect(filterItems(items, 'matched', '')).toHaveLength(9)
    expect(filterItems(items, 'pending', '').map((item) => item.id)).toEqual([10])
  })
})
