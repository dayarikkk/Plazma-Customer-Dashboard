import { Download } from 'lucide-react'
import type { Invoice } from '../../types/order'

export const invoiceUrl = (invoice: Invoice) => `${import.meta.env.BASE_URL}documents/${invoice.filename}`

/** primary: главное действие на экране, secondary: та же ссылка рядом с описанием счёта. */
export function DownloadInvoice({ invoice, look }: { invoice: Invoice; look: 'primary' | 'secondary' }) {
  const style =
    look === 'primary'
      ? 'bg-accent text-white hover:bg-accent-dark active:bg-ink'
      : 'border border-accent text-accent hover:bg-accent-soft active:bg-line'
  return (
    <a
      href={invoiceUrl(invoice)}
      download={`${invoice.number}.pdf`}
      className={`flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md px-5 font-medium transition-colors ${style}`}
    >
      <Download aria-hidden size={20} />
      Скачать счёт PDF
    </a>
  )
}
