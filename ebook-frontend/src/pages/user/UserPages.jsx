import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ordersAPI, usersAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { BookCard, SkeletonCard } from '../../components/books/BookCard'
import Pagination from '../../components/common/Pagination'
import { formatPrice, formatDate, getErrorMessage } from '../../utils/helpers'
import { useScrollTop } from '../../hooks'
import toast from 'react-hot-toast'

// ─── Order Success ────────────────────────────────────────────────────────────

export default function OrderSuccessPage() {
  useScrollTop()
  const [searchParams] = useSearchParams()
  const { refetch: refetchCart } = useCart()

  const [orders, setOrders]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(false)

  // Razorpay gives payment_id in URL; we fetch latest order to show details
  const paymentId = searchParams.get('payment_id')

  useEffect(function() {
    ordersAPI.getMy({ limit: 1, page: 1 })
      .then(function(res) {
        setOrders(res.data.orders || [])
        refetchCart()
      })
      .catch(function() {
        setError(true)
      })
      .finally(function() {
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div
            className="w-10 h-10 rounded-full animate-spin mx-auto mb-3"
            style={{ border: '2px solid #e4e4f7', borderTopColor: '#6464c5' }}
          />
          <p className="text-ink-400 text-sm font-body">Loading your order…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="font-display font-bold text-2xl text-ink-900 mb-2">Something went wrong</h1>
          <p className="text-ink-400 text-sm mb-6">
            Your payment may have been received. Check your library or orders page.
          </p>
          <div className="flex gap-3 justify-center">
            <Link to="/library" className="btn-primary px-6 py-2.5">My Library</Link>
            <Link to="/orders"  className="btn-secondary px-6 py-2.5">My Orders</Link>
          </div>
        </div>
      </div>
    )
  }

  const order = orders[0] || null

  return (
    <div className="page-enter min-h-screen flex items-center justify-center px-4 py-16 bg-parchment">
      <div className="w-full max-w-md text-center">

        {/* Animated success icon */}
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="text-4xl">✅</span>
        </div>

        <h1 className="font-display font-bold text-3xl text-ink-900 mb-2">Payment Successful!</h1>
        <p className="text-ink-400 font-body mb-1">Your order has been confirmed.</p>

        {/* Payment ID */}
        {paymentId && (
          <p className="text-xs text-ink-300 font-mono mb-2 break-all">
            Payment ID: {paymentId}
          </p>
        )}

        {/* Order number */}
        {order && order.orderNumber && (
          <p className="text-xs text-ink-300 font-mono mb-6">
            Order # {order.orderNumber}
          </p>
        )}

        {/* Razorpay badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 border border-blue-100 rounded-full mb-6">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="#3395FF" />
          </svg>
          <span className="text-xs text-blue-600 font-medium">Secured by Razorpay</span>
        </div>

        {/* Books purchased */}
        {order && order.books && order.books.length > 0 && (
          <div className="bg-white rounded-xl border border-ink-100 shadow-sm p-4 text-left mb-6">
            <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-3">
              Books Added to Your Library
            </p>
            <div className="space-y-3">
              {order.books.map(function(book, i) {
                return (
                  <div key={i} className="flex items-center gap-3">
                    {book.coverImage && (
                      <img
                        src={book.coverImage}
                        alt={book.title}
                        className="w-8 h-11 object-cover rounded shadow-sm shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-ink-800 truncate">{book.title}</p>
                      <p className="text-xs text-ink-400">{book.author}</p>
                    </div>
                    <span className="text-sm font-bold text-ink-900 shrink-0">
                      {formatPrice(book.price)}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="border-t border-ink-100 pt-3 mt-3 flex justify-between font-bold">
              <span className="text-ink-700 text-sm">Total Paid</span>
              <span className="text-ink-900">{order ? formatPrice(order.totalAmount) : '—'}</span>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-3">
          <Link to="/library" className="btn-gold flex-1 justify-center py-3">
            📖 Go to Library
          </Link>
          <Link to="/books" className="btn-secondary flex-1 justify-center py-3">
            Browse More
          </Link>
        </div>
      </div>
    </div>
  )
}

// ─── Orders Page ──────────────────────────────────────────────────────────────
export function OrdersPage() {
  useScrollTop()
  const [orders, setOrders]     = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading]   = useState(true)
  const [page, setPage]         = useState(1)

  useEffect(() => {
    setLoading(true)
    ordersAPI.getMy({ page, limit: 10 })
      .then(r => { setOrders(r.data.orders); setPagination(r.data.pagination) })
      .finally(() => setLoading(false))
  }, [page])

  const statusBadge = (status) => {
    const map = {
      completed: 'bg-emerald-100 text-emerald-700',
      pending:   'bg-yellow-100 text-yellow-700',
      failed:    'bg-red-100 text-red-600',
      refunded:  'bg-ink-100 text-ink-500',
    }
    return `badge ${map[status] || 'bg-ink-100 text-ink-500'}`
  }

  return (
    <div className="page-enter max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display font-bold text-3xl text-ink-900 mb-8">Order History</h1>

      {loading ? (
        <div className="space-y-4">{Array(4).fill(0).map((_, i) => <div key={i} className="skeleton h-28 rounded-xl" />)}</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">📋</div>
          <h2 className="font-display font-semibold text-xl text-ink-900 mb-2">No orders yet</h2>
          <p className="text-ink-400 mb-6">Your purchase history will appear here</p>
          <Link to="/books" className="btn-primary">Browse Books</Link>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {orders.map(order => (
              <div key={order._id} className="bg-white rounded-xl border border-ink-100 shadow-sm p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-mono text-xs text-ink-400">{order.orderNumber}</p>
                    <p className="text-sm text-ink-500">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-ink-900">{formatPrice(order.totalAmount)}</span>
                    <span className={statusBadge(order.paymentStatus)}>{order.paymentStatus}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {order.books.map((book, i) => (
                    <div key={i} className="flex items-center gap-2 bg-ink-50 rounded-lg px-3 py-1.5">
                      <span className="text-xs text-ink-600 truncate max-w-[180px]">{book.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}
    </div>
  )
}

// ─── Library Page ─────────────────────────────────────────────────────────────
export function LibraryPage() {
  useScrollTop()
  const [library, setLibrary]   = useState([])
  const [recent, setRecent]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [tab, setTab]           = useState('all')

  useEffect(() => {
    usersAPI.getLibrary().then(r => {
      setLibrary(r.data.library)
      setRecent(r.data.recentlyRead)
    }).finally(() => setLoading(false))
  }, [])

  const display = tab === 'recent' ? recent : library

  return (
    <div className="page-enter max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-ink-900">My Library</h1>
          <p className="text-ink-400 mt-1">{library.length} book{library.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 bg-ink-100 p-1 rounded-xl w-fit">
        {[['all', 'All Books'], ['recent', 'Recently Read']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${tab === key ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {Array(8).fill(0).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : display.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">📚</div>
          <h2 className="font-display font-semibold text-xl text-ink-900 mb-2">
            {tab === 'recent' ? 'No recently read books' : 'Your library is empty'}
          </h2>
          <p className="text-ink-400 mb-6">Purchase books to add them here</p>
          <Link to="/books" className="btn-primary">Browse Books</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {display.map(book => (
            <div key={book._id} className="relative">
              <BookCard book={book} />
              {book.readingProgress && (
                <div className="absolute bottom-[72px] left-0 right-0 mx-4">
                  <div className="h-1 bg-ink-100 rounded-full overflow-hidden">
                    <div className="h-full bg-ink-500 rounded-full transition-all"
                      style={{ width: `${book.readingProgress.percentage}%` }} />
                  </div>
                </div>
              )}
              <div className="absolute top-2 right-10">
                <Link to={`/reader/${book._id}`}
                  className="px-2 py-1 bg-ink-900 text-white text-xs rounded-lg font-medium hover:bg-ink-700 transition-colors">
                  Read
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Wishlist Page ────────────────────────────────────────────────────────────
export function WishlistPage() {
  useScrollTop()
  const { wishlist, toggleWishlist } = useWishlist()

  return (
    <div className="page-enter max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display font-bold text-3xl text-ink-900 mb-8">
        Wishlist <span className="text-ink-400 font-body text-xl">({wishlist.length})</span>
      </h1>

      {wishlist.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">🤍</div>
          <h2 className="font-display font-semibold text-xl text-ink-900 mb-2">Your wishlist is empty</h2>
          <p className="text-ink-400 mb-6">Save books you want to read later</p>
          <Link to="/books" className="btn-primary">Browse Books</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {wishlist.map(book => <BookCard key={book._id} book={book} />)}
        </div>
      )}
    </div>
  )
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────
export function DashboardPage() {
  useScrollTop()
  const { user } = useAuth()
  const [library, setLibrary]   = useState([])
  const [orders, setOrders]     = useState([])
  const { wishlist }            = useWishlist()
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([
      usersAPI.getLibrary(),
      ordersAPI.getMy({ limit: 5 }),
    ]).then(([lib, ord]) => {
      setLibrary(lib.data.library)
      setOrders(ord.data.orders)
    }).finally(() => setLoading(false))
  }, [])

  const recentlyReading = library.filter(b => b.readingProgress).slice(0, 4)

  return (
    <div className="page-enter max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-ink-900">Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
        <p className="text-ink-400 mt-1">Here's what's happening in your library</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          { label: 'Books Owned',    value: library.length,    icon: '📚' },
          { label: 'Wishlist',       value: wishlist.length,   icon: '🤍' },
          { label: 'Orders',         value: orders.length,     icon: '🛍️' },
          { label: 'Currently Reading', value: recentlyReading.length, icon: '📖' },
        ].map(({ label, value, icon }) => (
          <div key={label} className="bg-white rounded-xl border border-ink-100 shadow-sm p-5">
            <div className="text-2xl mb-2">{icon}</div>
            <div className="font-display font-bold text-2xl text-ink-900">{loading ? '—' : value}</div>
            <div className="text-xs text-ink-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Continue reading */}
      {recentlyReading.length > 0 && (
        <section className="mb-10">
          <h2 className="font-display font-semibold text-xl text-ink-900 mb-5">Continue Reading</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {recentlyReading.map(book => (
              <Link key={book._id} to={`/reader/${book._id}`}
                className="flex gap-4 bg-white rounded-xl border border-ink-100 p-4 hover:shadow-card-hover transition-all group">
                <img src={book.coverImage?.url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=80&h=110&fit=crop'}
                  alt={book.title} className="w-14 h-20 object-cover rounded-lg shrink-0 shadow-sm" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-ink-900 text-sm truncate group-hover:text-ink-600 transition-colors">{book.title}</h3>
                  <p className="text-xs text-ink-400 mt-0.5">{book.author}</p>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-ink-400 mb-1">
                      <span>Progress</span>
                      <span>{book.readingProgress.percentage}%</span>
                    </div>
                    <div className="h-1.5 bg-ink-100 rounded-full overflow-hidden">
                      <div className="h-full bg-ink-500 rounded-full" style={{ width: `${book.readingProgress.percentage}%` }} />
                    </div>
                  </div>
                </div>
                <div className="shrink-0 flex items-center">
                  <span className="text-ink-400 group-hover:text-ink-700 transition-colors">→</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recent orders */}
      {orders.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-semibold text-xl text-ink-900">Recent Orders</h2>
            <Link to="/orders" className="text-sm text-ink-400 hover:text-ink-700 transition-colors">View all →</Link>
          </div>
          <div className="space-y-3">
            {orders.map(order => (
              <div key={order._id} className="flex items-center justify-between bg-white rounded-xl border border-ink-100 px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-ink-800">{order.orderNumber}</p>
                  <p className="text-xs text-ink-400">{formatDate(order.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-ink-900 text-sm">{formatPrice(order.totalAmount)}</span>
                  <span className={`badge ${order.paymentStatus === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-ink-100 text-ink-500'}`}>
                    {order.paymentStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

// ─── Profile Page ─────────────────────────────────────────────────────────────
export function ProfilePage() {
  useScrollTop()
  const { user, updateUser } = useAuth()
  const [form, setForm]         = useState({ name: user?.name || '', avatar: user?.avatar || '' })
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '' })
  const [saving, setSaving]     = useState(false)
  const [savingPass, setSavingPass] = useState(false)

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { authAPI } = await import('../../services/api')
      const res = await authAPI.updateProfile(form)
      updateUser(res.data.user)
      toast.success('Profile updated!')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally { setSaving(false) }
  }

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setSavingPass(true)
    try {
      const { authAPI } = await import('../../services/api')
      await authAPI.updatePassword(passForm)
      toast.success('Password updated!')
      setPassForm({ currentPassword: '', newPassword: '' })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally { setSavingPass(false) }
  }

  return (
    <div className="page-enter max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display font-bold text-3xl text-ink-900 mb-8">Profile Settings</h1>

      {/* Avatar */}
      <div className="flex items-center gap-4 mb-8 bg-white rounded-xl border border-ink-100 p-5">
        <div className="w-16 h-16 bg-ink-900 rounded-full flex items-center justify-center text-white text-2xl font-bold font-display shrink-0">
          {user?.name?.[0]?.toUpperCase()}
        </div>
        <div>
          <p className="font-semibold text-ink-900">{user?.name}</p>
          <p className="text-sm text-ink-400">{user?.email}</p>
          <span className={`badge mt-1 ${user?.role === 'admin' ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-600'}`}>
            {user?.role}
          </span>
        </div>
      </div>

      {/* Update info */}
      <div className="bg-white rounded-xl border border-ink-100 p-6 mb-6">
        <h2 className="font-display font-semibold text-lg text-ink-900 mb-5">Personal Information</h2>
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Full Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="input-field" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Avatar URL</label>
            <input value={form.avatar} onChange={e => setForm(f => ({ ...f, avatar: e.target.value }))}
              className="input-field" placeholder="https://example.com/avatar.jpg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Email</label>
            <input value={user?.email} className="input-field bg-ink-50 text-ink-400 cursor-not-allowed" readOnly />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="bg-white rounded-xl border border-ink-100 p-6">
        <h2 className="font-display font-semibold text-lg text-ink-900 mb-5">Change Password</h2>
        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Current Password</label>
            <input type="password" value={passForm.currentPassword}
              onChange={e => setPassForm(f => ({ ...f, currentPassword: e.target.value }))}
              className="input-field" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">New Password</label>
            <input type="password" value={passForm.newPassword}
              onChange={e => setPassForm(f => ({ ...f, newPassword: e.target.value }))}
              className="input-field" required minLength={6} />
          </div>
          <button type="submit" disabled={savingPass} className="btn-primary">
            {savingPass ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  )
}
