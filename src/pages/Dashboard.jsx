import { useState, useMemo } from 'react'
import { useExpenses } from '../hooks/useExpenses'
import { useCategories } from '../hooks/useCategories'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line,
  AreaChart, Area,
} from 'recharts'
import { TrendingDown, Repeat, Tag, ChevronDown, ChevronRight, CheckSquare, Square } from 'lucide-react'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'
import { es } from 'date-fns/locale'

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: format(new Date(2024, i, 1), 'MMMM', { locale: es }),
}))

function fmt(n) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}
function fmtShort(n) {
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k €'
  return n.toFixed(0) + ' €'
}

const CHART_TYPES = [
  { id: 'pie',     label: '🥧 Circular',       desc: 'Distribución del período' },
  { id: 'bar',     label: '📊 Barras',          desc: 'Comparar categorías' },
  { id: 'line',    label: '📈 Línea',           desc: 'Evolución mensual' },
  { id: 'stacked', label: '🌊 Apiladas',        desc: 'Total + composición' },
]

// ── Tooltip personalizado ──────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-vault-surface/90 backdrop-blur-xl border border-white/[0.08] rounded-xl p-3 shadow-mac-sm">
      {label && <p className="text-xs text-vault-text-muted font-body mb-2 capitalize">{label}</p>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-sm font-body">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="text-vault-text-muted">{p.name}:</span>
          <span className="text-vault-text font-mono">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

// ── Nodo de categoría en el filtro ────────────────────────────────────────────
function CategoryFilterNode({ node, checked, onToggle, depth = 0, getTotal }) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = node.children?.length > 0
  const isChecked = checked.has(node.id)
  const total = getTotal(node)

  if (total === 0 && depth > 0) return null // ocultar subcats sin gasto

  return (
    <div className={depth > 0 ? 'ml-4' : ''}>
      <div
        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer
          transition-colors hover:bg-white/[0.05] group
          ${isChecked ? '' : 'opacity-50'}`}
        onClick={() => onToggle(node.id)}
      >
        <div className="text-vault-text-muted shrink-0">
          {isChecked
            ? <CheckSquare size={14} className="text-vault-gold" />
            : <Square size={14} />
          }
        </div>

        {hasChildren && (
          <button
            onClick={e => { e.stopPropagation(); setExpanded(v => !v) }}
            className="text-vault-text-muted hover:text-vault-text shrink-0"
          >
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        )}
        {!hasChildren && <div className="w-3 shrink-0" />}

        <span className="text-base shrink-0">{node.icon}</span>
        <span className="text-xs font-body text-vault-text flex-1 truncate">{node.name}</span>
        {total > 0 && (
          <span className="text-xs font-mono text-vault-text-muted shrink-0">{fmt(total)}</span>
        )}
      </div>

      {hasChildren && expanded && (
        <div>
          {node.children.map(child => (
            <CategoryFilterNode
              key={child.id}
              node={child}
              checked={checked}
              onToggle={onToggle}
              depth={depth + 1}
              getTotal={getTotal}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const now = new Date()
  const [month, setMonth]       = useState(now.getMonth() + 1)
  const [year, setYear]         = useState(now.getFullYear())
  const [chartType, setChartType] = useState('pie')

  const { expenses, total, loading } = useExpenses({ month, year })
  const { tree, categories, getPath } = useCategories()

  // Rango de 6 meses que termina en el mes seleccionado (para gráficas históricas)
  const historicalFrom = useMemo(() =>
    format(startOfMonth(subMonths(new Date(year, month - 1, 1), 5)), 'yyyy-MM-dd'),
    [month, year]
  )
  const historicalTo = useMemo(() =>
    format(endOfMonth(new Date(year, month - 1, 1)), 'yyyy-MM-dd'),
    [month, year]
  )
  const { expenses: historicalExpenses } = useExpenses({ from: historicalFrom, to: historicalTo })

  // Totales por categoría (id → amount)
  const totalsByCategory = useMemo(() => {
    const map = {}
    expenses.forEach(e => {
      if (!e.category_id) return
      map[e.category_id] = (map[e.category_id] || 0) + Number(e.amount)
    })
    return map
  }, [expenses])

  // Categorías raíz que tienen gastos (directos o en hijos)
  const getNodeTotal = (node) => {
    let t = totalsByCategory[node.id] || 0
    node.children?.forEach(c => { t += getNodeTotal(c) })
    return t
  }

  const rootsWithData = useMemo(() =>
    tree.filter(n => getNodeTotal(n) > 0),
    [tree, totalsByCategory]
  )

  // Estado de checkboxes — iniciar con todos marcados
  const allIds = useMemo(() => categories.map(c => c.id), [categories])
  const [checked, setChecked] = useState(() => new Set(allIds))

  // Sincronizar cuando carguen categorías
  useMemo(() => {
    setChecked(new Set(allIds))
  }, [allIds.join(',')])

  const toggleAll = () => {
    if (checked.size === allIds.length) setChecked(new Set())
    else setChecked(new Set(allIds))
  }

  const toggleOne = (id) => {
    const next = new Set(checked)
    // Al marcar/desmarcar una raíz, aplica a todos sus hijos
    const node = categories.find(c => c.id === id)
    const idsToToggle = [id]
    const collectChildren = (nodes) => {
      nodes?.forEach(n => { idsToToggle.push(n.id); collectChildren(n.children) })
    }
    const treeNode = tree.find(n => n.id === id) ||
      tree.flatMap(n => n.children || []).find(n => n.id === id)
    if (treeNode) collectChildren(treeNode.children)

    if (next.has(id)) idsToToggle.forEach(i => next.delete(i))
    else idsToToggle.forEach(i => next.add(i))
    setChecked(next)
  }

  // Gastos filtrados
  const filteredExpenses = useMemo(() =>
    expenses.filter(e => checked.has(e.category_id)),
    [expenses, checked]
  )
  const filteredTotal = filteredExpenses.reduce((s, e) => s + Number(e.amount), 0)

  // Datos para gráfica circular y barras (por categoría raíz, filtrada)
  const pieData = useMemo(() => {
    const map = {}
    filteredExpenses.forEach(e => {
      // Subir al nivel raíz
      let cat = categories.find(c => c.id === e.category_id)
      while (cat?.parent_id) cat = categories.find(c => c.id === cat.parent_id)
      if (!cat) return
      if (!map[cat.id]) map[cat.id] = { name: cat.name, value: 0, color: cat.color, icon: cat.icon }
      map[cat.id].value += Number(e.amount)
    })
    return Object.values(map).sort((a, b) => b.value - a.value)
  }, [filteredExpenses, categories])

  // Datos para gráfica de línea/apilada — 6 meses históricos hasta el mes seleccionado
  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(year, month - 1, 1), 5 - i)
      return {
        label: format(d, 'MMM', { locale: es }),
        from: format(startOfMonth(d), 'yyyy-MM-dd'),
        to: format(endOfMonth(d), 'yyyy-MM-dd'),
      }
    })

    // Todas las categorías raíz con gastos en el período histórico (respetando checkboxes)
    const historicalFiltered = historicalExpenses.filter(e => checked.has(e.category_id))

    // Recolectar categorías raíz presentes en el histórico
    const rootsInHistory = {}
    historicalFiltered.forEach(e => {
      let cat = categories.find(c => c.id === e.category_id)
      while (cat?.parent_id) cat = categories.find(c => c.id === cat.parent_id)
      if (cat && !rootsInHistory[cat.id]) rootsInHistory[cat.id] = { name: cat.name, color: cat.color, icon: cat.icon }
    })

    const rows = months.map(m => {
      const row = { mes: m.label }
      Object.values(rootsInHistory).forEach(cat => { row[cat.name] = 0 })

      historicalFiltered
        .filter(e => e.date >= m.from && e.date <= m.to)
        .forEach(e => {
          let cat = categories.find(c => c.id === e.category_id)
          while (cat?.parent_id) cat = categories.find(c => c.id === cat.parent_id)
          if (cat) row[cat.name] = (row[cat.name] || 0) + Number(e.amount)
        })
      return row
    })

    return { rows, cats: Object.values(rootsInHistory) }
  }, [historicalExpenses, checked, categories, month, year])

  // KPIs
  const recurring = expenses.filter(e => e.is_recurring)
  const recurringTotal = recurring.reduce((s, e) => s + Number(e.amount), 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-vault-gold/40 border-t-vault-gold rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl text-vault-text">Estado general</h1>
          <p className="text-vault-text-muted text-sm mt-1 font-body">
            Resumen de tus gastos del período seleccionado
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="vault-input w-auto capitalize">
            {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="vault-input w-auto">
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="gold-line" />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<TrendingDown size={18} />} label="Total gastado" value={fmt(filteredTotal)} accent />
        <StatCard icon={<Tag size={18} />} label="Nº de gastos" value={filteredExpenses.length} />
        <StatCard icon={<Repeat size={18} />} label="Gastos fijos" value={fmt(recurringTotal)} />
      </div>

      {/* Panel principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Gráfica — ocupa 2/3 */}
        <div className="lg:col-span-2 vault-card space-y-4">
          {/* Selector tipo de gráfica — segmented control estilo macOS */}
          <div className="mac-segment flex-wrap">
            {CHART_TYPES.map(ct => (
              <button
                key={ct.id}
                onClick={() => setChartType(ct.id)}
                className={`mac-segment-btn ${chartType === ct.id ? 'is-active' : 'hover:text-vault-text'}`}
                title={ct.desc}
              >
                {ct.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-vault-text-muted font-body">
            {CHART_TYPES.find(c => c.id === chartType)?.desc}
            {checked.size < allIds.length && (
              <span className="ml-2 text-vault-gold">· filtrando {pieData.length} categorías</span>
            )}
          </div>

          {pieData.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              {/* Circular */}
              {chartType === 'pie' && (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" cx="50%" cy="50%"
                      outerRadius={110} innerRadius={50} strokeWidth={0} paddingAngle={2}>
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} opacity={0.9} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              )}

              {/* Barras */}
              {chartType === 'bar' && (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={pieData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2a" />
                    <XAxis dataKey="name" tick={{ fill: '#7a7a9a', fontSize: 11, fontFamily: 'DM Sans' }} />
                    <YAxis tickFormatter={fmtShort} tick={{ fill: '#7a7a9a', fontSize: 11, fontFamily: 'DM Mono' }} width={55} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" name="Importe" radius={[6, 6, 0, 0]}>
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} opacity={0.85} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}

              {/* Línea — evolución 6 meses históricos */}
              {chartType === 'line' && (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={monthlyData.rows} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2a" />
                    <XAxis dataKey="mes" tick={{ fill: '#7a7a9a', fontSize: 11, fontFamily: 'DM Sans' }} />
                    <YAxis tickFormatter={fmtShort} tick={{ fill: '#7a7a9a', fontSize: 11, fontFamily: 'DM Mono' }} width={55} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'DM Sans', color: '#7a7a9a' }} />
                    {monthlyData.cats.map((cat) => (
                      <Line key={cat.name} type="monotone" dataKey={cat.name}
                        stroke={cat.color} strokeWidth={2} dot={{ r: 3, fill: cat.color }}
                        activeDot={{ r: 5 }} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              )}

              {/* Apiladas — evolución 6 meses históricos */}
              {chartType === 'stacked' && (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={monthlyData.rows} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2a" />
                    <XAxis dataKey="mes" tick={{ fill: '#7a7a9a', fontSize: 11, fontFamily: 'DM Sans' }} />
                    <YAxis tickFormatter={fmtShort} tick={{ fill: '#7a7a9a', fontSize: 11, fontFamily: 'DM Mono' }} width={55} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'DM Sans', color: '#7a7a9a' }} />
                    {monthlyData.cats.map((cat) => (
                      <Area key={cat.name} type="monotone" dataKey={cat.name}
                        stackId="1" stroke={cat.color} fill={cat.color}
                        fillOpacity={0.6} strokeWidth={1.5} />
                    ))}
                  </AreaChart>
                </ResponsiveContainer>
              )}

              {/* Leyenda circular */}
              {chartType === 'pie' && (
                <div className="space-y-2 mt-2">
                  {pieData.map(c => (
                    <div key={c.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                        <span className="text-sm font-body text-vault-text-muted">{c.icon} {c.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-vault-text-muted font-body">
                          {filteredTotal > 0 ? ((c.value / filteredTotal) * 100).toFixed(1) : 0}%
                        </span>
                        <span className="text-sm font-mono text-vault-text">{fmt(c.value)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Filtro de categorías — 1/3 */}
        <div className="vault-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg text-vault-text">Categorías</h2>
            <button
              onClick={toggleAll}
              className="text-xs font-body text-vault-text-muted hover:text-vault-gold transition-colors"
            >
              {checked.size === allIds.length ? 'Desmarcar todo' : 'Marcar todo'}
            </button>
          </div>

          <div className="gold-line" />

          {rootsWithData.length === 0 ? (
            <p className="text-xs text-vault-text-muted font-body py-4 text-center">
              Sin gastos en este período
            </p>
          ) : (
            <div className="space-y-0.5 max-h-80 overflow-y-auto pr-1">
              {rootsWithData.map(node => (
                <CategoryFilterNode
                  key={node.id}
                  node={node}
                  checked={checked}
                  onToggle={toggleOne}
                  depth={0}
                  getTotal={getNodeTotal}
                />
              ))}
            </div>
          )}

          {/* Total filtrado */}
          <div className="gold-line" />
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-body text-vault-text-muted">Seleccionado</span>
            <span className="text-sm font-mono text-vault-gold">{fmt(filteredTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, accent }) {
  return (
    <div className={`vault-card flex items-center gap-4 ${accent ? 'border-vault-gold/25' : ''}`}>
      <div className={`p-2.5 rounded-xl shadow-mac-inset ${accent ? 'bg-gradient-to-b from-vault-gold/25 to-vault-gold/10 text-vault-gold' : 'bg-white/[0.05] text-vault-text-muted'}`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-vault-text-muted font-body uppercase tracking-wider">{label}</p>
        <p className={`font-mono text-xl mt-0.5 ${accent ? 'text-vault-gold' : 'text-vault-text'}`}>{value}</p>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-52 text-vault-text-muted">
      <span className="text-3xl mb-2 opacity-40">📊</span>
      <p className="text-sm font-body">Sin gastos en este período</p>
    </div>
  )
}