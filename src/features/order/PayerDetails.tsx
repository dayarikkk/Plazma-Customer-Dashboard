import { ChevronDown } from 'lucide-react'
import { CopyButton } from '../../components/CopyButton'
import type { Payer } from '../../types/order'

export function PayerDetails({ payer }: { payer: Payer }) {
  const details = [
    ['Организация', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Эл. почта', payer.email],
  ] as const
  const text = details.map(([label, value]) => `${label}: ${value}`).join('\n')

  return (
    <details className="group rounded-xl border border-line bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 transition-colors hover:bg-ground sm:px-7 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-lg font-semibold">Покупатель и плательщик</span>
          <span className="mt-0.5 block text-muted">
            {payer.name}, ИНН {payer.inn}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          size={22}
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="border-t border-line px-5 py-5 sm:px-7">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-0.5 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted">
          Плательщик совпадает с покупателем. {payer.note}
        </p>
        <div className="mt-2 -ml-2">
          <CopyButton text={text} label="Скопировать реквизиты" showLabel />
        </div>
      </div>
    </details>
  )
}
