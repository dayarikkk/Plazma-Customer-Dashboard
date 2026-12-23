import { Check, Ellipsis } from 'lucide-react'
import type { StageState, StageView } from './orderView'

const stateText: Record<StageState, string> = {
  done: 'завершён',
  partial: 'завершён частично',
  current: 'сейчас',
  upcoming: 'впереди',
}

const markerStyle: Record<StageState, string> = {
  done: 'border-accent bg-accent text-white',
  partial: 'border-wait-line bg-wait-soft text-wait',
  current: 'border-accent bg-white text-accent ring-4 ring-accent-soft',
  upcoming: 'border-line bg-white text-muted',
}

/** На телефоне этапы идут сверху вниз, с планшета слева направо. */
export function StageTrack({ stages }: { stages: StageView[] }) {
  return (
    <ol
      aria-label="Этапы обработки заявки"
      className="grid border-t border-line px-5 py-5 sm:grid-cols-4 sm:px-7 sm:py-6"
    >
      {stages.map((stage, index) => (
        <li
          key={stage.id}
          data-state={stage.state}
          aria-current={stage.state === 'current' ? 'step' : undefined}
          className="relative flex gap-3 pb-5 last:pb-0 sm:block sm:pr-4 sm:pb-0"
        >
          {index < stages.length - 1 && (
            <span
              aria-hidden
              className="absolute top-7 bottom-0 left-[13px] w-0.5 bg-line sm:top-[13px] sm:right-0 sm:bottom-auto sm:left-7 sm:h-0.5 sm:w-auto"
            >
              {/* Синяя линия всегда на месте и растягивается, когда этап пройден. */}
              <span
                className={`absolute inset-0 origin-top bg-accent transition-transform duration-500 ease-out sm:origin-left ${
                  stage.state === 'done' || stage.state === 'partial'
                    ? ''
                    : 'scale-y-0 sm:scale-x-0 sm:scale-y-100'
                }`}
              />
            </span>
          )}
          <span
            aria-hidden
            className={`relative grid size-7 shrink-0 place-items-center rounded-full border-2 text-sm transition-colors duration-500 font-semibold ${markerStyle[stage.state]}`}
          >
            {stage.state === 'done' ? (
              <Check size={16} strokeWidth={3} />
            ) : stage.state === 'partial' ? (
              <Ellipsis size={16} strokeWidth={3} />
            ) : (
              index + 1
            )}
          </span>
          <div className="sm:mt-3">
            <p
              className={`leading-snug ${stage.state === 'upcoming' ? 'text-muted' : 'font-medium'}`}
            >
              {stage.title}
              <span className="sr-only">, этап {stateText[stage.state]}</span>
            </p>
            <p className={`mt-0.5 text-sm leading-snug ${stage.state === 'partial' ? 'text-wait' : 'text-muted'}`}>
              {stage.note}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}
