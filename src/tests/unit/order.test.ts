import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { order } from '../../data/order'
import { compareNames } from '../../features/items/compareNames'
import { filterItems, groupByShipping } from '../../features/items/filterItems'
import { buildOrderView } from '../../features/order/orderView'
import { buildQuestionText } from '../../features/order/questionText'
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
    const kinds = scenarioIds.map((id) => view(id).action.kind)
    expect(kinds).toEqual(['none', 'none', 'approve', 'download', 'none', 'none'])
  })

  it('сумма счёта не называется предварительной', () => {
    const titles = scenarioIds.map((id) => view(id).total.title)
    const estimate = 'Предварительная стоимость'
    expect(titles).toEqual([estimate, estimate, estimate, 'К оплате по счёту', 'Оплачено по счёту', estimate])
  })

  it.each(scenarioIds)('%s: тексты не ломаются, если цена есть у всех позиций', (id) => {
    const items = order.items.map((item) => ({
      ...item,
      status: 'matched',
      unitPriceKopecks: item.unitPriceKopecks ?? 100,
    }))
    const texts = JSON.stringify(buildOrderView({ ...order, items }, scenarios[id]))
    expect(texts).not.toMatch(/в поиске|(?<!\d)0\u00a0позиций|не входит позиция/)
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

  it('Ду и DN при поиске одно и то же', () => {
    for (const query of ['Ду160', 'ду 160', 'DN160']) {
      expect(filterItems(items, 'all', query).map((item) => item.id), query).toEqual([8, 10])
    }
    expect(filterItems(items, 'all', 'ду110')).toHaveLength(8)
  })

  it('фильтрует по статусу подбора', () => {
    expect(filterItems(items, 'matched', '')).toHaveLength(9)
    expect(filterItems(items, 'pending', '').map((item) => item.id)).toEqual([10])
  })
})

describe('отгрузка', () => {
  it('группы по срокам в сумме дают итог, неизвестный срок в конце', () => {
    const groups = groupByShipping(view('invoiced').items)
    expect(groups).toEqual([
      { eta: '2-3 рабочих дня после оплаты', count: 7, totalKopecks: 6584400 },
      { eta: '5-7 рабочих дней после оплаты', count: 2, totalKopecks: 6594200 },
      { eta: null, count: 1, totalKopecks: null },
    ])
    expect(groups.reduce((sum, group) => sum + (group.totalKopecks ?? 0), 0)).toBe(order.totalKopecks)
  })
})

describe('сверка названий', () => {
  const none = { different: [], added: [], missing: [] }
  const expected = {
    1: { ...none, same: ['Ду110 = DN110', 'SN4', '3 м = 3000 мм'] },
    2: { ...none, same: ['Ду110 = DN110', 'SN4', '2 м = 2000 мм'] },
    3: { ...none, same: ['DN110', '45°'] },
    4: { ...none, same: ['DN110', '87°'] },
    5: { ...none, same: ['DN110', '45°'] },
    6: { ...none, same: ['DN110'] },
    7: { ...none, same: ['DN110'] },
    8: { ...none, same: ['DN160', '3 м = 3000 мм'], added: ['SN4'] },
    9: { ...none, same: ['DN110'] },
  }

  it.each(Object.entries(expected))('позиция %s', (id, result) => {
    const item = order.items.find((candidate) => candidate.id === Number(id))
    expect(compareNames(item?.clientName ?? '', item?.supplierName ?? '')).toEqual(result)
  })

  it('находит расхождение и пропущенный параметр', () => {
    expect(compareNames('Труба Ду110 SN8, 3 м', 'Труба DN110, 2000 мм')).toEqual({
      same: ['Ду110 = DN110'],
      different: ['3 м и 2000 мм'],
      added: [],
      missing: ['SN8'],
    })
    expect(compareNames('Тройник DN160/110', 'Тройник DN160').different).toEqual(['DN160/110 и DN160'])
  })

  it('вопрос менеджеру содержит обе версии названия и отличие', () => {
    const text = buildQuestionText(order.number, view('approval').items.filter((item) => item.id === 8))
    expect(text).toContain('заявке № 853933')
    expect(text).toContain('Запрашивали: Труба DN160, 3 м')
    expect(text).toContain('артикул DEMO-008')
    expect(text).toContain('В заявке не указывали: SN4.')
  })
})
