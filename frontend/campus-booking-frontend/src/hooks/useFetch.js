import { useState, useEffect, useCallback } from 'react'
import { parseError } from '../utils/format'

// Runs an API function when the page loads and keeps track of loading / error state.
// Usage: const { data, loading, error, reload } = useFetch(() => getBookings())
export default function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await fetcher())
    } catch (err) {
      setError(parseError(err).message)
    } finally {
      setLoading(false)
    }
  }, deps)

  useEffect(() => {
    load()
  }, [load])

  return { data, loading, error, reload: load }
}
