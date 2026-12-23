import { CopyButton } from './CopyButton'

export function Header({ orderNumber }: { orderNumber: string }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <p className="flex items-center gap-2.5 font-medium">
          Кабинет покупателя
          <span className="rounded bg-ground px-2 py-0.5 text-sm font-normal text-muted">Демо</span>
        </p>
        <div className="flex items-center gap-1">
          <span className="text-muted">Заявка</span>
          <span className="font-semibold tabular-nums">№ {orderNumber}</span>
          <CopyButton text={orderNumber} label="Скопировать номер заявки" />
        </div>
      </div>
    </header>
  )
}
