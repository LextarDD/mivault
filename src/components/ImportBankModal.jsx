import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useCategories } from '../hooks/useCategories'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { Upload, X, Check, Sparkles, ChevronDown, ChevronRight } from 'lucide-react'

function fmt(n) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

const S = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 9999,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '1rem', boxSizing: 'border-box',
  },
  backdrop: { position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.85)' },
  modal: (wide) => ({
    position: 'relative', zIndex: 1,
    width: '100%', maxWidth: wide ? '1000px' : '480px',
    maxHeight: 'calc(100vh - 2rem)',
    display: 'flex', flexDirection: 'column',
    background: '#111118', border: '1px solid #1e1e2a',
    borderRadius: '12px', overflow: 'hidden',
    boxSizing: 'border-box',
  }),
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 24px 16px', borderBottom: '1px solid #1e1e2a', flexShrink: 0,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '12px' },
  iconBox: { padding: '8px', borderRadius: '8px', background: 'rgba(201,168,76,0.1)', color: '#c9a84c', display: 'flex' },
  title: { fontFamily: '"Cormorant Garamond", serif', fontSize: '20px', color: '#e8e8f0', margin: 0 },
  subtitle: { fontFamily: '"DM Sans", sans-serif', fontSize: '11px', color: '#7a7a9a', margin: 0 },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#7a7a9a', padding: '4px', display: 'flex' },
  th: {
    textAlign: 'left', padding: '8px 8px 8px 0',
    fontFamily: '"DM Sans", sans-serif', fontSize: '10px',
    color: '#7a7a9a', textTransform: 'uppercase', letterSpacing: '0.05em',
    borderBottom: '1px solid #1e1e2a', position: 'sticky', top: 0,
    background: '#111118', whiteSpace: 'nowrap',
  },
  td: { padding: '6px 8px 6px 0', borderBottom: '1px solid rgba(30,30,42,0.5)', verticalAlign: 'middle' },
  btnPrimary: {
    background: '#c9a84c', color: '#0a0a0f', border: 'none',
    borderRadius: '8px', padding: '8px 16px', cursor: 'pointer',
    fontFamily: '"DM Sans", sans-serif', fontSize: '13px', fontWeight: 500,
    display: 'flex', alignItems: 'center', gap: '6px',
  },
  btnGhost: {
    background: 'none', border: 'none', cursor: 'pointer',
    fontFamily: '"DM Sans", sans-serif', fontSize: '13px',
    color: '#7a7a9a', padding: '8px 12px', borderRadius: '8px',
  },
}

// ── Árbol de categorías (panel derecho) ────────────────────────────────────────
function CategoryTree({ tree, onSelect }) {
  const [expanded, setExpanded] = useState({})

  const toggle = (id) => setExpanded(v => ({ ...v, [id]: !v[id] }))

  const renderNode = (node, depth = 0) => {
    const hasChildren = node.children?.length > 0
    const isExpanded = expanded[node.id] !== false // expandido por defecto

    return (
      <div key={node.id}>
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: `5px 8px 5px ${8 + depth * 14}px`,
            cursor: 'pointer', borderRadius: '6px',
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(201,168,76,0.08)'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          {/* Expand toggle */}
          <span
            onClick={() => hasChildren && toggle(node.id)}
            style={{ color: '#4a4a6a', display: 'flex', flexShrink: 0, width: '14px' }}
          >
            {hasChildren
              ? (isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />)
              : null
            }
          </span>

          {/* Categoría clickable */}
          <span
            onClick={() => onSelect(node.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', flex: 1,
              fontFamily: '"DM Sans", sans-serif',
              fontSize: depth === 0 ? '12px' : '11px',
              fontWeight: depth === 0 ? 500 : 400,
              color: depth === 0 ? '#e8e8f0' : '#a0a0c0',
            }}
          >
            <span style={{ fontSize: '14px' }}>{node.icon}</span>
            <span>{node.name}</span>
          </span>
        </div>

        {hasChildren && isExpanded && (
          <div>{node.children.map(child => renderNode(child, depth + 1))}</div>
        )}
      </div>
    )
  }

  return (
    <div style={{ overflowY: 'auto', flex: 1, padding: '4px 0' }}>
      {tree.map(node => renderNode(node))}
    </div>
  )
}

