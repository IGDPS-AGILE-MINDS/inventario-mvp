export interface Category {
  id: number
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface Supplier {
  id: number
  name: string
  contact_name: string | null
  email: string | null
  phone: string | null
  address: string | null
  created_at: string
  updated_at: string
}

export type ProductStatus = 'vigente' | 'proximo_a_vencer' | 'vencido' | 'agotado'
export type StockCondition = 'agotado' | 'stock_bajo' | 'normal'

export interface Product {
  id: number
  sku: string
  name: string
  description: string | null
  category_id: number | null
  supplier_id: number | null
  quantity: number
  unit: string
  min_stock: number
  purchase_price: number
  weighted_average_cost: number | null
  sale_price: number
  entry_date: string
  expiration_date: string | null
  location: string | null
  status: ProductStatus
  is_active: boolean
  stock_condition: StockCondition
  expiration_status: 'vigente' | 'proximo_a_vencer' | 'vencido' | 'sin_fecha'
  created_at: string
  updated_at: string
}

export interface ReplenishmentItem {
  id: number
  sku: string
  name: string
  supplier_id: number | null
  supplier_name: string | null
  supplier_contact_name: string | null
  supplier_email: string | null
  supplier_phone: string | null
  quantity: number
  min_stock: number
  unit: string
  weighted_average_cost: number | null
}

export interface Paginated<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

export interface ProductQuery {
  search?: string
  category_id?: number
  status?: ProductStatus
  expiration?: string
  is_active?: boolean
  limit: number
  offset: number
}

export type MovementType = 'IN' | 'OUT'

export interface Movement {
  id: number
  product_id: number | null
  product_name: string | null
  movement_type: MovementType
  quantity: number
  previous_quantity: number
  new_quantity: number
  unit_cost: number | null
  total_cost: number | null
  sale_id: number | null
  reason: string
  note: string | null
  created_at: string
}

export interface MovementList {
  items: Movement[]
  total: number
  limit: number
  offset: number
}

export interface SaleLine {
  id: number
  product_id: number | null
  product_name: string
  product_sku: string
  quantity: number
  unit_price: number
  unit_cost: number
  line_total: number
  cost_total: number
}

export interface Sale {
  id: number
  created_at: string
  total: number
  cost_total: number
  lines: SaleLine[]
}
