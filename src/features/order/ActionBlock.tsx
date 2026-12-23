import { CircleAlert, CircleCheck } from 'lucide-react'
import { CopyButton } from '../../components/CopyButton'
import type { Invoice } from '../../types/order'
import { plural } from '../../utils/plural'
import { DownloadInvoice } from '../invoice/DownloadInvoice'
import type { OrderView } from './orderView'

interface Props {
  action: OrderView['action']
  invoice: Invoice
  justApproved: boolean
  questionCount: number
  questionText: string
  onApprove: () => void
}

/** Что покупателю сделать сейчас и кнопка для этого. */
export function ActionBlock({
  action,
  invoice,
  justApproved,
  questionCount,
  questionText,
  onApprove,
}: Props) {
  if (questionCount > 0) return <Questions count={questionCount} text={questionText} />

  const required = action.kind !== 'none'
  const Icon = required && !justApproved ? CircleAlert : CircleCheck
  const title = justApproved ? 'Предложение согласовано' : required ? 'Нужно ваше действие' : null

  return (
    <div
      data-testid="buyer-action"
      className={`mt-5 flex flex-col gap-3 rounded-lg p-4 sm:flex-row sm:items-center sm:justify-between ${
        required ? 'bg-accent-soft' : 'bg-ground'
      }`}
    >
      <div className="flex gap-2.5">
        <Icon
          aria-hidden
          size={20}
          className={`mt-0.5 shrink-0 ${required && !justApproved ? 'text-accent' : 'text-done'}`}
        />
        <div>
          {title && <strong className="block font-semibold">{title}</strong>}
          {action.text}
          {action.kind === 'approve' && (
            <a
              href="#items"
              className="mt-1 block w-fit py-1 text-accent underline underline-offset-4 hover:text-accent-dark"
            >
              Проверить товары
            </a>
          )}
        </div>
      </div>
      {action.kind === 'approve' && (
        <button
          type="button"
          onClick={onApprove}
          className="min-h-11 shrink-0 rounded-md bg-accent px-5 font-medium text-white transition-colors hover:bg-accent-dark active:bg-ink"
        >
          Согласовать предложение
        </button>
      )}
      {action.kind === 'download' && <DownloadInvoice invoice={invoice} look="primary" />}
    </div>
  )
}

/** Пока есть вопросы, согласование недоступно: сначала ответ менеджера, потом решение. */
function Questions({ count, text }: { count: number; text: string }) {
  return (
    <div
      id="question"
      data-testid="buyer-action"
      className="mt-5 scroll-mt-4 rounded-lg bg-wait-soft p-4"
    >
      <strong className="block font-semibold">
        Вопрос по {count} {plural(count, 'позиции', 'позициям', 'позициям')}
      </strong>
      <p className="mt-0.5">
        Скопируйте сообщение и отправьте его менеджеру. Согласовать предложение можно, когда снимете
        отметки.
      </p>
      <p
        className="mt-3 max-h-60 overflow-y-auto rounded-md border border-wait-line bg-white p-3.5 text-sm leading-relaxed break-words whitespace-pre-line"
        tabIndex={0}
        role="region"
        aria-label="Сообщение менеджеру"
      >
        {text}
      </p>
      <div className="mt-2 -ml-2 flex flex-wrap items-center gap-x-3">
        <CopyButton text={text} label="Скопировать сообщение" showLabel />
        <span className="px-2 text-sm text-muted">В демо сообщение никуда не отправляется.</span>
      </div>
    </div>
  )
}