// ── parseXLS ───────────────────────────────────────────────────────────────────
async function parseXLS(file) {
  const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.20.2/package/xlsx.mjs')
  const buffer = await file.arrayBuffer()
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })

  let headerRow = -1
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().includes('fecha')) { headerRow = i; break }
  }
  if (headerRow === -1) throw new Error('No se encontró la cabecera del extracto')

  const data = []
  for (let i = headerRow + 1; i < rows.length; i++) {
    const row = rows[i]
    if (!row[0]) continue
    let dateStr = ''
    const rawDate = row[0]
    if (rawDate instanceof Date) {
      dateStr = rawDate.toISOString().split('T')[0]
    } else {
      const parts = String(rawDate).split('/')
      if (parts.length === 3) dateStr = `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`
    }
    const comercio = String(row[2] || '').trim()
    const importeRaw = String(row[4] || '').replace(',', '.').replace(/[^\d.-]/g, '')
    const importe = parseFloat(importeRaw)
    if (!dateStr || isNaN(importe) || importe >= 0) continue
    data.push({ date: dateStr, comercio, amount: Math.abs(importe) })
  }
  return data
}

// ── Componente principal ───────────────────────────────────────────────────────
export default function ImportBankModal({ open, onClose, onDone }) {
  const { user } = useAuth()
  const { categories, tree } = useCategories()
  const fileRef = useRef()

  const [step, setStep]             = useState('upload')
  const [rows, setRows]             = useState([])
  const [selectedRow, setSelectedRow] = useState(null) // id de fila seleccionada
  const [loading, setLoading]       = useState(false)
  const [aiLoading, setAiLoading]   = useState(false)
  const [aiProgress, setAiProgress] = useState(0)
  const [error, setError]           = useState('')
  const [saved, setSaved]           = useState(0)
  const rowRefs = useRef({})

  const reset = () => {
    setStep('upload'); setRows([]); setError(''); setSaved(0)
    setAiLoading(false); setAiProgress(0); setSelectedRow(null)
    if (fileRef.current) fileRef.current.value = ''
  }
  const handleClose = () => { reset(); onClose() }

  // Saltar a la siguiente fila sin categoría
  const jumpToNext = (currentId, updatedRows) => {
    const list = updatedRows || rows
    const currentIdx = list.findIndex(r => r.id === currentId)
    // Buscar desde currentIdx+1 en adelante, luego desde el principio
    const rest = [...list.slice(currentIdx + 1), ...list.slice(0, currentIdx)]
    const next = rest.find(r => !r.skip && !r.category_id)
    if (next) {
      setSelectedRow(next.id)
      // Scroll a la fila
      setTimeout(() => {
        rowRefs.current[next.id]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }, 50)
    }
  }

  // Asignar categoría desde el árbol
  const handleCategorySelect = (categoryId) => {
    if (selectedRow === null) return
    const updated = rows.map(r => r.id === selectedRow ? { ...r, category_id: categoryId } : r)
    setRows(updated)
    jumpToNext(selectedRow, updated)
  }

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading(true); setError('')
    try {
      const parsed = await parseXLS(file)
      if (!parsed.length) { setError('No se encontraron gastos.'); setLoading(false); return }
      const initial = parsed.map((r, i) => ({ ...r, id: i, descripcion: r.comercio, category_id: null, skip: false }))
      setRows(initial)
      // Seleccionar primera fila automáticamente
      setSelectedRow(0)
      setStep('preview')
      setLoading(false)

      // IA en lotes
      setAiLoading(true)
      const BATCH = 20
      for (let start = 0; start < parsed.length; start += BATCH) {
        const batch = parsed.slice(start, start + BATCH)
        const catList = categories.map(c => `${c.id}|${c.name}`).join('\n')
        const rowsText = batch.map((r, i) => `${start + i}. "${r.comercio}" ${r.amount}€`).join('\n')
        try {
          const res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'claude-sonnet-4-20250514', max_tokens: 1000,
              messages: [{ role: 'user', content:
                `Clasifica estos gastos bancarios españoles.\nCATEGORÍAS (id|nombre):\n${catList}\nGASTOS:\n${rowsText}\nResponde SOLO con JSON array: [{"index":N,"category_id":"uuid"}]. null si no encaja.`
              }]
            })
          })
          const data = await res.json()
          const text = data.content?.[0]?.text || '[]'
          const assignments = JSON.parse(text.replace(/```json?|```/g, '').trim())
          setRows(prev => prev.map(r => {
            const match = assignments.find(a => a.index === r.id)
            return match ? { ...r, category_id: match.category_id } : r
          }))
        } catch (e) { /* continuar */ }
        setAiProgress(Math.round(((start + batch.length) / parsed.length) * 100))
      }
      setAiLoading(false)
    } catch (err) {
      setError(err.message || 'Error al leer el archivo.')
      setLoading(false)
    }
  }

  const handleImport = async () => {
    setLoading(true)
    let ok = 0
    for (const r of rows.filter(r => !r.skip && r.category_id)) {
      const { error } = await supabase.from('expenses').insert({
        user_id: user.id, category_id: r.category_id,
        amount: r.amount,
        description: r.descripcion || r.comercio,
        date: r.date, is_recurring: false,
      })
      if (!error) ok++
    }
    setSaved(ok); setStep('done'); setLoading(false); onDone?.()
  }

  const toImportCount = rows.filter(r => !r.skip && r.category_id).length
  const sinCategoria  = rows.filter(r => !r.skip && !r.category_id).length
  const getCatPath = (id) => {
    if (!id) return null
    const parts = []
    let cat = categories.find(c => c.id === id)
    while (cat) { parts.unshift(cat.name); cat = cat.parent_id ? categories.find(c => c.id === cat.parent_id) : null }
    return parts.join(' / ')
  }
  const getCat = (id) => categories.find(c => c.id === id)

  if (!open) return null

  return createPortal((
    <div style={S.overlay}>
      <div style={S.backdrop} />
      <div style={S.modal(step === 'preview')}>

        {/* HEADER */}
        <div style={S.header}>
          <div style={S.headerLeft}>
            <div style={S.iconBox}><Upload size={18} /></div>
            <div>
              <p style={S.title}>Importar extracto bancario</p>
              <p style={S.subtitle}>Formato Unicaja / CaixaBank XLS</p>
            </div>
          </div>
          <button style={S.closeBtn} onClick={handleClose}><X size={18} /></button>
        </div>

        {/* STEP: UPLOAD */}
        {step === 'upload' && (
          <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
            <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '13px', color: '#7a7a9a', marginBottom: '16px' }}>
              Sube el archivo XLS de movimientos. Solo se importarán los gastos (importes negativos).
            </p>
            <label style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', border: '2px dashed #1e1e2a',
              borderRadius: '12px', padding: '40px 24px', cursor: 'pointer',
            }}>
              <Upload size={28} color="#4a4a6a" />
              <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '13px', color: '#7a7a9a', marginTop: '12px' }}>
                Haz clic para seleccionar el archivo XLS
              </span>
              <input ref={fileRef} type="file" accept=".xls,.xlsx" style={{ display: 'none' }} onChange={handleFile} />
            </label>
            {loading && <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '13px', color: '#7a7a9a', marginTop: '12px' }}>Leyendo archivo...</p>}
            {error && <p style={{ color: '#f87171', fontSize: '12px', marginTop: '8px' }}>{error}</p>}
          </div>
        )}

        {/* STEP: PREVIEW */}
        {step === 'preview' && (
          <>
            {/* Stats / IA */}
            <div style={{ padding: '8px 24px 0', flexShrink: 0 }}>
              {aiLoading ? (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.2)',
                  borderRadius: '8px', padding: '8px 12px', margin: '8px 0 4px',
                  fontSize: '12px', fontFamily: '"DM Sans", sans-serif', color: '#c9a84c',
                }}>
                  <Sparkles size={13} />
                  <span style={{ flex: 1 }}>Analizando con IA... {aiProgress}%</span>
                  <div style={{ width: '80px', height: '4px', background: '#1e1e2a', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ width: `${aiProgress}%`, height: '100%', background: '#c9a84c', transition: 'width 0.3s' }} />
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '16px', padding: '8px 0 4px', fontSize: '12px', fontFamily: '"DM Sans", sans-serif', color: '#7a7a9a' }}>
                  <span>{rows.length} movimientos</span>
                  <span style={{ color: '#34d399' }}>✓ {toImportCount} listos</span>
                  {sinCategoria > 0 && <span style={{ color: '#fbbf24' }}>⚠ {sinCategoria} sin categoría</span>}
                </div>
              )}
            </div>

            {/* Cuerpo: tabla + árbol */}
            <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>

              {/* Tabla */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '0 0 0 24px', minWidth: 0 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr>
                      <th style={{ ...S.th, width: '86px' }}>Fecha</th>
                      <th style={S.th}>Descripción</th>
                      <th style={{ ...S.th, textAlign: 'right', width: '86px' }}>Importe</th>
                      <th style={{ ...S.th, width: '24px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(row => {
                      const isSelected = selectedRow === row.id
                      const cat = getCat(row.category_id)
                      const catPath = getCatPath(row.category_id)
                      return (
                        <tr
                          key={row.id}
                          ref={el => rowRefs.current[row.id] = el}
                          onClick={() => !row.skip && setSelectedRow(row.id)}
                          style={{
                            opacity: row.skip ? 0.25 : 1,
                            cursor: row.skip ? 'default' : 'pointer',
                            background: isSelected ? 'rgba(201,168,76,0.08)' : 'none',
                            borderLeft: isSelected ? '2px solid #c9a84c' : '2px solid transparent',
                          }}
                        >
                          <td style={{ ...S.td, fontFamily: '"DM Mono", monospace', color: '#7a7a9a', whiteSpace: 'nowrap', paddingLeft: '6px' }}>
                            {row.date.split('-').reverse().join('/')}
                          </td>
                          <td style={{ ...S.td, maxWidth: '240px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <input
                                value={row.descripcion}
                                onChange={e => setRows(prev => prev.map(r => r.id === row.id ? { ...r, descripcion: e.target.value } : r))}
                                onClick={e => e.stopPropagation()}
                                style={{
                                  flex: 1, background: 'none', border: 'none', outline: 'none',
                                  fontFamily: '"DM Sans", sans-serif', fontSize: '12px',
                                  color: cat ? '#e8e8f0' : '#7a7a9a',
                                  padding: '2px 4px', borderRadius: '4px', minWidth: 0,
                                }}
                                onFocus={e => e.target.style.background = '#1e1e2a'}
                                onBlur={e => e.target.style.background = 'none'}
                              />
                              {row.descripcion && (
                                <button
                                  onClick={e => { e.stopPropagation(); setRows(prev => prev.map(r => r.id === row.id ? { ...r, descripcion: '' } : r)) }}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4a4a6a', padding: '2px', display: 'flex', flexShrink: 0 }}
                                  onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                                  onMouseLeave={e => e.currentTarget.style.color = '#4a4a6a'}
                                >
                                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 5H9l-7 7 7 7h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="14" y2="13"/><line x1="14" y1="9" x2="18" y2="13"/></svg>
                                </button>
                              )}
                            </div>
                            {/* Badge categoría */}
                            {cat && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                <span style={{ fontSize: '10px' }}>{cat.icon}</span>
                                <span style={{ fontSize: '10px', color: cat.color, fontFamily: '"DM Sans", sans-serif' }}>{catPath}</span>
                                <button
                                  onClick={e => { e.stopPropagation(); setRows(prev => prev.map(r => r.id === row.id ? { ...r, category_id: null } : r)) }}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4a4a6a', padding: '1px', display: 'flex' }}
                                  onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                                  onMouseLeave={e => e.currentTarget.style.color = '#4a4a6a'}
                                >
                                  <X size={9} />
                                </button>
                              </div>
                            )}
                          </td>
                          <td style={{ ...S.td, fontFamily: '"DM Mono", monospace', color: '#e8e8f0', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            -{fmt(row.amount)}
                          </td>
                          <td style={S.td}>
                            <button
                              onClick={e => { e.stopPropagation(); setRows(prev => prev.map(r => r.id === row.id ? { ...r, skip: !r.skip } : r)) }}
                              title={row.skip ? 'Incluir' : 'Ignorar'}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4a4a6a', padding: '2px', display: 'flex' }}
                              onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                              onMouseLeave={e => e.currentTarget.style.color = '#4a4a6a'}
                            >
                              <X size={11} />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Panel árbol derecho */}
              <div style={{
                width: '200px', flexShrink: 0, borderLeft: '1px solid #1e1e2a',
                display: 'flex', flexDirection: 'column', overflow: 'hidden',
              }}>
                <div style={{ padding: '10px 12px 6px', flexShrink: 0 }}>
                  <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '10px', color: '#7a7a9a', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                    {selectedRow !== null
                      ? rows.find(r => r.id === selectedRow)?.category_id
                        ? '↓ Cambia categoría'
                        : '↓ Selecciona categoría'
                      : 'Selecciona una fila'
                    }
                  </p>
                </div>
                <div style={{ height: '1px', background: '#1e1e2a', flexShrink: 0 }} />
                <CategoryTree
                  tree={tree}
                  onSelect={selectedRow !== null ? handleCategorySelect : () => {}}
                />
              </div>
            </div>

            {/* Footer */}
            <div style={{ flexShrink: 0, padding: '12px 24px', borderTop: '1px solid #1e1e2a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '12px', color: '#7a7a9a', margin: 0 }}>
                Se importarán <strong style={{ color: '#c9a84c' }}>{toImportCount}</strong> gastos.
                {sinCategoria > 0 && <span style={{ color: '#fbbf24', marginLeft: '6px' }}>{sinCategoria} sin categoría serán ignorados.</span>}
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button style={S.btnGhost} onClick={handleClose}>Cancelar</button>
                <button
                  style={{ ...S.btnPrimary, opacity: (loading || toImportCount === 0) ? 0.4 : 1, cursor: (loading || toImportCount === 0) ? 'not-allowed' : 'pointer' }}
                  onClick={handleImport} disabled={loading || toImportCount === 0}
                >
                  <Check size={14} /> Importar {toImportCount} gastos
                </button>
              </div>
            </div>
          </>
        )}

        {/* STEP: DONE */}
        {step === 'done' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px', gap: '16px' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Check size={28} color="#34d399" />
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: '24px', color: '#e8e8f0', margin: '0 0 8px' }}>¡Importación completada!</p>
              <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '13px', color: '#7a7a9a', margin: 0 }}>
                Se importaron <strong style={{ color: '#c9a84c' }}>{saved} gastos</strong> correctamente.
              </p>
            </div>
            <button style={{ ...S.btnPrimary, marginTop: '8px' }} onClick={handleClose}>Cerrar</button>
          </div>
        )}

      </div>
    </div>
  ), document.body)
}