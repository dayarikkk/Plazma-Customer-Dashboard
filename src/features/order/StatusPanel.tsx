import { CircleAlert, CircleCheck } from 'lucide-react'
import type { Ref } from 'react'
import type { OrderView } from './orderView'
import { StageTrack } from './StageTrack'

interface Props {
  view: OrderView
  headingRef: Ref<HTMLHeadingElement>
  onApprove: () => void
}

export function StatusPanel({ view, headingRef, onApprove }: Props) {
  const { status, action } = view
  const ActionIcon = action.required ? CircleAlert : CircleCheck

  return (
    <section aria-label="Статус заявки" className="min-w-0 rounded-xl border border-line bg-white">
      <div className="p-5 sm:p-7">
        <div aria-live="polite">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[1.625rem] leading-tight font-semibold tracking-[-0.01em] text-balance outline-none sm:text-[2rem]"
          >
            {status.title}
          </h1>
          <p className="mt-2.5 max-w-[66ch] leading-relaxed">{status.description}</p>
        </div>

        <div
          data-testid="buyer-action"
          className={`mt-5 flex flex-col gap-3 rounded-lg p-4 sm:flex-row sm:items-center sm:justify-between ${
            action.required ? 'bg-accent-soft' : 'bg-ground'
          }`}
        >
          <p className="flex gap-2.5">
            <ActionIcon
              aria-hidden
              size={20}
              className={`mt-0.5 shrink-0 ${action.required ? 'text-accent' : 'text-done'}`}
            />
            <span>
              {action.required && <strong className="block font-semibold">Нужно ваше действие</strong>}
              {action.text}.
            </span>
          </p>
          {action.canApprove && (
            <button
              type="button"
              onClick={onApprove}
              className="min-h-11 shrink-0 rounded-md bg-accent px-5 font-medium text-white transition-colors hover:bg-accent-dark active:bg-ink"
            >
              Согласовать предложение
            </button>
          )}
        </div>

        <p className="mt-4 max-w-[66ch] leading-relaxed text-muted">
          <span className="font-medium text-ink">Что дальше: </span>
          {status.next}
        </p>
      </div>
      <StageTrack stages={view.stages} />
    </section>
  )
}
