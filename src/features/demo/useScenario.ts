import { useState } from 'react'
import { parseScenarioId, scenarios, type Scenario, type ScenarioId } from '../order/scenarios'

/** Сценарий хранится в адресе (?scenario=approval), чтобы на любое состояние можно было дать ссылку. */
export function useScenario(): [Scenario, (id: ScenarioId) => void] {
  const [id, setId] = useState(() =>
    parseScenarioId(new URLSearchParams(window.location.search).get('scenario')),
  )

  function change(next: ScenarioId) {
    setId(next)
    const url = new URL(window.location.href)
    url.searchParams.set('scenario', next)
    window.history.replaceState(null, '', url)
  }

  return [scenarios[id], change]
}
