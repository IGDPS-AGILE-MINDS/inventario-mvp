import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSalesReport, localTzOffsetMinutes } from '../api/reports'
import type { ReportPeriodPoint, SalesReport } from '../api/reports'
import { getSales } from '../api/sales'
import type { Sale } from '../types'
import { formatMoney } from '../utils/formatMoney'

type Preset = '7' | '30' | 'trimestre' | 'custom'

const PRESETS: { id: Exclude<Preset, 'custom'>; label: string }[] = [
  { id: '7', label: 'Últimos 7 días' },
  { id: '30', label: 'Últimos 30 días' },
  { id: 'trimestre', label: 'Trimestre actual' },
]
const SALES_PAGE = 10

function toIsoDate(value: Date): string {
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${value.getFullYear()}-${month}-${day}`
}

function presetRange(preset: Exclude<Preset, 'custom'>): [string, string] {
  const today = new Date()
  const from = new Date(today)
  if (preset === '7') from.setDate(today.getDate() - 6)
  else if (preset === '30') from.setDate(today.getDate() - 29)
  else from.setMonth(Math.floor(today.getMonth() / 3) * 3, 1)
  return [toIsoDate(from), toIsoDate(today)]
}

function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const shortDate = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })

function pointLabel(point: ReportPeriodPoint): string {
  const start = shortDate.format(parseLocalDate(point.start))
  return point.start === point.end ? start : `${start} – ${shortDate.format(parseLocalDate(point.end))}`
}

function saleDate(value: string): string {
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(`${value}Z`))
}

function SalesChart({ series }: { series: ReportPeriodPoint[] }) {
  const width = 640
  const base = 140
  const height = 115
  const max = Math.max(...series.map((p) => p.income), 1)
  const group = (width - 40) / Math.max(series.length, 1)
  const bar = Math.max(2, Math.min(26, (group - 8) / 3))
  const labelEvery = Math.ceil(series.length / 8)
  const scale = (value: number) => (Math.max(value, 0) / max) * height
  return (
    <svg viewBox={`0 0 ${width} 170`} role="img" aria-label="Ingresos, costo de mercancía vendida y ganancia bruta por período">
      <line x1="20" y1={base} x2={width - 20} y2={base} stroke="#E2E8F0" />
      {series.map((point, index) => {
        const x = 20 + index * group + (group - bar * 3) / 2
        const label = pointLabel(point)
        return (
          <g key={point.start}>
            <rect x={x} y={base - scale(point.income)} width={bar} height={scale(point.income)} rx="2" fill="#0B1F24">
              <title>{`${label} · Ingresos ${formatMoney(point.income)} · ${point.sales_count} venta(s)`}</title>
            </rect>
            <rect x={x + bar} y={base - scale(point.cost_of_goods_sold)} width={bar} height={scale(point.cost_of_goods_sold)} rx="2" fill="#3142C6">
              <title>{`${label} · CMV ${formatMoney(point.cost_of_goods_sold)}`}</title>
            </rect>
            <rect x={x + bar * 2} y={base - scale(point.gross_profit)} width={bar} height={scale(point.gross_profit)} rx="2" fill="#00876C">
              <title>{`${label} · Ganancia bruta ${formatMoney(point.gross_profit)}`}</title>
            </rect>
            {index % labelEvery === 0 && (
              <text x={x + bar * 1.5} y="160" textAnchor="middle" fontFamily="Inter" fontSize="11" fill="#475569">
                {shortDate.format(parseLocalDate(point.start))}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export default function ReportesPage() {
  const [preset, setPreset] = useState<Preset>('30')
  const [range, setRange] = useState<[string, string]>(() => presetRange('30'))
  const [draft, setDraft] = useState<[string, string]>(range)
  const [report, setReport] = useState<SalesReport | null>(null)
  const [sales, setSales] = useState<Sale[]>([])
  const [salesTotal, setSalesTotal] = useState(0)
  const [salesOffset, setSalesOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingSales, setLoadingSales] = useState(true)
  const [error, setError] = useState('')
  const [rangeError, setRangeError] = useState('')

  const [dateFrom, dateTo] = range

  useEffect(() => {
    setLoading(true)
    setError('')
    getSalesReport(dateFrom, dateTo)
      .then(setReport)
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoading(false))
  }, [dateFrom, dateTo])

  useEffect(() => {
    setLoadingSales(true)
    getSales({ limit: SALES_PAGE, offset: salesOffset, date_from: dateFrom, date_to: dateTo, tz_offset_minutes: localTzOffsetMinutes() })
      .then((result) => { setSales(result.items); setSalesTotal(result.total) })
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoadingSales(false))
  }, [dateFrom, dateTo, salesOffset])

  const choosePreset = (id: Exclude<Preset, 'custom'>) => {
    const next = presetRange(id)
    setPreset(id)
    setRangeError('')
    setDraft(next)
    setSalesOffset(0)
    setRange(next)
  }

  const applyCustom = () => {
    const [from, to] = draft
    if (!from || !to) { setRangeError('Selecciona la fecha inicial y la final.'); return }
    if (from > to) { setRangeError('La fecha inicial no puede ser posterior a la final.'); return }
    setRangeError('')
    setPreset('custom')
    setSalesOffset(0)
    setRange([from, to])
  }

  const periodLabel = `${shortDate.format(parseLocalDate(dateFrom))} – ${shortDate.format(parseLocalDate(dateTo))}`

  return (
    <div className="view-enter">
      <div className="page-header">
        <div>
          <h1>Reportes</h1>
          <p className="page-subtitle">Consolidado de ventas por período y estado vigente del inventario.</p>
        </div>
        <div className="segmented">
          {PRESETS.map((item) => (
            <button key={item.id} className={`seg-btn${preset === item.id ? ' active' : ''}`} onClick={() => choosePreset(item.id)}>{item.label}</button>
          ))}
        </div>
      </div>

      <section className="surface" style={{ padding: '14px 18px', marginBottom: 7, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <label className="field-label" style={{ marginBottom: 0 }}>Desde
          <input className="input" type="date" value={draft[0]} max={draft[1] || undefined} onChange={(e) => setDraft([e.target.value, draft[1]])} style={{ display: 'block', marginTop: 6 }} />
        </label>
        <label className="field-label" style={{ marginBottom: 0 }}>Hasta
          <input className="input" type="date" value={draft[1]} min={draft[0] || undefined} onChange={(e) => setDraft([draft[0], e.target.value])} style={{ display: 'block', marginTop: 6 }} />
        </label>
        <button className="btn btn-secondary" onClick={applyCustom}>Aplicar intervalo</button>
        <span className="page-subtitle" style={{ margin: 0 }}>Mostrando: <strong>{periodLabel}</strong></span>
      </section>

      {rangeError && <div className="notice notice-warn page-notice" role="alert">{rangeError}</div>}
      {error && <div className="notice notice-crit page-notice" role="alert">{error}</div>}

      {loading && !report ? <div className="surface empty-state">Cargando reporte...</div> : report && <>
        <section className="petrol-band demo-report-grid">
          <div className="petrol-metric">
            <div className="petrol-label">Ingresos del período</div>
            <div className="petrol-value">{formatMoney(report.income)}</div>
            <div className="petrol-sub">{report.sales_count} venta(s) · {report.units_sold} unidad(es)</div>
          </div>
          <div className="petrol-metric">
            <div className="petrol-label">Costo de mercancía vendida (CMV)</div>
            <div className="petrol-value" style={{ color: '#A5B4FC' }}>{formatMoney(report.cost_of_goods_sold)}</div>
            <div className="petrol-sub">CPPM histórico de cada venta</div>
          </div>
          <div className="petrol-metric">
            <div className="petrol-label">Ganancia bruta estimada</div>
            <div className="petrol-value" style={{ color: '#6EE7B7' }}>{formatMoney(report.gross_profit)}</div>
            <div className="petrol-sub">{report.gross_margin_pct === null ? 'Sin ventas en el período' : `Margen bruto: ${report.gross_margin_pct.toLocaleString('es-CO')}%`}</div>
          </div>
        </section>
        <p className="page-subtitle report-explanation">
          La ganancia bruta estimada es ingresos menos CMV, calculada con el precio y el CPPM guardados en cada venta. Cambios posteriores de costos o precios no alteran estas cifras. No representa utilidad neta ni descuenta gastos operativos.
        </p>

        <section className="surface report-chart">
          <div className="report-chart-head">
            <h2>Evolución {report.granularity === 'day' ? 'diaria' : 'semanal'}: Ingresos, CMV y Ganancia bruta</h2>
            <div className="chart-legend">
              <span><i className="legend-income" />Ingresos</span>
              <span><i className="legend-cost" />CMV</span>
              <span><i className="legend-profit" />Ganancia bruta</span>
            </div>
          </div>
          {report.sales_count ? <SalesChart series={report.series} /> : <div className="empty-state"><p>No hay ventas registradas en este período.</p></div>}
        </section>

        {report.by_product.length > 0 && (
          <section className="surface report-trace">
            <div className="report-section-heading">
              <h2>Ventas por producto</h2>
              <p className="page-subtitle">Totales del período agregados desde las líneas de venta.</p>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Producto</th><th className="text-right">Unidades</th><th className="text-right">Ingresos</th><th className="text-right">CMV</th><th className="text-right">Ganancia bruta</th></tr>
                </thead>
                <tbody>
                  {report.by_product.map((row) => (
                    <tr key={`${row.product_id ?? 'x'}-${row.product_sku}`}>
                      <td><div className="primary-cell">{row.product_name}</div><div className="secondary-cell">{row.product_sku}</div></td>
                      <td className="text-right tnum">{row.units_sold}</td>
                      <td className="text-right tnum">{formatMoney(row.income)}</td>
                      <td className="text-right tnum cppm-val">{formatMoney(row.cost_of_goods_sold)}</td>
                      <td className="text-right tnum profit-text">{formatMoney(row.gross_profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </>}

      <section className="surface report-trace">
        <div className="report-section-heading">
          <h2>Trazabilidad de ventas del período</h2>
          <p className="page-subtitle">Expande una venta para ver sus líneas con el precio y el CPPM históricos.</p>
        </div>
        {loadingSales ? <div className="empty-state">Cargando ventas...</div> : sales.length ? <>
          {sales.map((sale) => (
            <details key={sale.id} className="report-sale">
              <summary>
                <strong>Venta {sale.id}</strong>
                <span className="date-cell">{saleDate(sale.created_at)}</span>
                <span>Ingreso: <strong>{formatMoney(sale.total)}</strong></span>
                <span className="cppm-val">CMV: {formatMoney(sale.cost_total)}</span>
                <span className="profit-text">Bruta: {formatMoney(sale.total - sale.cost_total)}</span>
              </summary>
              <div className="report-sale-lines">
                {sale.lines.map((line) => (
                  <div key={line.id}>
                    <span>{line.quantity} × <strong>{line.product_name}</strong> ({line.product_sku})</span>
                    <span>Precio hist: {formatMoney(line.unit_price)} · CPPM hist: {formatMoney(line.unit_cost)} · Bruta: {formatMoney(line.line_total - line.cost_total)}</span>
                  </div>
                ))}
              </div>
            </details>
          ))}
          <div className="table-footer pagination">
            <span>Mostrando {salesOffset + 1}–{salesOffset + sales.length} de {salesTotal}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={salesOffset === 0} onClick={() => setSalesOffset(Math.max(0, salesOffset - SALES_PAGE))}>Anterior</button>
              <button className="btn btn-secondary btn-sm" disabled={salesOffset + sales.length >= salesTotal} onClick={() => setSalesOffset(salesOffset + SALES_PAGE)}>Siguiente</button>
            </div>
          </div>
        </> : <div className="empty-state"><p>No hay ventas en este período.</p></div>}
      </section>

      {report && (
        <section className="surface inventory-report">
          <div className="section-heading">
            <div>
              <h2>Estado vigente del inventario</h2>
              <p className="page-subtitle">Existencias actuales, independientes del período seleccionado.</p>
            </div>
            <Link to="/reposicion" className="btn btn-secondary btn-sm">Ir a Reposición →</Link>
          </div>
          <div className="grid-3 demo-inventory-grid">
            <div><span className="field-label">Unidades disponibles hoy</span><strong>{report.inventory.total_units.toLocaleString('es-CO')}</strong></div>
            <div><span className="field-label">Productos con stock bajo</span><strong style={{ color: 'var(--sem-warn-fg)' }}>{report.inventory.low_stock}</strong></div>
            <div><span className="field-label">Productos agotados</span><strong style={{ color: 'var(--sem-crit-fg)' }}>{report.inventory.out_of_stock}</strong></div>
          </div>
          {report.inventory.low_stock_items.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Producto</th><th className="text-right">Existencias</th><th className="text-right">Stock mínimo</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  {report.inventory.low_stock_items.map((item) => (
                    <tr key={item.id}>
                      <td><Link to={`/productos/${item.id}`} className="primary-cell">{item.name}</Link><div className="secondary-cell">{item.sku}</div></td>
                      <td className="text-right tnum">{item.quantity} {item.unit}</td>
                      <td className="text-right tnum">{item.min_stock}</td>
                      <td>
                        <span className={`badge ${item.stock_condition === 'agotado' ? 'badge-crit' : 'badge-warn'}`}>
                          <span className="badge-dot" />{item.stock_condition === 'agotado' ? 'Agotado' : 'Stock bajo'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
