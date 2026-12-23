/** Этапы обработки заявки. Оплата сюда не входит, у неё отдельный статус. */
export type ProcessingStage = 'received' | 'matching' | 'approval' | 'invoiced'
export type PaymentStatus = 'not_issued' | 'awaiting' | 'paid'

/**
 * Что покупатель видит в позициях:
 * none: подбор не начат; source: как в order.json;
 * complete: условно подобраны все, но цены для десятой позиции в данных нет.
 */
export type Matching = 'none' | 'source' | 'complete'

/** Оплата возможна только после счёта: другое сочетание не пройдёт проверку типов. */
type Progress =
  | { stage: Exclude<ProcessingStage, 'invoiced'>; payment: 'not_issued' }
  | { stage: 'invoiced'; payment: Exclude<PaymentStatus, 'not_issued'> }

export type Scenario = Progress & {
  id: ScenarioId
  label: string
  matching: Matching
}

export const scenarioIds = ['received', 'matching', 'approval', 'invoiced', 'paid', 'complete'] as const
export type ScenarioId = (typeof scenarioIds)[number]

export const scenarios: Record<ScenarioId, Scenario> = {
  received: {
    id: 'received',
    label: 'Заявка получена',
    stage: 'received',
    payment: 'not_issued',
    matching: 'none',
  },
  matching: {
    id: 'matching',
    label: 'Идёт подбор, 9 из 10',
    stage: 'matching',
    payment: 'not_issued',
    matching: 'source',
  },
  approval: {
    id: 'approval',
    label: 'Нужно согласовать предложение',
    stage: 'approval',
    payment: 'not_issued',
    matching: 'source',
  },
  invoiced: {
    id: 'invoiced',
    label: 'Счёт ждёт оплаты (как в задании)',
    stage: 'invoiced',
    payment: 'awaiting',
    matching: 'source',
  },
  paid: {
    id: 'paid',
    label: 'Счёт оплачен',
    stage: 'invoiced',
    payment: 'paid',
    matching: 'source',
  },
  complete: {
    id: 'complete',
    label: 'Подобраны все 10 (условный, без цены)',
    stage: 'approval',
    payment: 'not_issued',
    matching: 'complete',
  },
}

/** Соответствует order.json: 9 из 10 подобраны, счёт есть, paymentStatus = unpaid. */
export const defaultScenarioId: ScenarioId = 'invoiced'

export function parseScenarioId(value: string | null): ScenarioId {
  return scenarioIds.find((id) => id === value) ?? defaultScenarioId
}
