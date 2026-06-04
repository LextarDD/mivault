import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

// Convierte lista plana en árbol de 3 niveles
export function buildTree(categories) {
  const map = {}
  categories.forEach(c => { map[c.id] = { ...c, children: [] } })

  const roots = []
  categories.forEach(c => {
    if (c.parent_id && map[c.parent_id]) {
      map[c.parent_id].children.push(map[c.id])
    } else if (!c.parent_id) {
      roots.push(map[c.id])
    }
  })

  // Ordenar alfabéticamente en cada nivel
  const sort = (nodes) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name))
    nodes.forEach(n => sort(n.children))
    return nodes
  }

  return sort(roots)
}

export function useCategories() {
  const { user } = useAuth()
  const [categories, setCategories] = useState([])   // lista plana
  const [tree, setTree]             = useState([])   // árbol
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)

  const fetch = async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name')
    if (error) {
      setError(error.message)
    } else {
      setCategories(data)
      setTree(buildTree(data))
    }
    setLoading(false)
  }

  useEffect(() => { fetch() }, [user])

  const addCategory = async ({ name, color, icon, parent_id = null }) => {
    const { error } = await supabase
      .from('categories')
      .insert({ user_id: user.id, name, color, icon, parent_id })
    if (!error) await fetch()
    return { error }
  }

  const updateCategory = async (id, updates) => {
    const { error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
    if (!error) await fetch()
    return { error }
  }

  const deleteCategory = async (id) => {
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
    if (!error) await fetch()
    return { error }
  }

  // Helpers
  const getRoots    = () => categories.filter(c => !c.parent_id)
  const getChildren = (parentId) => categories.filter(c => c.parent_id === parentId)
  const getById     = (id) => categories.find(c => c.id === id)

  // Ruta completa: "Casa / Suministros / Luz"
  const getPath = (id) => {
    const parts = []
    let current = getById(id)
    while (current) {
      parts.unshift(current.name)
      current = current.parent_id ? getById(current.parent_id) : null
    }
    return parts.join(' / ')
  }

  return {
    categories,
    tree,
    loading,
    error,
    addCategory,
    updateCategory,
    deleteCategory,
    getRoots,
    getChildren,
    getById,
    getPath,
    refetch: fetch,
  }
}