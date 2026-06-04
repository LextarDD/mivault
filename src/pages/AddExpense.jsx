import { useState, useEffect } from 'react'
import { useExpenses } from '../hooks/useExpenses'
import { useCategories } from '../hooks/useCategories'
import { CheckCircle, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'

let lastUsedDate = format(new Date(), 'yyyy-MM-dd')

export default function AddExpense() {
  const { addExpense }                                    = useExpenses()
  const { categories, getRoots, getChildren, getPath }   = useCategories()

  const [level1, setLevel1] = useState('')   // id categoría raíz
  const [level2, setLevel2] = useState('')   // id sub
  const [level3, setLevel3] = useState('')   // id subsub

  const [form, setForm] = useState({
    amount:       '',
    description:  '',
    date:         lastUsedDate,
    is_recurring: false,
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError]     = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  // Listas en cascada
  const roots    = getRoots()
  const subs     = level1 ? getChildren(level1) : []
  const subsubs  = level2 ? getChildren(level2) : []

  // Al cambiar nivel1, reset niveles inferiores
  const selectLevel1 = (id) => { setLevel1(id); setLevel2(''); setLevel3('') }
  const selectLevel2 = (id) => { setLevel2(id); setLevel3('') }
  const selectLevel3 = (id) => { setLevel3(id) }

  // Categoría final seleccionada = el nivel más profundo elegido
  const finalCategoryId = level3 || level2 || level1

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!finalCategoryId) return setError('Selecciona al menos una categoría.')
    if (!form.amount || Number(form.amount) <= 0) return setError('Introduce un importe válido.')

    setLoading(true)
    const { error } = await addExpense({
      ...form,
      category_id: finalCategoryId,
      amount: Number(form.amount),
    })

    if (error) {
      setError(error.message)
    } else {
      setSuccess(true)
      lastUsedDate = form.date
      setLevel1(''); setLevel2(''); setLevel3('')
      setForm({ amount: '', description: '', date: lastUsedDate, is_recurring: false })
      setTimeout(() => setSuccess(false), 3000)
    }
    setLoading(false)
  }

  return (
    <div className="max-w-lg space-y-8">
      <div>
        <h1 className="font-display text-3xl text-vault-text">Añadir gasto</h1>
        <p className="text-vault-text-muted text-sm mt-1 font-body">Registra un nuevo gasto en tu bóveda</p>
      </div>

      <div className="gold-line" />

      <div className="vault-card">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Nivel 1 — Categoría raíz */}
          <div>
            <label className="vault-label">Categoría</label>
            <div className="grid grid-cols-2 gap-2">
              {roots.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectLevel1(cat.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-body transition-all duration-200
                    ${level1 === cat.id
                      ? 'border-vault-gold/60 bg-vault-gold/10 text-vault-gold'
                      : 'border-vault-border text-vault-text-muted hover:border-vault-muted hover:text-vault-text'
                    }`}
                >
                  <span>{cat.icon}</span>
                  <span className="truncate">{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Nivel 2 — Subcategoría (solo si hay hijos) */}
          {level1 && subs.length > 0 && (
            <div className="animate-fade-in">
              <label className="vault-label flex items-center gap-1">
                <ChevronRight size={12} /> Subcategoría
                <span className="normal-case font-normal text-vault-text-muted">(opcional)</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {subs.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectLevel2(level2 === cat.id ? '' : cat.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-body transition-all duration-200
                      ${level2 === cat.id
                        ? 'border-vault-gold/60 bg-vault-gold/10 text-vault-gold'
                        : 'border-vault-border text-vault-text-muted hover:border-vault-muted hover:text-vault-text'
                      }`}
                  >
                    <span>{cat.icon}</span>
                    <span className="truncate">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Nivel 3 — Detalle (solo si hay hijos del nivel 2) */}
          {level2 && subsubs.length > 0 && (
            <div className="animate-fade-in">
              <label className="vault-label flex items-center gap-1">
                <ChevronRight size={12} /><ChevronRight size={12} /> Detalle
                <span className="normal-case font-normal text-vault-text-muted">(opcional)</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {subsubs.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectLevel3(level3 === cat.id ? '' : cat.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-body transition-all duration-200
                      ${level3 === cat.id
                        ? 'border-vault-gold/60 bg-vault-gold/10 text-vault-gold'
                        : 'border-vault-border text-vault-text-muted hover:border-vault-muted hover:text-vault-text'
                      }`}
                  >
                    <span>{cat.icon}</span>
                    <span className="truncate">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Ruta seleccionada */}
          {finalCategoryId && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-vault-gold/5 border border-vault-gold/20">
              <span className="text-xs text-vault-gold font-mono">
                {getPath(finalCategoryId)}
              </span>
            </div>
          )}

          {/* Importe */}
          <div>
            <label className="vault-label">Importe</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-vault-text-muted font-mono text-sm">€</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={form.amount}
                onChange={e => set('amount', e.target.value)}
                className="vault-input pl-7 font-mono"
              />
            </div>
          </div>

          {/* Fecha */}
          <div>
            <label className="vault-label">Fecha</label>
            <input
              type="date"
              value={form.date}
              onChange={e => set('date', e.target.value)}
              className="vault-input"
            />
          </div>

          {/* Descripción */}
          <div>
            <label className="vault-label">Descripción <span className="normal-case">(opcional)</span></label>
            <input
              type="text"
              placeholder="Ej: Supermercado Mercadona"
              value={form.description}
              onChange={e => set('description', e.target.value)}
              className="vault-input"
            />
          </div>

          {/* Recurrente */}
          <label className="flex items-center gap-3 cursor-pointer group">
            <div
              onClick={() => set('is_recurring', !form.is_recurring)}
              className={`w-10 h-5 rounded-full relative transition-colors duration-200 ${
                form.is_recurring ? 'bg-vault-gold' : 'bg-vault-border'
              }`}
            >
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                form.is_recurring ? 'translate-x-5' : 'translate-x-0.5'
              }`} />
            </div>
            <span className="text-sm font-body text-vault-text-muted group-hover:text-vault-text transition-colors">
              Gasto fijo / recurrente
            </span>
          </label>

          {error && <p className="text-red-400 text-xs font-body">{error}</p>}

          {success && (
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-body">
              <CheckCircle size={16} />
              <span>Gasto guardado correctamente</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="vault-btn-primary w-full">
            {loading ? 'Guardando...' : 'Guardar gasto'}
          </button>
        </form>
      </div>
    </div>
  )
}