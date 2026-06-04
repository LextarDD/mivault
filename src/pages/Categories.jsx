import { useState } from 'react'
import { useCategories } from '../hooks/useCategories'
import { Plus, Trash2, Pencil, Check, X, ChevronDown, ChevronRight } from 'lucide-react'

// 8 colores base bien diferenciados
const BASE_COLORS = [
  '#e05252', // Rojo
  '#e07832', // Naranja
  '#c9a84c', // Dorado
  '#3db87a', // Verde
  '#4a90d9', // Azul
  '#8b5cf6', // Violeta
  '#d45c8a', // Rosa
  '#6b7280', // Gris
]

// Convierte hex a HSL
function hexToHSL(hex) {
  let r = parseInt(hex.slice(1,3),16)/255
  let g = parseInt(hex.slice(3,5),16)/255
  let b = parseInt(hex.slice(5,7),16)/255
  const max = Math.max(r,g,b), min = Math.min(r,g,b)
  let h, s, l = (max+min)/2
  if (max === min) { h = s = 0 } else {
    const d = max - min
    s = l > 0.5 ? d/(2-max-min) : d/(max+min)
    switch(max) {
      case r: h = ((g-b)/d + (g<b?6:0))/6; break
      case g: h = ((b-r)/d + 2)/6; break
      case b: h = ((r-g)/d + 4)/6; break
    }
  }
  return [Math.round(h*360), Math.round(s*100), Math.round(l*100)]
}

// Convierte HSL a hex
function hslToHex(h, s, l) {
  s /= 100; l /= 100
  const a = s * Math.min(l, 1-l)
  const f = n => {
    const k = (n + h/30) % 12
    const color = l - a * Math.max(Math.min(k-3, 9-k, 1), -1)
    return Math.round(255*color).toString(16).padStart(2,'0')
  }
  return '#' + f(0) + f(8) + f(4)
}

// Paleta según profundidad:
// raíz (0) → 8 colores base
// sub  (1) → 6 variaciones claro/oscuro del color madre
// detalle (2) → mismo color que el subtipo padre (sin variaciones)
function getPalette(depth, parentColor) {
  if (depth === 0) return BASE_COLORS
  const base = parentColor || BASE_COLORS[0]
  if (depth >= 2) return [base] // detalle: solo el color del padre
  const [h, s] = hexToHSL(base)
  return [
    hslToHex(h, Math.min(s+10, 100), 25),
    hslToHex(h, Math.min(s+5,  100), 35),
    hslToHex(h, s,                   45),
    hslToHex(h, Math.max(s-5,  20),  60),
    hslToHex(h, Math.max(s-15, 20),  72),
    hslToHex(h, Math.max(s-25, 15),  82),
  ]
}
const ICONS  = ['🏠','🛒','🚗','💊','🎮','👕','📱','📦','✈️','🍔','☕','💡','🎓','🐾','🎁','💰','🏋️','🎵','💼','🔌','💧','🌡️','📚','🖥️','🛠️']

// ── Modal base ─────────────────────────────────────────────────────────────────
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

// ── Formulario dentro del modal ────────────────────────────────────────────────
function CategoryForm({ initialValues, onSave, onCancel, saving, error, title, parentLabel, depth = 0, parentColor }) {
  const [form, setForm] = useState(initialValues)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div>
      <h2 className="font-display text-xl text-vault-text mb-1">{title}</h2>
      {parentLabel && (
        <p className="text-vault-text-muted text-xs font-body mb-4">
          Subcategoría de <span className="text-vault-gold">{parentLabel}</span>
        </p>
      )}

      <div className="space-y-4 mt-4">
        <div>
          <label className="vault-label">Nombre</label>
          <input
            type="text"
            placeholder="Ej: Suministros"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            className="vault-input"
            autoFocus
          />
        </div>

        <div>
          <label className="vault-label">Icono</label>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {ICONS.map(ico => (
              <button key={ico} type="button" onClick={() => set('icon', ico)}
                className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-all border ${
                  form.icon === ico ? 'border-vault-gold bg-vault-gold/10' : 'border-vault-border hover:border-vault-muted'
                }`}>
                {ico}
              </button>
            ))}
          </div>
        </div>

        {depth < 2 && <div>
          <label className="vault-label">
            Color
            {depth === 1 && <span className="normal-case font-normal text-vault-text-muted ml-1">— variaciones del color madre</span>}
          </label>
          <div className="flex gap-3 mt-2">
            {getPalette(depth, parentColor).map(col => (
              <button key={col} type="button" onClick={() => set('color', col)}
                className={`rounded-full border-2 transition-all flex-1 aspect-square ${form.color === col ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'}`}
                style={{ background: col, minWidth: 0, maxWidth: '2.5rem' }}
              />
            ))}
          </div>
          {depth === 1 && (
            <div className="flex gap-3 mt-1 px-0.5">
              {getPalette(depth, parentColor).map((col, i) => (
                <span key={col} className="flex-1 text-center" style={{ fontSize: '9px', color: '#4a4a6a', fontFamily: 'DM Mono', maxWidth: '2.5rem' }}>
                  {i === 0 ? 'oscuro' : i === 5 ? 'claro' : ''}
                </span>
              ))}
            </div>
          )}
        </div>}

        {error && <p className="text-red-400 text-xs font-body">{error}</p>}

        <div className="flex gap-2 pt-1">
          <button
            onClick={() => onSave(form)}
            disabled={saving || !form.name.trim()}
            className="vault-btn-primary"
          >
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          <button onClick={onCancel} className="vault-btn-ghost">Cancelar</button>
        </div>
      </div>
    </div>
  )
}

