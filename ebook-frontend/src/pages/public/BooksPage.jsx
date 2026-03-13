import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { booksAPI, categoriesAPI } from '../../services/api'
import { BookCard, SkeletonCard } from '../../components/books/BookCard'
import Pagination from '../../components/common/Pagination'
import { useDebounce, useScrollTop } from '../../hooks'

const SORT_OPTIONS = [
  { value: 'newest',    label: 'Newest' },
  { value: 'popular',   label: 'Most Popular' },
  { value: 'rating',    label: 'Top Rated' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc',label: 'Price: High → Low' },
  { value: 'title_asc', label: 'A → Z' },
]

export default function BooksPage() {
  useScrollTop()
  const [params, setParams] = useSearchParams()

  const [books, setBooks]         = useState([])
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading]     = useState(true)

  const [search, setSearch]         = useState(params.get('search') || '')
  const [category, setCategory]     = useState(params.get('category') || '')
  const [sort, setSort]             = useState(params.get('sort') || 'newest')
  const [minPrice, setMinPrice]     = useState(params.get('minPrice') || '')
  const [maxPrice, setMaxPrice]     = useState(params.get('maxPrice') || '')
  const [isFree, setIsFree]         = useState(params.get('isFree') === 'true')
  const [isFeatured, setIsFeatured] = useState(params.get('isFeatured') === 'true')
  const [page, setPage]             = useState(1)

  const debouncedSearch = useDebounce(search, 500)

  useEffect(() => { categoriesAPI.getAll().then(r => setCategories(r.data.categories)) }, [])

  useEffect(() => {
    const query = { page, limit: 12, sort }
    if (debouncedSearch) query.search = debouncedSearch
    if (category) query.category = category
    if (minPrice) query.minPrice = minPrice
    if (maxPrice) query.maxPrice = maxPrice
    if (isFree) query.isFree = true
    if (isFeatured) query.isFeatured = true

    setLoading(true)
    booksAPI.getAll(query)
      .then(r => { setBooks(r.data.books); setPagination(r.data.pagination) })
      .finally(() => setLoading(false))
  }, [debouncedSearch, category, sort, minPrice, maxPrice, isFree, isFeatured, page])

  const resetFilters = () => {
    setSearch(''); setCategory(''); setSort('newest')
    setMinPrice(''); setMaxPrice(''); setIsFree(false); setIsFeatured(false)
    setPage(1)
  }

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-ink-900">Browse Books</h1>
        <p className="text-ink-400 mt-1">{pagination.total ?? '—'} books available</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* ── Sidebar Filters ─────────────────────────────────────────────── */}
        <aside className="lg:w-60 shrink-0 space-y-6">
          {/* Search */}
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Search</label>
            <div className="relative">
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                placeholder="Title, author…"
                className="input-field pl-9 pr-4"
              />
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Sort */}
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Sort By</label>
            <select value={sort} onChange={e => { setSort(e.target.value); setPage(1) }} className="input-field">
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Category</label>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              <button onClick={() => { setCategory(''); setPage(1) }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${!category ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-50'}`}>
                All Categories
              </button>
              {categories.map(c => (
                <button key={c._id} onClick={() => { setCategory(c._id); setPage(1) }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${category === c._id ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-50'}`}>
                  <span>{c.icon}</span>
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Price Range</label>
            <div className="flex gap-2">
              <input type="number" value={minPrice} onChange={e => { setMinPrice(e.target.value); setPage(1) }}
                placeholder="Min" className="input-field w-full text-sm" min={0} />
              <input type="number" value={maxPrice} onChange={e => { setMaxPrice(e.target.value); setPage(1) }}
                placeholder="Max" className="input-field w-full text-sm" min={0} />
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2">
            {[
              { label: '🆓 Free Books Only', value: isFree, set: (v) => { setIsFree(v); setPage(1) } },
              { label: '⭐ Featured Only', value: isFeatured, set: (v) => { setIsFeatured(v); setPage(1) } },
            ].map(({ label, value, set }) => (
              <label key={label} className="flex items-center gap-3 cursor-pointer group">
                <div onClick={() => set(!value)}
                  className={`w-10 h-5 rounded-full transition-colors relative ${value ? 'bg-ink-900' : 'bg-ink-200'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </div>
                <span className="text-sm text-ink-600 group-hover:text-ink-900">{label}</span>
              </label>
            ))}
          </div>

          <button onClick={resetFilters} className="w-full btn-secondary text-sm py-2 text-ink-500">
            Reset Filters
          </button>
        </aside>

        {/* ── Book Grid ───────────────────────────────────────────────────── */}
        <div className="flex-1">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array(12).fill(0).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : books.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="text-5xl mb-4">📭</div>
              <h3 className="font-display font-semibold text-xl text-ink-900 mb-2">No books found</h3>
              <p className="text-ink-400 text-sm mb-6">Try adjusting your filters or search query</p>
              <button onClick={resetFilters} className="btn-primary">Clear Filters</button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-5">
                {books.map(book => <BookCard key={book._id} book={book} />)}
              </div>
              <Pagination page={pagination.page} pages={pagination.pages} onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
