// ── Format currency ───────────────────────────────────────────────────────────
export const formatPrice = (price) => {
  if (price === 0) return 'Free'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

// ── Format date ───────────────────────────────────────────────────────────────
export const formatDate = (date, opts = {}) => {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', ...opts,
  }).format(new Date(date))
}

// ── Truncate text ─────────────────────────────────────────────────────────────
export const truncate = (str, maxLen = 120) => {
  if (!str || str.length <= maxLen) return str
  return str.slice(0, maxLen).trimEnd() + '…'
}

// ── Get error message from axios error ───────────────────────────────────────
export const getErrorMessage = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong.'

// ── Stars array ───────────────────────────────────────────────────────────────
export const getStars = (avg) => {
  const full = Math.floor(avg)
  const half = avg - full >= 0.5 ? 1 : 0
  const empty = 5 - full - half
  return { full, half, empty }
}

// ── File size label ───────────────────────────────────────────────────────────
export const formatBytes = (bytes) => {
  if (!bytes) return '—'
  if (bytes < 1024)         return `${bytes} B`
  if (bytes < 1024 * 1024)  return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

// ── Color mapping for categories ─────────────────────────────────────────────
export const getCategoryStyle = (color) => ({
  backgroundColor: color + '18',
  color,
  borderColor: color + '40',
})
