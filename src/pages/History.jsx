import { useState, useMemo } from 'react'
import { useExpenses } from '../hooks/useExpenses'
import { useCategories } from '../hooks/useCategories'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Trash2, Pencil, Check, X, Repeat, Download, Upload, AlertTriangle, CreditCard } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import ImportBankModal from '../components/ImportBankModal'

function fmt(n) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: format(new Date(2024, i, 1), 'MMMM', { locale: es }),
}))

// ── Modal base ────────────────────────────────────────────────────────────────
function Modal({ open, onClose, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative vault-card w-full max-w-md animate-fade-in z-10">
        {children}
      </div>
    </div>
  )
}

// ── Modal confirmar eliminación individual ─────────────────────────────────────
function DeleteModal({ open, onClose, onConfirm, loading }) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-red-900/20 text-red-400"><AlertTriangle size={20} /></div>
        <h2 className="font-display text-xl text-vault-text">Eliminar gasto</h2>
      </div>
      <p className="text-vault-text-muted font-body text-sm mb-6">
        ¿Seguro que quieres eliminar este gasto? Esta acción no se puede deshacer.
      </p>
      <div className="flex gap-2 justify-end">
        <button onClick={onClose} className="vault-btn-ghost">Cancelar</button>
        <button onClick={onConfirm} disabled={loading}
          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-body transition-colors disabled:opacity-40">
          {loading ? 'Eliminando...' : 'Sí, eliminar'}
        </button>
      </div>
    </Modal>
  )
}

// ── Modal borrar todos ─────────────────────────────────────────────────────────
function DeleteAllModal({ open, onClose, onConfirm, loading }) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-red-900/20 text-red-400"><AlertTriangle size={20} /></div>
        <h2 className="font-display text-xl text-vault-text">Borrar todos los gastos</h2>
      </div>
      <p className="text-vault-text-muted font-body text-sm mb-2">
        Esto eliminará <strong className="text-vault-text">todos tus gastos</strong> de forma permanente.
      </p>
      <p className="text-red-400 font-body text-xs mb-6">⚠️ Esta acción es irreversible y no se puede deshacer.</p>
      <div className="flex gap-2 justify-end">
        <button onClick={onClose} className="vault-btn-ghost">Cancelar</button>
        <button onClick={onConfirm} disabled={loading}
          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-body transition-colors disabled:opacity-40">
          {loading ? 'Borrando...' : 'Sí, borrar todo'}
        </button>
      </div>
    </Modal>
  )
}

// ── Modal exportar CSV ─────────────────────────────────────────────────────────
function ExportModal({ open, onClose, onExport }) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-vault-gold/10 text-vault-gold"><Download size={20} /></div>
        <h2 className="font-display text-xl text-vault-text">Exportar gastos</h2>
      </div>
      <p className="text-vault-text-muted font-body text-sm mb-6">
        Se descargará un archivo CSV con todos tus gastos (todos los meses y años).
      </p>
      <div className="flex gap-2 justify-end">
        <button onClick={onClose} className="vault-btn-ghost">Cancelar</button>
        <button onClick={onExport} className="vault-btn-primary flex items-center gap-2">
          <Download size={14} /> Descargar CSV
        </button>
      </div>
    </Modal>
  )
}

// ── Modal importar CSV ─────────────────────────────────────────────────────────
function ImportModal({ open, onClose, onImport, importing, importResult }) {
  const [file, setFile] = useState(null)

  const handleImport = () => {
    if (file) onImport(file)
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-vault-gold/10 text-vault-gold"><Upload size={20} /></div>
        <h2 className="font-display text-xl text-vault-text">Importar gastos</h2>
      </div>
      <p className="text-vault-text-muted font-body text-sm mb-4">
        Sube un CSV exportado previamente desde Mi Vault. Los gastos se añadirán a los existentes.
      </p>
      <p className="text-vault-text-muted font-body text-xs mb-4">
        Formato esperado: <span className="font-mono text-vault-gold">fecha, categoría, descripción, importe, recurrente</span>
      </p>
      <input
        type="file"
        accept=".csv"
        onChange={e => setFile(e.target.files[0])}
        className="w-full text-sm font-body text-vault-text-muted mb-4
          file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0
          file:text-xs file:font-body file:bg-vault-border file:text-vault-text
          hover:file:bg-vault-gold/20 hover:file:text-vault-gold file:transition-colors"
      />
      {importResult && (
        <p className={`text-xs font-body mb-4 ${importResult.error ? 'text-red-400' : 'text-emerald-400'}`}>
          {importResult.message}
        </p>
      )}
      <div className="flex gap-2 justify-end">
        <button onClick={onClose} className="vault-btn-ghost">Cerrar</button>
        <button onClick={handleImport} disabled={!file || importing} className="vault-btn-primary flex items-center gap-2">
          <Upload size={14} /> {importing ? 'Importando...' : 'Importar'}
        </button>
      </div>
    </Modal>
  )
}

