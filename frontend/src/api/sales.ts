import { api } from './client'
import type { Paginated, Sale } from '../types'

export interface SalesQuery {
  limit: number
  offset: number
  date_from?: string
  date_to?: string
  tz_offset_minutes?: number
}

export async function getSales(params: SalesQuery): Promise<Paginated<Sale>> {
  const { data } = await api.get<Paginated<Sale>>('/sales/', { params })
  return data
}

export async function createSale(items: { product_id: number; quantity: number }[]): Promise<Sale> {
  const { data } = await api.post<Sale>('/sales/', { items })
  return data
}
