import { useState, useEffect, useRef, useCallback } from 'react'

// ── Debounce a value ──────────────────────────────────────────────────────────
export const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ── Local storage state ───────────────────────────────────────────────────────
export const useLocalStorage = (key, initial) => {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial }
    catch { return initial }
  })
  const set = useCallback((v) => {
    const next = typeof v === 'function' ? v(value) : v
    setValue(next)
    localStorage.setItem(key, JSON.stringify(next))
  }, [key, value])
  return [value, set]
}

// ── Scroll-to-top on mount ────────────────────────────────────────────────────
export const useScrollTop = () => {
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [])
}

// ── Click outside detector ────────────────────────────────────────────────────
export const useClickOutside = (handler) => {
  const ref = useRef(null)
  useEffect(() => {
    const listener = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler()
    }
    document.addEventListener('mousedown', listener)
    return () => document.removeEventListener('mousedown', listener)
  }, [handler])
  return ref
}

// ── Pagination helper ─────────────────────────────────────────────────────────
export const usePagination = (initialPage = 1, initialLimit = 12) => {
  const [page, setPage]   = useState(initialPage)
  const [limit, setLimit] = useState(initialLimit)
  const goTo = (p) => setPage(p)
  const next = () => setPage(p => p + 1)
  const prev = () => setPage(p => Math.max(1, p - 1))
  return { page, limit, setPage: goTo, next, prev, setLimit }
}
