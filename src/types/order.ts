/** Структура исходного order.json. Деньги хранятся целым числом копеек. */
export interface Order {
  number: string
  paymentStatus: string
  processedCount: number
  totalCount: number
  currency: string
  totalKopecks: number
  payer: Payer
  invoice: Invoice
  items: OrderItem[]
}

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
  note: string
}

export interface Invoice {
  number: string
  filename: string
  note: string
}

export interface OrderItem {
  id: number
  clientName: string
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: string
}
