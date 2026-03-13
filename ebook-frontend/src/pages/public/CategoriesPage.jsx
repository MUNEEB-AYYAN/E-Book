import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { categoriesAPI } from '../../services/api'
import { useScrollTop } from '../../hooks'

export default function CategoriesPage() {
  useScrollTop()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    categoriesAPI.getAll().then(r => setCategories(r.data.categories)).finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-10 text-center">
        <h1 className="font-display font-bold text-4xl text-ink-900 mb-2">Browse Categories</h1>
        <p className="text-ink-400">Find books in every genre and topic</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
          {Array(8).fill(0).map((_, i) => <div key={i} className="skeleton h-36 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
          {categories.map(cat => (
            <Link key={cat._id} to={`/books?category=${cat._id}`}
              className="group p-6 bg-white rounded-xl border border-ink-100 hover:border-ink-300 hover:shadow-card-hover transition-all duration-200 text-center">
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform inline-block">{cat.icon}</div>
              <h3 className="font-display font-semibold text-ink-900 text-sm mb-1">{cat.name}</h3>
              <p className="text-xs text-ink-400">{cat.bookCount ?? 0} books</p>
              {cat.description && (
                <p className="text-xs text-ink-400 mt-2 line-clamp-2 leading-relaxed">{cat.description}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