// ── Nodo del árbol (recursivo, máx 3 niveles) ──────────────────────────────────
function CategoryNode({ node, depth, categories, onAdd, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = node.children && node.children.length > 0
  const canAddChild = depth < 2 // nivel 0=raíz, 1=sub, 2=subsub → máx 3 niveles

  const indentClass = depth === 0 ? '' : depth === 1 ? 'ml-6' : 'ml-12'

  return (
    <div className={indentClass}>
      <div className={`flex items-center justify-between py-3 px-4 rounded-xl
        ${depth === 0 ? 'bg-vault-surface border border-vault-border' : 'bg-vault-bg/50 border border-vault-border/40'}
        mb-2 group transition-all`}
      >
        <div className="flex items-center gap-3">
          {/* Expand toggle */}
          {hasChildren ? (
            <button onClick={() => setExpanded(v => !v)}
              className="text-vault-text-muted hover:text-vault-text transition-colors">
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : (
            <div className="w-3.5" />
          )}

          {/* Icono */}
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
            style={{ background: node.color + '22' }}>
            {node.icon}
          </div>

          {/* Nombre */}
          <div>
            <p className={`font-body text-vault-text ${depth === 0 ? 'text-sm font-medium' : 'text-sm'}`}>
              {node.name}
            </p>
            {hasChildren && (
              <p className="text-xs text-vault-text-muted">
                {node.children.length} subcategoría{node.children.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>

        {/* Acciones */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {canAddChild && (
            <button
              onClick={() => onAdd(node)}
              title="Añadir subcategoría"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-body
                text-vault-text-muted hover:text-vault-gold hover:bg-vault-gold/10 transition-all"
            >
              <Plus size={12} /> Sub
            </button>
          )}
          <button onClick={() => onEdit(node)}
            className="p-1.5 rounded-lg hover:bg-vault-border text-vault-text-muted hover:text-vault-text transition-colors">
            <Pencil size={13} />
          </button>
          <button onClick={() => onDelete(node)}
            className="p-1.5 rounded-lg hover:bg-red-900/20 text-vault-text-muted hover:text-red-400 transition-colors">
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Hijos */}
      {hasChildren && expanded && (
        <div className="mb-2">
          {node.children.map(child => (
            <CategoryNode
              key={child.id}
              node={child}
              depth={depth + 1}
              categories={categories}
              onAdd={onAdd}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Página principal ───────────────────────────────────────────────────────────
export default function Categories() {
  const { tree, categories, loading, addCategory, updateCategory, deleteCategory, getById } = useCategories()

  const defaultForm = { name: '', color: BASE_COLORS[0], icon: ICONS[0] }

  // Modal añadir
  const [addModal, setAddModal]   = useState(false)
  const [addParent, setAddParent] = useState(null) // null = raíz
  const [saving, setSaving]       = useState(false)
  const [addError, setAddError]   = useState('')

  // Modal editar
  const [editModal, setEditModal] = useState(false)
  const [editNode, setEditNode]   = useState(null)
  const [editError, setEditError] = useState('')

  // Modal eliminar
  const [deleteModal, setDeleteModal] = useState(false)
  const [deleteNode, setDeleteNode]   = useState(null)
  const [deleting, setDeleting]       = useState(false)

  // Profundidad de un nodo existente: raíz=0, sub=1, detalle=2
  const getNodeDepth = (node) => {
    if (!node) return 0
    let depth = 0
    let current = node
    while (current?.parent_id) {
      depth++
      current = categories.find(c => c.id === current.parent_id)
    }
    return depth
  }
  // Profundidad del hijo a crear = depth del padre + 1
  const getChildDepth = (parentNode) => parentNode ? getNodeDepth(parentNode) + 1 : 0

  const openAdd = (parentNode = null) => {
    setAddParent(parentNode)
    setAddError('')
    setAddModal(true)
  }

  const handleAdd = async (form) => {
    if (!form.name.trim()) return setAddError('Escribe un nombre.')
    setSaving(true)
    const { error } = await addCategory({
      name: form.name,
      color: form.color,
      icon: form.icon,
      parent_id: addParent?.id || null,
    })
    if (error) setAddError(error.message)
    else setAddModal(false)
    setSaving(false)
  }

  const openEdit = (node) => {
    setEditNode(node)
    setEditError('')
    setEditModal(true)
  }

  const handleEdit = async (form) => {
    if (!form.name.trim()) return setEditError('Escribe un nombre.')
    setSaving(true)

    const colorChanged = form.color !== editNode.color

    // 1. Actualizar el nodo editado
    const { error } = await updateCategory(editNode.id, {
      name: form.name,
      color: form.color,
      icon: form.icon,
    })
    if (error) { setEditError(error.message); setSaving(false); return }

    // 2. Si el color cambió, actualizar hijos en cascada
    if (colorChanged) {
      // Hijos directos (nivel sub): asignar variación proporcional del nuevo color
      const children = categories.filter(c => c.parent_id === editNode.id)
      for (const child of children) {
        // Mantener el índice de variación que tenía (posición en la paleta antigua)
        const oldPalette = getPalette(getNodeDepth(editNode) + 1, editNode.color)
        const newPalette = getPalette(getNodeDepth(editNode) + 1, form.color)
        const oldIdx = oldPalette.findIndex(c => c.toLowerCase() === child.color.toLowerCase())
        const newColor = oldIdx >= 0 ? newPalette[oldIdx] : newPalette[0]
        await updateCategory(child.id, { color: newColor })

        // Nietos (nivel detalle): heredan directamente el color del hijo actualizado
        const grandchildren = categories.filter(c => c.parent_id === child.id)
        for (const gc of grandchildren) {
          await updateCategory(gc.id, { color: newColor })
        }
      }
    }

    setEditModal(false)
    setSaving(false)
  }

  const openDelete = (node) => {
    setDeleteNode(node)
    setDeleteModal(true)
  }

  const handleDelete = async () => {
    setDeleting(true)
    await deleteCategory(deleteNode.id)
    setDeleting(false)
    setDeleteModal(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-vault-gold/40 border-t-vault-gold rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl text-vault-text">Tipos de gasto</h1>
          <p className="text-vault-text-muted text-sm mt-1 font-body">
            Hasta 3 niveles: Categoría / Subcategoría / Detalle
          </p>
        </div>
        <button onClick={() => openAdd(null)} className="vault-btn-primary flex items-center gap-2">
          <Plus size={16} /> Nueva categoría
        </button>
      </div>

      <div className="gold-line" />

      {/* Leyenda de niveles */}
      <div className="flex items-center gap-6 text-xs font-body text-vault-text-muted">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-vault-surface border border-vault-border inline-block"/>Categoría raíz</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-vault-bg/50 border border-vault-border/40 inline-block"/>Subcategoría</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-vault-bg/30 border border-vault-border/20 inline-block"/>Detalle</span>
      </div>

      {/* Árbol */}
      <div>
        {tree.length === 0 ? (
          <div className="vault-card flex flex-col items-center justify-center py-16 text-vault-text-muted">
            <span className="text-4xl mb-3">🗂️</span>
            <p className="font-body">Sin categorías. Crea la primera.</p>
          </div>
        ) : (
          tree.map(node => (
            <CategoryNode
              key={node.id}
              node={node}
              depth={0}
              categories={categories}
              onAdd={openAdd}
              onEdit={openEdit}
              onDelete={openDelete}
            />
          ))
        )}
      </div>

      {/* Modal añadir */}
      <Modal open={addModal} onClose={() => setAddModal(false)}>
        <CategoryForm
          title={addParent ? 'Nueva subcategoría' : 'Nueva categoría'}
          parentLabel={addParent?.name}
          initialValues={{ ...defaultForm, color: addParent?.color || BASE_COLORS[0] }}
          onSave={handleAdd}
          onCancel={() => setAddModal(false)}
          saving={saving}
          error={addError}
          depth={getChildDepth(addParent)}
          parentColor={addParent?.color}
        />
      </Modal>

      {/* Modal editar */}
      <Modal open={editModal} onClose={() => setEditModal(false)}>
        {editNode && (
          <CategoryForm
            title="Editar categoría"
            initialValues={{ name: editNode.name, color: editNode.color, icon: editNode.icon }}
            onSave={handleEdit}
            onCancel={() => setEditModal(false)}
            saving={saving}
            error={editError}
            depth={getNodeDepth(editNode)}
            parentColor={editNode.parent_id ? categories.find(c => c.id === editNode.parent_id)?.color : undefined}
          />
        )}
      </Modal>

      {/* Modal eliminar */}
      <Modal open={deleteModal} onClose={() => setDeleteModal(false)}>
        <div>
          <h2 className="font-display text-xl text-vault-text mb-2">Eliminar categoría</h2>
          <p className="text-vault-text-muted text-sm font-body mb-1">
            ¿Eliminar <span className="text-vault-text font-medium">"{deleteNode?.name}"</span>?
          </p>
          {deleteNode?.children?.length > 0 && (
            <p className="text-amber-400 text-xs font-body mb-4">
              ⚠️ Se eliminarán también sus {deleteNode.children.length} subcategoría(s).
            </p>
          )}
          <p className="text-vault-text-muted text-xs font-body mb-6">
            Los gastos asociados quedarán sin categoría.
          </p>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setDeleteModal(false)} className="vault-btn-ghost">Cancelar</button>
            <button onClick={handleDelete} disabled={deleting}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-body transition-colors disabled:opacity-40">
              {deleting ? 'Eliminando...' : 'Sí, eliminar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}