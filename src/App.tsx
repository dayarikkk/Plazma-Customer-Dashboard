import { useRef } from 'react'
import { Header } from './components/Header'
import { order } from './data/order'
import { DemoPanel } from './features/demo/DemoPanel'
import { useScenario } from './features/demo/useScenario'
import { InvoicePanel } from './features/invoice/InvoicePanel'
import { ItemsSection } from './features/items/ItemsSection'
import { buildOrderView } from './features/order/orderView'
import { PayerDetails } from './features/order/PayerDetails'
import { StatusPanel } from './features/order/StatusPanel'

export function App() {
  const [scenario, setScenario] = useScenario()
  const statusHeading = useRef<HTMLHeadingElement>(null)
  const view = buildOrderView(order, scenario)

  function approve() {
    setScenario('invoiced')
    // Кнопка исчезает, поэтому переводим фокус на заголовок с новым статусом.
    statusHeading.current?.focus()
  }

  return (
    <>
      <DemoPanel scenario={scenario} onChange={setScenario} />
      <Header orderNumber={order.number} />
      <main className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[minmax(0,1fr)_340px]">
        <StatusPanel view={view} headingRef={statusHeading} onApprove={approve} />
        <InvoicePanel view={view} invoice={order.invoice} />
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:col-span-2">
          <ItemsSection view={view} />
          <PayerDetails payer={order.payer} />
        </div>
      </main>
      <footer className="mx-auto max-w-[1240px] px-4 pb-8 text-sm text-muted sm:px-6">
        Учебный прототип. Организации, реквизиты и документы вымышлены.
      </footer>
    </>
  )
}
