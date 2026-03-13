import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { booksAPI, categoriesAPI } from '../../services/api'
import { BookCard, SkeletonCard } from '../../components/books/BookCard'
import { useScrollTop } from '../../hooks'
import { getCategoryStyle } from '../../utils/helpers'

export default function HomePage() {
  useScrollTop()
  const [featured, setFeatured]     = useState([])
  const [popular, setPopular]       = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    Promise.all([
      booksAPI.getFeatured({ limit: 8 }),
      booksAPI.getPopular({ limit: 8 }),
      categoriesAPI.getAll(),
    ]).then(([f, p, c]) => {
      setFeatured(f.data.books)
      setPopular(p.data.books)
      setCategories(c.data.categories.slice(0, 8))
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-enter">
      {/* ─── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-ink-950">
          <div className="absolute inset-0 opacity-30"
            style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #3d3d92 0%, transparent 50%), radial-gradient(circle at 80% 20%, #6464c5 0%, transparent 40%)' }} />
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-parchment to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-ink-500/20 border border-ink-500/30 rounded-full mb-6">
              <span className="text-xs font-body font-medium text-ink-200 tracking-wide">📚 Your Digital Library</span>
            </div>
            <h1 className="font-display text-5xl sm:text-7xl font-black text-white leading-none mb-6"
              style={{ textShadow: '0 4px 32px rgba(100,100,197,0.3)' }}>
              Read the world,<br />
              <span className="text-gold-400">one page</span><br />
              at a time.
            </h1>
            <p className="text-ink-200 font-body text-lg leading-relaxed mb-8 max-w-lg">
              Thousands of books at your fingertips. Purchase once, read anywhere with our beautiful built-in reader.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/books" className="btn-gold px-8 py-3 text-base">
                Browse Books →
              </Link>
              <Link to="/books?isFree=true" className="btn-secondary px-8 py-3 text-base border-ink-600 bg-white/5 text-white hover:bg-white/10">
                Free Books
              </Link>
            </div>

            {/* Stats */}
            <div className="flex gap-8 mt-12">
              {[['10K+', 'Books'], ['50K+', 'Readers'], ['4.9★', 'Rating']].map(([num, label]) => (
                <div key={label}>
                  <div className="font-display font-bold text-2xl text-white">{num}</div>
                  <div className="text-ink-400 text-xs font-body">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Categories ────────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl text-ink-900">Browse by Category</h2>
            <p className="text-ink-400 text-sm mt-1">Find your next favourite read</p>
          </div>
          <Link to="/categories" className="text-sm font-medium text-ink-500 hover:text-ink-900 transition-colors">
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories.map(cat => (
            <Link key={cat._id} to={`/books?category=${cat._id}`}
              className="group flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-ink-100 hover:border-ink-300 hover:shadow-card transition-all duration-200">
              <span className="text-2xl">{cat.icon}</span>
              <span className="text-xs font-body font-medium text-ink-700 text-center leading-tight">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ─── Featured Books ─────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl text-ink-900">Featured Books</h2>
            <p className="text-ink-400 text-sm mt-1">Handpicked for you</p>
          </div>
          <Link to="/books?isFeatured=true" className="text-sm font-medium text-ink-500 hover:text-ink-900">View all →</Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-5">
          {loading
            ? Array(8).fill(0).map((_, i) => <SkeletonCard key={i} />)
            : featured.map(book => <BookCard key={book._id} book={book} />)
          }
        </div>
      </section>

      {/* ─── Popular Books ──────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl text-ink-900">Best Sellers</h2>
            <p className="text-ink-400 text-sm mt-1">Most loved by readers</p>
          </div>
          <Link to="/books?sort=popular" className="text-sm font-medium text-ink-500 hover:text-ink-900">View all →</Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {loading
            ? Array(8).fill(0).map((_, i) => <SkeletonCard key={i} />)
            : popular.map(book => <BookCard key={book._id} book={book} />)
          }
        </div>
      </section>

      {/* ─── CTA Banner ──────────────────────────────────────────────────────── */}
      <section className="bg-ink-900 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="font-display font-bold text-3xl sm:text-4xl mb-4">Start reading today</h2>
          <p className="text-ink-300 text-base mb-8 max-w-lg mx-auto">
            Join thousands of readers. Create your free account and get access to free books instantly.
          </p>
          <Link to="/register" className="btn-gold px-10 py-3 text-base">
            Create Free Account
          </Link>
        </div>
      </section>
    </div>
  )
}
