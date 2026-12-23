import type { ViewItem } from '../order/orderView'
import { etaOrUnknown, keepUnits, moneyOrUnknown, Offer, StateBadge } from './itemText'

const head = 'px-2 py-3 text-left align-bottom text-sm font-normal text-muted'
const cell = 'px-2 py-4 align-top'

export function ItemsTable({ items }: { items: ViewItem[] }) {
  return (
    <table className="w-full table-fixed border-t text-[15px] xl:text-base border-line">
      <caption className="sr-only">Позиции заявки и предложения поставщика</caption>
      <colgroup>
        <col className="w-[5%]" />
        <col className="w-[18%]" />
        <col className="w-[24%]" />
        <col className="w-[7%]" />
        <col className="w-[10%]" />
        <col className="w-[11%]" />
        <col className="w-[12%]" />
        <col className="w-[13%]" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col" className={`${head} pl-7`}>№</th>
          <th scope="col" className={head}>Вы запросили</th>
          <th scope="col" className={`${head} pl-5`}>Мы предлагаем</th>
          <th scope="col" className={`${head} text-right`}>Кол-во</th>
          <th scope="col" className={`${head} text-right`}>Цена</th>
          <th scope="col" className={`${head} text-right`}>Сумма</th>
          <th scope="col" className={`${head} pl-5`}>Отгрузка</th>
          <th scope="col" className={`${head} pr-4`}>Подбор</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr
            key={item.id}
            data-testid="item"
            data-state={item.state}
            className={`border-t border-line ${item.state === 'pending' ? 'bg-wait-soft/50' : ''}`}
          >
            <td className={`${cell} pl-7 text-muted tabular-nums`}>{item.id}</td>
            <th scope="row" className={`${cell} text-left leading-snug font-normal break-words`}>
              {keepUnits(item.clientName)}
            </th>
            <td className={`${cell} pl-5`}>
              <Offer item={item} />
            </td>
            <td className={`${cell} text-right whitespace-nowrap tabular-nums`}>
              {item.quantity} {item.unit}
            </td>
            <td className={`${cell} text-right whitespace-nowrap tabular-nums`}>
              {moneyOrUnknown(item.unitPriceKopecks)}
            </td>
            <td className={`${cell} text-right font-medium whitespace-nowrap tabular-nums`}>
              {moneyOrUnknown(item.lineTotalKopecks)}
            </td>
            <td className={`${cell} pl-5 text-sm leading-snug`}>{etaOrUnknown(item.shippingEta)}</td>
            <td className={`${cell} pr-4`}>
              <StateBadge item={item} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
