import type { Ref } from 'react'
import type { Invoice } from '../../types/order'
import { ActionBlock } from './ActionBlock'
import type { OrderView } from './orderView'
import { StageTrack } from './StageTrack'

interface Props {
  view: OrderView
  invoice: Invoice
  headingRef: Ref<HTMLHeadingElement>
  justApproved: boolean
  questionCount: number
  questionText: string
  onApprove: () => void
}

export function StatusPanel({ view, headingRef, ...action }: Props) {
  const { status } = view

  return (
    <section aria-label="Статус заявки" className="min-w-0 rounded-xl border border-line bg-white">
      <div className="p-5 sm:p-7">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[1.625rem] leading-tight font-semibold tracking-[-0.01em] text-balance outline-none sm:text-[2rem]"
        >
          {status.title}
        </h1>
        <p className="mt-2.5 max-w-[66ch] leading-relaxed">{status.description}</p>
        <ActionBlock action={view.action} {...action} />
        <p className="mt-4 max-w-[66ch] leading-relaxed text-muted">
          <span className="font-medium text-ink">Что дальше: </span>
          {status.next}
        </p>
      </div>
      <StageTrack stages={view.stages} />
    </section>
  )
}
