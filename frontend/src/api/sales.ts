import { api } from './client'
import type { Paginated, Sale } from '../types'

export async function getSales(params: { limit: number; offset: number }): Promise<Paginated<Sale>> {
  const { data } = await api.get<Paginated<Sale>>('/sales/', { params })
  return data
}

export async function createSale(items: { product_id: number; quantity: number }[]): Promise<Sale> {
  const { data } = await api.post<Sale>('/sales/', { items })
  return data
}