// ── Componente principal ───────────────────────────────────────────────────────
export default function History() {
  const now = new Date()
  const { user } = useAuth()
  const [month, setMonth]           = useState(now.getMonth() + 1)
  const [year, setYear]             = useState(now.getFullYear())
  const [categoryFilter, setCategoryFilter] = useState('')
  const [minAmount, setMinAmount]   = useState('')
  const [maxAmount, setMaxAmount]   = useState('')
  const [editingId, setEditingId]   = useState(null)
  const [editValues, setEditValues] = useState({})

  // Modales
  const [deleteTarget, setDeleteTarget]   = useState(null)
  const [deletingOne, setDeletingOne]     = useState(false)
  const [showDeleteAll, setShowDeleteAll] = useState(false)
  const [deletingAll, setDeletingAll]     = useState(false)
  const [showExport, setShowExport]       = useState(false)
  const [showImport, setShowImport]       = useState(false)
  const [importing, setImporting]         = useState(false)
  const [importResult, setImportResult]   = useState(null)
  const [showBankImport, setShowBankImport] = useState(false)

  const { expenses, loading, updateExpense, deleteExpense, refetch } = useExpenses({ month, year })
  const { categories, tree } = useCategories()

  // Lista de categorías aplanada con profundidad, para el selector con jerarquía
  const flattenTree = (nodes, depth = 0) =>
    nodes.flatMap(n => [{ ...n, depth }, ...flattenTree(n.children, depth + 1)])
  const categoryOptions = useMemo(() => flattenTree(tree), [tree])

  // IDs de una categoría + todas sus descendientes (para incluir subcategorías al filtrar)
  const getDescendantIds = (id) => {
    const ids = [id]
    const collect = (parentId) => {
      categories.filter(c => c.parent_id === parentId).forEach(c => { ids.push(c.id); collect(c.id) })
    }
    collect(id)
    return ids
  }
  const categoryIds = useMemo(
    () => categoryFilter ? new Set(getDescendantIds(categoryFilter)) : null,
    [categoryFilter, categories]
  )

  // ── Filtrado: categoría + rango de importe ────────────────────────────────
  const filteredExpenses = useMemo(() => expenses.filter(e => {
    if (categoryIds && !categoryIds.has(e.category_id)) return false
    const amount = Number(e.amount)
    if (minAmount !== '' && amount < Number(minAmount)) return false
    if (maxAmount !== '' && amount > Number(maxAmount)) return false
    return true
  }), [expenses, categoryIds, minAmount, maxAmount])

  const filteredTotal = filteredExpenses.reduce((s, e) => s + Number(e.amount), 0)
  const hasActiveFilters = categoryFilter !== '' || minAmount !== '' || maxAmount !== ''
  const clearFilters = () => { setCategoryFilter(''); setMinAmount(''); setMaxAmount('') }

  // ── Edición ────────────────────────────────────────────────────────────────
  const startEdit = (e) => {
    setEditingId(e.id)
    setEditValues({ amount: e.amount, description: e.description || '', date: e.date, category_id: e.category_id })
  }

  const saveEdit = async () => {
    await updateExpense(editingId, {
      amount: Number(editValues.amount),
      description: editValues.description,
      date: editValues.date,
      category_id: editValues.category_id,
    })
    setEditingId(null)
  }

  // ── Eliminar uno ───────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    setDeletingOne(true)
    await deleteExpense(deleteTarget)
    setDeletingOne(false)
    setDeleteTarget(null)
  }

  // ── Borrar todos ───────────────────────────────────────────────────────────
  const confirmDeleteAll = async () => {
    setDeletingAll(true)
    await supabase.from('expenses').delete().eq('user_id', user.id)
    setDeletingAll(false)
    setShowDeleteAll(false)
    refetch()
  }

  // ── Exportar CSV ───────────────────────────────────────────────────────────
  const handleExport = async () => {
    const { data } = await supabase
      .from('expenses')
      .select('*, categories(name)')
      .eq('user_id', user.id)
      .order('date', { ascending: false })

    const header = 'fecha,categoria,descripcion,importe,recurrente'
    const rows = data.map(e =>
      [
        e.date,
        e.categories?.name || '',
        `"${(e.description || '').replace(/"/g, '""')}"`,
        e.amount,
        e.is_recurring ? 'si' : 'no',
      ].join(',')
    )

    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `mi-vault-gastos-${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setShowExport(false)
  }

  // ── Importar CSV ───────────────────────────────────────────────────────────
  const handleImport = async (file) => {
    setImporting(true)
    setImportResult(null)

    const text = await file.text()
    const lines = text.trim().split('\n').slice(1) // saltar cabecera

    let ok = 0, fail = 0
    for (const line of lines) {
      // Parsear CSV respetando campos entre comillas
      const cols = []
      let current = ''
      let inQuotes = false
      for (const char of line) {
        if (char === '"') { inQuotes = !inQuotes }
        else if (char === ',' && !inQuotes) { cols.push(current.trim()); current = '' }
        else { current += char }
      }
      cols.push(current.trim())

      const [date, catName, description, amount, recurring] = cols
      if (!date || !catName || !amount) { fail++; continue }

      // Buscar categoría por nombre
      const cat = categories.find(c => c.name.toLowerCase() === catName.toLowerCase())
      if (!cat) { fail++; continue }

      const { error } = await supabase.from('expenses').insert({
        user_id:      user.id,
        category_id:  cat.id,
        date,
        description:  description || '',
        amount:       parseFloat(amount),
        is_recurring: recurring?.toLowerCase() === 'si',
      })
      if (error) fail++; else ok++
    }

    setImportResult({
      error: fail > 0 && ok === 0,
      message: `✓ ${ok} gastos importados${fail > 0 ? ` · ${fail} líneas con error` : ''}`,
    })
    setImporting(false)
    refetch()
  }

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
          <h1 className="font-display text-3xl text-vault-text">Historial de gastos</h1>
          <p className="text-vault-text-muted text-sm mt-1 font-body">
            {filteredExpenses.length} gastos · Total {fmt(filteredTotal)}
            {hasActiveFilters && <span className="text-vault-gold"> · filtrado</span>}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Acciones globales */}
          <button onClick={() => setShowExport(true)}
            className="vault-btn-ghost flex items-center gap-1.5 border border-vault-border">
            <Download size={14} /> Exportar
          </button>
          <button onClick={() => { setImportResult(null); setShowImport(true) }}
            className="vault-btn-ghost flex items-center gap-1.5 border border-vault-border">
            <Upload size={14} /> Importar CSV
          </button>
          <button onClick={() => setShowBankImport(true)}
            className="vault-btn-ghost flex items-center gap-1.5 border border-vault-gold/30 text-vault-gold hover:bg-vault-gold/10">
            <CreditCard size={14} /> Importar banco
          </button>
          <button onClick={() => setShowDeleteAll(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-900/40
              text-red-400 hover:bg-red-900/20 text-sm font-body transition-all">
            <Trash2 size={14} /> Borrar todo
          </button>

          {/* Filtros de período */}
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="vault-input w-auto capitalize">
            {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="vault-input w-auto">
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Filtros de categoría e importe */}
      <div className="vault-card flex items-center gap-3 flex-wrap py-4">
        <div>
          <label className="vault-label">Categoría</label>
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="vault-input w-auto min-w-[12rem]"
          >
            <option value="">Todas las categorías</option>
            {categoryOptions.map(c => (
              <option key={c.id} value={c.id}>
                {' '.repeat(c.depth * 2)}{c.icon} {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="vault-label">Importe mínimo</label>
          <input
            type="number" step="0.01" min="0" placeholder="0,00"
            value={minAmount} onChange={e => setMinAmount(e.target.value)}
            className="vault-input w-28 font-mono text-sm"
          />
        </div>

        <div className="text-vault-text-muted self-end pb-2.5 font-body text-sm">–</div>

        <div>
          <label className="vault-label">Importe máximo</label>
          <input
            type="number" step="0.01" min="0" placeholder="Sin límite"
            value={maxAmount} onChange={e => setMaxAmount(e.target.value)}
            className="vault-input w-28 font-mono text-sm"
          />
        </div>

        {hasActiveFilters && (
          <button onClick={clearFilters} className="vault-btn-ghost flex items-center gap-1.5 self-end mb-0.5">
            <X size={14} /> Limpiar filtros
          </button>
        )}

        <div className="ml-auto self-end mb-0.5 text-right">
          <p className="vault-label">Total</p>
          <p className="font-mono text-lg text-vault-gold">{fmt(filteredTotal)}</p>
        </div>
      </div>

      <div className="gold-line" />

      {/* Tabla */}
      {filteredExpenses.length === 0 ? (
        <div className="vault-card flex flex-col items-center justify-center py-16 text-vault-text-muted">
          <span className="text-4xl mb-3">🗂️</span>
          <p className="font-body">
            {hasActiveFilters ? 'Ningún gasto coincide con los filtros' : 'No hay gastos en este período'}
          </p>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="vault-btn-ghost text-xs mt-2">Limpiar filtros</button>
          )}
        </div>
      ) : (
        <div className="vault-card p-0 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-vault-border">
                {['Fecha', 'Categoría', 'Descripción', 'Importe', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-body font-medium text-vault-text-muted uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((e) => (
                <tr key={e.id} className="border-b border-vault-border/50 hover:bg-vault-border/20 transition-colors group">
                  {editingId === e.id ? (
                    <>
                      <td className="px-4 py-2">
                        <input type="date" value={editValues.date} onChange={ev => setEditValues(v => ({ ...v, date: ev.target.value }))} className="vault-input text-xs" />
                      </td>
                      <td className="px-4 py-2">
                        <select value={editValues.category_id} onChange={ev => setEditValues(v => ({ ...v, category_id: ev.target.value }))} className="vault-input text-xs">
                          {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input type="text" value={editValues.description} onChange={ev => setEditValues(v => ({ ...v, description: ev.target.value }))} className="vault-input text-xs" />
                      </td>
                      <td className="px-4 py-2">
                        <input type="number" step="0.01" value={editValues.amount} onChange={ev => setEditValues(v => ({ ...v, amount: ev.target.value }))} className="vault-input text-xs font-mono w-28" />
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex gap-1">
                          <button onClick={saveEdit} className="p-1.5 rounded hover:bg-emerald-900/30 text-emerald-400"><Check size={14} /></button>
                          <button onClick={() => setEditingId(null)} className="p-1.5 rounded hover:bg-red-900/20 text-red-400"><X size={14} /></button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 text-sm font-body text-vault-text-muted whitespace-nowrap">
                        {format(new Date(e.date + 'T00:00:00'), "d MMM yyyy", { locale: es })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1.5 text-sm font-body">
                          <span>{e.categories?.icon}</span>
                          <span className="px-2 py-0.5 rounded-full text-xs"
                            style={{ background: e.categories?.color + '22', color: e.categories?.color }}>
                            {e.categories?.name}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-body text-vault-text">
                        {e.description || <span className="text-vault-text-muted italic">—</span>}
                        {e.is_recurring && <Repeat size={12} className="inline ml-1.5 text-vault-gold" />}
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-vault-text whitespace-nowrap">
                        {fmt(e.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => startEdit(e)} className="p-1.5 rounded hover:bg-vault-border text-vault-text-muted hover:text-vault-text">
                            <Pencil size={13} />
                          </button>
                          <button onClick={() => setDeleteTarget(e.id)} className="p-1.5 rounded hover:bg-red-900/20 text-vault-text-muted hover:text-red-400">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modales */}
      <DeleteModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deletingOne}
      />
      <DeleteAllModal
        open={showDeleteAll}
        onClose={() => setShowDeleteAll(false)}
        onConfirm={confirmDeleteAll}
        loading={deletingAll}
      />
      <ExportModal
        open={showExport}
        onClose={() => setShowExport(false)}
        onExport={handleExport}
      />
      <ImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImport={handleImport}
        importing={importing}
        importResult={importResult}
      />
      <ImportBankModal
        open={showBankImport}
        onClose={() => setShowBankImport(false)}
        onDone={() => { setShowBankImport(false); refetch() }}
      />
    </div>
  )
}