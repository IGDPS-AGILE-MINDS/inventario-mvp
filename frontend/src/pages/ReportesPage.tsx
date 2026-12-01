import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatMoney } from '../utils/formatMoney'

const series = [
  { label: 'Sem 1', income: 1480000, cost: 890000, profit: 590000 },
  { label: 'Sem 2', income: 1760000, cost: 1030000, profit: 730000 },
  { label: 'Sem 3', income: 1620000, cost: 965000, profit: 655000 },
  { label: 'Sem 4', income: 1940000, cost: 1120000, profit: 820000 },
]
const sales = [
  { id: 'VTA-2026-0147', date: '2026-11-30 15:42', total: 112300, cost: 67600, profit: 44700, lines: [{ name: 'Café Molido Origen 500g', qty: 3, price: 29500, cppm: 18400 }, { name: 'Bombillo LED 12W Luz Neutra', qty: 2, price: 11900, cppm: 6200 }] },
  { id: 'VTA-2026-0146', date: '2026-11-29 14:18', total: 131800, cost: 82200, profit: 49600, lines: [{ name: 'Sellador Silicona Neutra 300ml', qty: 4, price: 23500, cppm: 14800 }, { name: 'Cinta Industrial 3M 48mm x 50m', qty: 2, price: 18900, cppm: 11500 }] },
]
export default function ReportesPage() {
  const [period, setPeriod] = useState('Últimos 30 días')
  return <div className="view-enter">
    <div className="page-header"><div><h1>Reportes</h1><p className="page-subtitle">Consolidado de ventas por período y estado vigente del inventario.</p></div><div className="segmented">{['Últimos 7 días', 'Últimos 30 días', 'Trimestre actual'].map((label) => <button key={label} className={`seg-btn${period === label ? ' active' : ''}`} onClick={() => setPeriod(label)}>{label}</button>)}</div></div>
    <div className="notice notice-warn demo-disclaimer" role="note">Vista de demostración. Las cifras y gráficas son ilustrativas; todavía no provienen de ventas registradas.</div>
    <section className="petrol-band demo-report-grid">
      <div className="petrol-metric"><div className="petrol-label">Ingresos del período</div><div className="petrol-value">$6.800.000</div><div className="petrol-sub">{period}</div></div>
      <div className="petrol-metric"><div className="petrol-label">Costo de mercancía vendida (CMV)</div><div className="petrol-value" style={{ color: '#A5B4FC' }}>$4.005.000</div><div className="petrol-sub">CPPM histórico de demostración</div></div>
      <div className="petrol-metric"><div className="petrol-label">Ganancia bruta estimada</div><div className="petrol-value" style={{ color: '#6EE7B7' }}>$2.795.000</div><div className="petrol-sub">Margen bruto ilustrativo: 41,1%</div></div>
    </section>
    <p className="page-subtitle report-explanation">La ganancia bruta estimada usa costos históricos de muestra. No representa utilidad neta ni descuenta gastos operativos.</p>
    <section className="surface report-chart">
      <div className="report-chart-head"><h2>Evolución semanal: Ingresos, CMV y Ganancia bruta</h2><div className="chart-legend"><span><i className="legend-income" />Ingresos</span><span><i className="legend-cost" />CMV</span><span><i className="legend-profit" />Ganancia bruta</span></div></div>
      <svg viewBox="0 0 640 170" role="img" aria-label="Gráfico demostrativo de ingresos, costos y ganancia por semana"><line x1="20" y1="140" x2="620" y2="140" stroke="#E2E8F0" />{series.map((week, index) => { const x = 55 + index * 150; return <g key={week.label}><rect x={x} y={140 - week.income / 2000000 * 115} width="26" height={week.income / 2000000 * 115} rx="3" fill="#0B1F24"><title>{week.label}: ingresos {formatMoney(week.income)}</title></rect><rect x={x + 30} y={140 - week.cost / 2000000 * 115} width="26" height={week.cost / 2000000 * 115} rx="3" fill="#3142C6"><title>CMV {formatMoney(week.cost)}</title></rect><rect x={x + 60} y={140 - week.profit / 2000000 * 115} width="26" height={week.profit / 2000000 * 115} rx="3" fill="#00876C"><title>Ganancia {formatMoney(week.profit)}</title></rect><text x={x + 43} y="160" textAnchor="middle" fontFamily="Inter" fontSize="12" fill="#475569">{week.label}</text></g>})}</svg>
    </section>
    <section className="surface report-trace">
      <div className="report-section-heading"><h2>Trazabilidad de ventas del período</h2><p className="page-subtitle">Expande una venta para ver las líneas y costos históricos demostrativos.</p></div>
      {sales.map((sale) => <details key={sale.id} className="report-sale"><summary><strong>{sale.id}</strong><span className="date-cell">{sale.date}</span><span>Ingreso: <strong>{formatMoney(sale.total)}</strong></span><span className="cppm-val">CMV: {formatMoney(sale.cost)}</span><span className="profit-text">Bruta: {formatMoney(sale.profit)}</span></summary><div className="report-sale-lines">{sale.lines.map((line) => <div key={line.name}><span>{line.qty} × <strong>{line.name}</strong></span><span>Precio hist: {formatMoney(line.price)} · CPPM hist: {formatMoney(line.cppm)} · Bruta: {formatMoney((line.price - line.cppm) * line.qty)}</span></div>)}</div></details>)}
    </section>
    <section className="surface inventory-report"><div className="section-heading"><div><h2>Estado vigente del inventario</h2><p className="page-subtitle">Indicadores ilustrativos, independientes del período seleccionado.</p></div><Link to="/reposicion" className="btn btn-secondary btn-sm">Ir a Reposición →</Link></div><div className="grid-3 demo-inventory-grid"><div><span className="field-label">Unidades disponibles hoy</span><strong>124</strong></div><div><span className="field-label">Productos con stock bajo</span><strong>4</strong></div><div><span className="field-label">Productos agotados</span><strong>2</strong></div></div></section>
  </div>
}
