import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useExpenses(filters = {}) {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)

  const fetch = async () => {
    if (!user) return
    setLoading(true)

    let query = supabase
      .from('expenses')
      .select('*, categories(id, name, color, icon)')
      .order('date', { ascending: false })

    if (filters.from && filters.to) {
      query = query.gte('date', filters.from).lte('date', filters.to)
    } else if (filters.month && filters.year) {
      const from = `${filters.year}-${String(filters.month).padStart(2, '0')}-01`
      const to   = new Date(filters.year, filters.month, 0).toISOString().split('T')[0]
      query = query.gte('date', from).lte('date', to)
    }

    if (filters.category_id) {
      query = query.eq('category_id', filters.category_id)
    }

    const { data, error } = await query
    if (error) setError(error.message)
    else setExpenses(data)
    setLoading(false)
  }

  useEffect(() => { fetch() }, [user, filters.month, filters.year, filters.from, filters.to, filters.category_id])

  const addExpense = async ({ category_id, amount, description, date, is_recurring }) => {
    const { error } = await supabase
      .from('expenses')
      .insert({ user_id: user.id, category_id, amount, description, date, is_recurring })
    if (!error) await fetch()
    return { error }
  }

  const updateExpense = async (id, updates) => {
    const { error } = await supabase
      .from('expenses')
      .update(updates)
      .eq('id', id)
    if (!error) await fetch()
    return { error }
  }

  const deleteExpense = async (id) => {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)
    if (!error) await fetch()
    return { error }
  }

  // Totales útiles
  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0)

  const byCategory = expenses.reduce((acc, e) => {
    const key = e.categories?.name || 'Sin categoría'
    acc[key] = (acc[key] || 0) + Number(e.amount)
    return acc
  }, {})

  return {
    expenses,
    loading,
    error,
    total,
    byCategory,
    addExpense,
    updateExpense,
    deleteExpense,
    refetch: fetch,
  }
}
