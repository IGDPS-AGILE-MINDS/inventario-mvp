import { api } from './client'

export interface ReportPeriodPoint {
  start: string
  end: string
  sales_count: number
  income: number
  cost_of_goods_sold: number
  gross_profit: number
}

export interface ReportProductRow {
  product_id: number | null
  product_name: string
  product_sku: string
  units_sold: number
  income: number
  cost_of_goods_sold: number
  gross_profit: number
}

export interface LowStockItem {
  id: number
  sku: string
  name: string
  quantity: number
  min_stock: number
  unit: string
  stock_condition: 'agotado' | 'stock_bajo' | 'normal'
}

export interface SalesReport {
  date_from: string
  date_to: string
  granularity: 'day' | 'week'
  sales_count: number
  units_sold: number
  income: number
  cost_of_goods_sold: number
  gross_profit: number
  gross_margin_pct: number | null
  series: ReportPeriodPoint[]
  by_product: ReportProductRow[]
  inventory: {
    total_products: number
    total_units: number
    low_stock: number
    out_of_stock: number
    low_stock_items: LowStockItem[]
  }
}

/** Diferencia hora local - UTC en minutos (Bogotá: -300). */
export function localTzOffsetMinutes(): number {
  return -new Date().getTimezoneOffset()
}

export async function getSalesReport(dateFrom: string, dateTo: string): Promise<SalesReport> {
  const { data } = await api.get<SalesReport>('/reports/sales', {
    params: { date_from: dateFrom, date_to: dateTo, tz_offset_minutes: localTzOffsetMinutes() },
  })
  return data
}
