import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { parseScenarioId, scenarioIds, scenarios, type Scenario, type ScenarioId } from '../order/scenarios'

interface Props {
  scenario: Scenario
  onChange: (id: ScenarioId) => void
}

const stepButton =
  'grid size-10 shrink-0 place-items-center rounded-md border border-white/45 transition-colors hover:bg-white/15 active:bg-white/25 disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-white'

/** Инструмент проверяющего. Стоит над кабинетом и выглядит иначе, чтобы не казаться его частью. */
export function DemoPanel({ scenario, onChange }: Props) {
  const index = scenarioIds.indexOf(scenario.id)
  const previous = scenarioIds[index - 1]
  const next = scenarioIds[index + 1]

  return (
    <aside aria-label="Панель демонстрации" className="bg-ink text-white">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm text-white/85">
          Панель для проверяющего. Покупатель её не видит и статусы сам не меняет.
        </p>
        <div className="flex min-w-0 items-center gap-2 lg:shrink-0">
          <button
            type="button"
            aria-label="Предыдущий сценарий"
            disabled={!previous}
            onClick={() => previous && onChange(previous)}
            className={stepButton}
          >
            <ChevronLeft aria-hidden size={20} />
          </button>
          <span className="relative min-w-0 flex-1 lg:w-[23rem] lg:flex-none">
            <select
              aria-label="Сценарий"
              value={scenario.id}
              onChange={(event) => onChange(parseScenarioId(event.target.value))}
              className="h-10 w-full appearance-none truncate rounded-md border border-white/45 bg-ink pl-3 pr-9 focus-visible:outline-white"
            >
              {scenarioIds.map((id, position) => (
                <option key={id} value={id}>
                  {position + 1}. {scenarios[id].label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden size={18} className="pointer-events-none absolute right-3 top-3" />
          </span>
          <button
            type="button"
            aria-label="Следующий сценарий"
            disabled={!next}
            onClick={() => next && onChange(next)}
            className={stepButton}
          >
            <ChevronRight aria-hidden size={20} />
          </button>
        </div>
      </div>
    </aside>
  )
}
