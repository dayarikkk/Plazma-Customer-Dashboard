import { Clock, Download, ExternalLink, WalletCards } from 'lucide-react'
import type { Invoice } from '../../types/order'
import { formatMoney } from '../../utils/money'
import type { OrderView } from '../order/orderView'
import type { PaymentStatus } from '../order/scenarios'

const paymentStyle: Record<PaymentStatus, string> = {
  not_issued: 'bg-ground text-muted',
  awaiting: 'bg-wait-soft text-wait',
  paid: 'bg-done-soft text-done',
}

export function InvoicePanel({ view, invoice }: { view: OrderView; invoice: Invoice }) {
  const { payment } = view
  const url = `${import.meta.env.BASE_URL}documents/${invoice.filename}`

  return (
    <section
      aria-label="Стоимость, счёт и оплата"
      className="flex min-w-0 flex-col divide-y divide-line rounded-xl border border-line bg-white"
    >
      <div className="p-5 sm:p-6">
        <h2 className="text-muted">Предварительная стоимость</h2>
        <p data-testid="total" className="mt-1 text-[2rem] leading-tight font-semibold tabular-nums">
          {view.pricedCount > 0 ? formatMoney(view.totalKopecks) : 'Уточняется'}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{view.totalNote}</p>
      </div>

      <div data-testid="payment" className="p-5 sm:px-6 sm:py-5">
        <h2 className="text-muted">Оплата</h2>
        <p
          className={`mt-1.5 inline-flex items-center gap-2 rounded px-2.5 py-1 font-medium ${paymentStyle[payment.status]}`}
        >
          <WalletCards aria-hidden size={18} />
          {payment.title}
        </p>
        <p className="mt-1.5 text-sm text-muted">{payment.description}</p>
      </div>

      <div data-testid="invoice" className="p-5 sm:px-6 sm:py-5">
        {view.invoice.available ? (
          <>
            <h2 className="font-medium">Счёт {invoice.number}</h2>
            <a
              href={url}
              download={`${invoice.number}.pdf`}
              className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-md bg-accent px-4 font-medium text-white transition-colors hover:bg-accent-dark active:bg-ink"
            >
              <Download aria-hidden size={20} />
              Скачать счёт PDF
            </a>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="mt-1 flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-accent transition-colors hover:bg-accent-soft active:bg-line"
            >
              <ExternalLink aria-hidden size={18} />
              Открыть в новой вкладке
            </a>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Документ учебный, для оплаты не предназначен.
            </p>
          </>
        ) : (
          <>
            <h2 className="flex items-center gap-2 font-medium">
              <Clock aria-hidden size={18} className="text-muted" />
              Счёт пока нельзя скачать
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{view.invoice.reason}</p>
          </>
        )}
      </div>
    </section>
  )
}
