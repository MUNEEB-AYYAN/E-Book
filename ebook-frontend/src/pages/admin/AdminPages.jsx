import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { usersAPI, booksAPI, ordersAPI, categoriesAPI } from '../../services/api'
import { formatPrice, formatDate, getErrorMessage } from '../../utils/helpers'
import Pagination from '../../components/common/Pagination'
import { useScrollTop } from '../../hooks'
import toast from 'react-hot-toast'

// ─── Shared Admin Layout wrapper ──────────────────────────────────────────────
function AdminContainer({ title, children }) {
  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <nav className="text-xs text-ink-400 mb-2 flex items-center gap-2">
          <Link to="/admin" className="hover:text-ink-700">Admin</Link>
          <span>/</span>
          <span className="text-ink-600">{title}</span>
        </nav>
        <h1 className="font-display font-bold text-2xl text-ink-900">{title}</h1>
      </div>
      {children}
    </div>
  )
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
export function AdminDashboard() {
  useScrollTop()
  const [stats, setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    usersAPI.getAdminStats().then(r => setStats(r.data.stats)).finally(() => setLoading(false))
  }, [])

  const metrics = stats ? [
    { label: 'Total Users',  value: stats.users.total.toLocaleString(),     sub: `+${stats.users.newThisMonth} this month`, icon: '👥', color: 'bg-blue-50 border-blue-100' },
    { label: 'Total Books',  value: stats.books.total.toLocaleString(),      sub: `${stats.books.published} published`,      icon: '📚', color: 'bg-indigo-50 border-indigo-100' },
    { label: 'Total Orders', value: stats.orders.total.toLocaleString(),     sub: `${stats.orders.completed} completed`,     icon: '🛍️', color: 'bg-emerald-50 border-emerald-100' },
    { label: 'Revenue',      value: formatPrice(stats.revenue.total),         sub: 'All time',                                icon: '💰', color: 'bg-amber-50 border-amber-100' },
  ] : []

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-2xl text-ink-900">Admin Dashboard</h1>
          <p className="text-ink-400 text-sm mt-1">Platform overview and quick actions</p>
        </div>
      </div>

      {/* Quick Nav */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { to: '/admin/books',  icon: '📚', label: 'Manage Books' },
          { to: '/admin/books/new', icon: '➕', label: 'Add Book' },
          { to: '/admin/users',  icon: '👥', label: 'Manage Users' },
          { to: '/admin/orders', icon: '🛍️', label: 'Orders' },
        ].map(({ to, icon, label }) => (
          <Link key={to} to={to}
            className="flex items-center gap-3 bg-white p-4 rounded-xl border border-ink-100 hover:border-ink-300 hover:shadow-card transition-all">
            <span className="text-xl">{icon}</span>
            <span className="text-sm font-medium text-ink-700">{label}</span>
          </Link>
        ))}
      </div>

      {/* Stat cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array(4).fill(0).map((_, i) => <div key={i} className="skeleton h-28 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {metrics.map(({ label, value, sub, icon, color }) => (
            <div key={label} className={`bg-white rounded-xl border p-5 ${color}`}>
              <div className="text-2xl mb-2">{icon}</div>
              <div className="font-display font-bold text-xl text-ink-900">{value}</div>
              <div className="text-xs text-ink-600 font-semibold mt-0.5">{label}</div>
              <div className="text-xs text-ink-400 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Popular books */}
        {stats?.popularBooks?.length > 0 && (
          <div className="bg-white rounded-xl border border-ink-100 p-5">
            <h2 className="font-display font-semibold text-ink-900 mb-4">Top Selling Books</h2>
            <div className="space-y-3">
              {stats.popularBooks.map((book, i) => (
                <div key={book._id} className="flex items-center gap-3">
                  <span className="text-ink-300 font-mono text-sm w-5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-800 truncate">{book.title}</p>
                    <p className="text-xs text-ink-400">{book.totalSales} sales · {formatPrice(book.price)}</p>
                  </div>
                  <div className="text-xs text-gold-500 font-medium">⭐ {book.rating?.average?.toFixed(1)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent orders */}
        {stats?.recentOrders?.length > 0 && (
          <div className="bg-white rounded-xl border border-ink-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-ink-900">Recent Orders</h2>
              <Link to="/admin/orders" className="text-xs text-ink-400 hover:text-ink-700">View all →</Link>
            </div>
            <div className="space-y-3">
              {stats.recentOrders.map(order => (
                <div key={order._id} className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-ink-500">{order.orderNumber}</p>
                    <p className="text-xs text-ink-400 truncate">{order.user?.name}</p>
                  </div>
                  <span className="font-medium text-sm text-ink-900 shrink-0">{formatPrice(order.totalAmount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Manage Books ─────────────────────────────────────────────────────────────
export function ManageBooksPage() {
  useScrollTop()
  const [books, setBooks]         = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [page, setPage]           = useState(1)
  const [deleting, setDeleting]   = useState(null)

  const fetchBooks = () => {
    setLoading(true)
    booksAPI.getAll({ page, limit: 15, search: search || undefined }).then(r => {
      setBooks(r.data.books)
      setPagination(r.data.pagination)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchBooks() }, [page, search])

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return
    setDeleting(id)
    try {
      await booksAPI.delete(id)
      toast.success('Book deleted.')
      fetchBooks()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally { setDeleting(null) }
  }

  return (
    <AdminContainer title="Manage Books">
      <div className="flex items-center justify-between mb-5">
        <div className="relative">
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search books…" className="input-field w-64 pl-9" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <Link to="/admin/books/new" className="btn-primary">+ Add Book</Link>
      </div>

      <div className="bg-white rounded-xl border border-ink-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 border-b border-ink-100">
            <tr>
              {['Cover','Title','Author','Category','Price','Sales','Status','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-ink-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-50">
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <tr key={i}>
                  <td colSpan={8} className="px-4 py-3"><div className="skeleton h-8 rounded" /></td>
                </tr>
              ))
            ) : books.map(book => (
              <tr key={book._id} className="hover:bg-ink-50/50 transition-colors">
                <td className="px-4 py-3">
                  <img src={book.coverImage?.url} alt="" className="w-8 h-11 object-cover rounded shadow-sm" />
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink-900 truncate max-w-[180px]">{book.title}</p>
                </td>
                <td className="px-4 py-3 text-ink-500 truncate max-w-[120px]">{book.author}</td>
                <td className="px-4 py-3">
                  <span className="badge bg-ink-100 text-ink-600">{book.category?.name || '—'}</span>
                </td>
                <td className="px-4 py-3 font-medium text-ink-900">{formatPrice(book.price)}</td>
                <td className="px-4 py-3 text-ink-500">{book.totalSales}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${book.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                    {book.isPublished ? 'Live' : 'Draft'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link to={`/admin/books/${book._id}/edit`}
                      className="text-xs px-2.5 py-1 rounded bg-ink-100 text-ink-700 hover:bg-ink-200 transition-colors">Edit</Link>
                    <button onClick={() => handleDelete(book._id, book.title)}
                      disabled={deleting === book._id}
                      className="text-xs px-2.5 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50">
                      {deleting === book._id ? '…' : 'Del'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && books.length === 0 && (
          <div className="text-center py-12 text-ink-400">
            <div className="text-3xl mb-2">📭</div>
            <p>No books found</p>
          </div>
        )}
      </div>

      <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
    </AdminContainer>
  )
}

// ─── Add / Edit Book ──────────────────────────────────────────────────────────
export function BookFormPage() {
  useScrollTop()
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [categories, setCategories] = useState([])
  const [loading, setLoading]   = useState(isEdit)
  const [saving, setSaving]     = useState(false)

  const [form, setForm] = useState({
    title: '', author: '', description: '', category: '',
    price: '', originalPrice: '', language: 'English',
    publisher: '', isbn: '', isFeatured: false, isPublished: true,
    previewPages: 10, tags: '',
  })
  const [coverFile, setCoverFile] = useState(null)
  const [pdfFile, setPdfFile]     = useState(null)
  const [coverPreview, setCoverPreview] = useState('')

  useEffect(() => {
    categoriesAPI.getAll().then(r => setCategories(r.data.categories))
    if (isEdit) {
      booksAPI.getById(id).then(r => {
        const b = r.data.book
        setForm({
          title: b.title, author: b.author, description: b.description,
          category: b.category?._id || '', price: b.price,
          originalPrice: b.originalPrice || '', language: b.language || 'English',
          publisher: b.publisher || '', isbn: b.isbn || '',
          isFeatured: b.isFeatured, isPublished: b.isPublished,
          previewPages: b.previewPages || 10,
          tags: b.tags?.join(', ') || '',
        })
        setCoverPreview(b.coverImage?.url || '')
      }).finally(() => setLoading(false))
    }
  }, [id])

  const handleCoverChange = (e) => {
    const file = e.target.files[0]
    if (file) { setCoverFile(file); setCoverPreview(URL.createObjectURL(file)) }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'tags') fd.append(k, JSON.stringify(v.split(',').map(t => t.trim()).filter(Boolean)))
        else fd.append(k, v)
      })
      if (coverFile) fd.append('coverImage', coverFile)
      if (pdfFile)   fd.append('pdfFile', pdfFile)

      if (isEdit) await booksAPI.update(id, fd)
      else        await booksAPI.create(fd)

      toast.success(isEdit ? 'Book updated!' : 'Book created!')
      navigate('/admin/books')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally { setSaving(false) }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  if (loading) return <AdminContainer title="Loading…"><div className="skeleton h-96 rounded-xl" /></AdminContainer>

  return (
    <AdminContainer title={isEdit ? 'Edit Book' : 'Add New Book'}>
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
          {/* Cover upload */}
          <div>
            <div className="bg-white rounded-xl border border-ink-100 p-5 sticky top-20">
              <h3 className="font-display font-semibold text-ink-900 mb-4">Cover Image</h3>
              <label className="block cursor-pointer">
                <div className="aspect-[3/4] rounded-lg overflow-hidden bg-ink-50 border-2 border-dashed border-ink-200 hover:border-ink-400 transition-colors flex items-center justify-center">
                  {coverPreview
                    ? <img src={coverPreview} alt="Preview" className="w-full h-full object-cover" />
                    : <div className="text-center p-4"><div className="text-3xl mb-2">🖼️</div><p className="text-xs text-ink-400">Click to upload cover</p></div>
                  }
                </div>
                <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
              </label>
              <p className="text-xs text-ink-400 mt-2 text-center">JPG, PNG, WebP · Max 50MB</p>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">PDF File</label>
                <label className="block cursor-pointer">
                  <div className="border-2 border-dashed border-ink-200 hover:border-ink-400 rounded-lg p-3 text-center transition-colors">
                    <p className="text-xs text-ink-500">{pdfFile ? `✅ ${pdfFile.name}` : 'Click to upload PDF'}</p>
                  </div>
                  <input type="file" accept="application/pdf" onChange={e => setPdfFile(e.target.files[0])} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="space-y-5">
            <div className="bg-white rounded-xl border border-ink-100 p-6 space-y-4">
              <h3 className="font-display font-semibold text-ink-900 border-b border-ink-100 pb-3">Book Details</h3>

              {[
                { key: 'title',  label: 'Title',  type: 'text', placeholder: 'Book title', required: true },
                { key: 'author', label: 'Author', type: 'text', placeholder: 'Author name', required: true },
              ].map(({ key, label, ...props }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">{label}</label>
                  <input value={form[key]} onChange={set(key)} className="input-field" {...props} />
                </div>
              ))}

              <div>
                <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Description *</label>
                <textarea value={form.description} onChange={set('description')} rows={5}
                  className="input-field resize-none" placeholder="Book description…" required minLength={20} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Category *</label>
                <select value={form.category} onChange={set('category')} className="input-field" required>
                  <option value="">Select category…</option>
                  {categories.map(c => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Price ($) *</label>
                  <input type="number" value={form.price} onChange={set('price')} className="input-field" min={0} step={0.01} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Original Price ($)</label>
                  <input type="number" value={form.originalPrice} onChange={set('originalPrice')} className="input-field" min={0} step={0.01} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: 'language',  label: 'Language',  placeholder: 'English' },
                  { key: 'publisher', label: 'Publisher',  placeholder: 'Publisher' },
                  { key: 'isbn',      label: 'ISBN',       placeholder: '978-…' },
                ].map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">{label}</label>
                    <input value={form[key]} onChange={set(key)} className="input-field" placeholder={placeholder} />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Preview Pages</label>
                  <input type="number" value={form.previewPages} onChange={set('previewPages')} className="input-field" min={0} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Tags (comma separated)</label>
                <input value={form.tags} onChange={set('tags')} className="input-field" placeholder="fiction, classic, bestseller" />
              </div>

              {/* Toggles */}
              <div className="flex gap-8 pt-2">
                {[
                  { key: 'isFeatured', label: 'Featured' },
                  { key: 'isPublished', label: 'Published' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <div onClick={() => setForm(f => ({ ...f, [key]: !f[key] }))}
                      className={`w-10 h-5 rounded-full transition-colors relative ${form[key] ? 'bg-ink-900' : 'bg-ink-200'}`}>
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form[key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </div>
                    <span className="text-sm text-ink-600">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 justify-end">
              <Link to="/admin/books" className="btn-secondary px-6">Cancel</Link>
              <button type="submit" disabled={saving} className="btn-primary px-8 py-3">
                {saving ? 'Saving…' : isEdit ? 'Update Book' : 'Create Book'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </AdminContainer>
  )
}

// ─── Manage Users ─────────────────────────────────────────────────────────────
export function ManageUsersPage() {
  useScrollTop()
  const [users, setUsers]         = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [page, setPage]           = useState(1)

  const fetchUsers = () => {
    setLoading(true)
    usersAPI.getAllUsers({ page, limit: 20, search: search || undefined })
      .then(r => { setUsers(r.data.users); setPagination(r.data.pagination) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [page, search])

  const toggleStatus = async (user) => {
    try {
      await usersAPI.updateUserStatus(user._id, !user.isActive)
      toast.success(`User ${!user.isActive ? 'activated' : 'deactivated'}`)
      fetchUsers()
    } catch (err) { toast.error(getErrorMessage(err)) }
  }

  return (
    <AdminContainer title="Manage Users">
      <div className="flex items-center gap-3 mb-5">
        <div className="relative">
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search users…" className="input-field w-64 pl-9" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <span className="text-sm text-ink-400">{pagination.total ?? '—'} total users</span>
      </div>

      <div className="bg-white rounded-xl border border-ink-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 border-b border-ink-100">
            <tr>
              {['User','Role','Books','Joined','Status','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-ink-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-50">
            {loading ? Array(5).fill(0).map((_, i) => (
              <tr key={i}><td colSpan={6} className="px-4 py-3"><div className="skeleton h-8 rounded" /></td></tr>
            )) : users.map(user => (
              <tr key={user._id} className="hover:bg-ink-50/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-ink-900 text-white flex items-center justify-center text-sm font-bold shrink-0">
                      {user.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-ink-900 truncate max-w-[160px]">{user.name}</p>
                      <p className="text-xs text-ink-400 truncate max-w-[160px]">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`badge ${user.role === 'admin' ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-600'}`}>{user.role}</span>
                </td>
                <td className="px-4 py-3 text-ink-500">{user.purchasedBooks?.length ?? 0}</td>
                <td className="px-4 py-3 text-ink-400 text-xs">{formatDate(user.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${user.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                    {user.isActive ? 'Active' : 'Banned'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleStatus(user)}
                    className={`text-xs px-2.5 py-1 rounded transition-colors ${
                      user.isActive ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                    }`}>
                    {user.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && users.length === 0 && (
          <div className="text-center py-12 text-ink-400">No users found</div>
        )}
      </div>

      <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
    </AdminContainer>
  )
}

// ─── Admin Orders ─────────────────────────────────────────────────────────────
export function AdminOrdersPage() {
  useScrollTop()
  const [orders, setOrders]       = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading]     = useState(true)
  const [status, setStatus]       = useState('')
  const [page, setPage]           = useState(1)

  useEffect(() => {
    setLoading(true)
    ordersAPI.getAll({ page, limit: 20, status: status || undefined })
      .then(r => { setOrders(r.data.orders); setPagination(r.data.pagination) })
      .finally(() => setLoading(false))
  }, [page, status])

  const statusBadge = (s) => ({
    completed: 'bg-emerald-100 text-emerald-700',
    pending:   'bg-yellow-100 text-yellow-700',
    failed:    'bg-red-100 text-red-600',
    refunded:  'bg-ink-100 text-ink-500',
  }[s] || 'bg-ink-100 text-ink-500')

  return (
    <AdminContainer title="Order Management">
      <div className="flex items-center gap-3 mb-5">
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }} className="input-field w-44">
          <option value="">All Statuses</option>
          {['completed','pending','failed','refunded'].map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <span className="text-sm text-ink-400">{pagination.total ?? '—'} orders</span>
      </div>

      <div className="bg-white rounded-xl border border-ink-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 border-b border-ink-100">
            <tr>
              {['Order #','Customer','Books','Amount','Date','Status'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-ink-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-50">
            {loading ? Array(5).fill(0).map((_, i) => (
              <tr key={i}><td colSpan={6} className="px-4 py-3"><div className="skeleton h-8 rounded" /></td></tr>
            )) : orders.map(order => (
              <tr key={order._id} className="hover:bg-ink-50/50 transition-colors">
                <td className="px-4 py-3 font-mono text-xs text-ink-500">{order.orderNumber}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink-800 truncate max-w-[140px]">{order.user?.name}</p>
                  <p className="text-xs text-ink-400 truncate max-w-[140px]">{order.user?.email}</p>
                </td>
                <td className="px-4 py-3 text-ink-500">{order.books?.length} book{order.books?.length !== 1 ? 's' : ''}</td>
                <td className="px-4 py-3 font-bold text-ink-900">{formatPrice(order.totalAmount)}</td>
                <td className="px-4 py-3 text-ink-400 text-xs">{formatDate(order.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${statusBadge(order.paymentStatus)}`}>{order.paymentStatus}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && orders.length === 0 && (
          <div className="text-center py-12 text-ink-400">No orders found</div>
        )}
      </div>

      <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
    </AdminContainer>
  )
}

// ─── Admin Categories ─────────────────────────────────────────────────────────
export function AdminCategoriesPage() {
  useScrollTop()
  const [categories, setCategories] = useState([])
  const [loading, setLoading]       = useState(true)
  const [form, setForm] = useState({ name: '', description: '', icon: '📚', color: '#6366f1', sortOrder: 0 })
  const [saving, setSaving] = useState(false)

  const fetch = () => {
    categoriesAPI.getAll().then(r => setCategories(r.data.categories)).finally(() => setLoading(false))
  }
  useEffect(() => { fetch() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await categoriesAPI.create(form)
      toast.success('Category created!')
      setForm({ name: '', description: '', icon: '📚', color: '#6366f1', sortOrder: 0 })
      fetch()
    } catch (err) { toast.error(getErrorMessage(err)) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return
    try {
      await categoriesAPI.delete(id)
      toast.success('Category deleted.')
      fetch()
    } catch (err) { toast.error(getErrorMessage(err)) }
  }

  return (
    <AdminContainer title="Manage Categories">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
        {/* Categories list */}
        <div className="bg-white rounded-xl border border-ink-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 border-b border-ink-100">
              <tr>
                {['Category','Books','Sort','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-ink-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {loading ? Array(4).fill(0).map((_, i) => (
                <tr key={i}><td colSpan={4} className="px-4 py-3"><div className="skeleton h-8 rounded" /></td></tr>
              )) : categories.map(cat => (
                <tr key={cat._id} className="hover:bg-ink-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
                        style={{ background: cat.color + '20' }}>{cat.icon}</div>
                      <div>
                        <p className="font-medium text-ink-900">{cat.name}</p>
                        <p className="text-xs text-ink-400 truncate max-w-[180px]">{cat.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-500">{cat.bookCount ?? 0}</td>
                  <td className="px-4 py-3 text-ink-500">{cat.sortOrder}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => handleDelete(cat._id, cat.name)}
                      className="text-xs px-2.5 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Create form */}
        <div className="bg-white rounded-xl border border-ink-100 p-5 h-fit sticky top-20">
          <h3 className="font-display font-semibold text-ink-900 mb-5">Add Category</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            {[
              { key: 'name', label: 'Name *', placeholder: 'e.g. Horror', required: true },
              { key: 'description', label: 'Description', placeholder: 'Short description' },
              { key: 'icon', label: 'Icon (emoji)', placeholder: '📚' },
            ].map(({ key, label, placeholder, required }) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">{label}</label>
                <input value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                  className="input-field" placeholder={placeholder} required={required} />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Color</label>
              <div className="flex items-center gap-3">
                <input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                  className="w-10 h-10 rounded-lg border border-ink-200 cursor-pointer" />
                <input value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                  className="input-field font-mono text-sm" placeholder="#6366f1" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Sort Order</label>
              <input type="number" value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))}
                className="input-field" min={0} />
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full justify-center py-2.5">
              {saving ? 'Creating…' : 'Create Category'}
            </button>
          </form>
        </div>
      </div>
    </AdminContainer>
  )
}
