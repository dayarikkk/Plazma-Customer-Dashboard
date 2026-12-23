import { compareNames } from '../items/compareNames'
import type { ViewItem } from './orderView'

/** Готовое сообщение менеджеру по отмеченным позициям. */
export function buildQuestionText(orderNumber: string, items: ViewItem[]): string {
  const blocks = items.map((item) => {
    const { added, different, missing } = compareNames(item.clientName, item.supplierName ?? '')
    const doubts = [
      added.length > 0 && `В заявке не указывали: ${added.join(', ')}.`,
      different.length > 0 && `Отличается: ${different.join('; ')}.`,
      missing.length > 0 && `Нет в предложении: ${missing.join(', ')}.`,
    ].filter((line) => line !== false)
    return [
      `Позиция ${item.id}, ${item.quantity} ${item.unit}`,
      `Запрашивали: ${item.clientName}`,
      `Предложено: ${item.supplierName} (артикул ${item.supplierSku})`,
      ...doubts,
      'Подтвердите, пожалуйста, что замена подходит.',
    ].join('\n')
  })
  return [`Здравствуйте! Есть вопрос по заявке № ${orderNumber}.`, ...blocks].join('\n\n')
}
