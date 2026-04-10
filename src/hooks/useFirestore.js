import { useState, useEffect } from 'react'

export function useFirestoreData(fetchFn, deps = []) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchFn()
      setData(result)
    } catch (err) {
      console.error('Firestore fetch error:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refetch()
  }, deps)

  return { data, loading, error, refetch, setData }
}

export function useModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)

  const open = (item = null) => {
    setEditItem(item)
    setIsOpen(true)
  }

  const close = () => {
    setEditItem(null)
    setIsOpen(false)
  }

  return { isOpen, editItem, open, close }
}

export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}

export function useSearch(data, keys = ['name']) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 200)

  const filtered = debouncedQuery
    ? data.filter((item) =>
        keys.some((key) =>
          String(item[key] || '').toLowerCase().includes(debouncedQuery.toLowerCase())
        )
      )
    : data

  return { query, setQuery, filtered }
}
