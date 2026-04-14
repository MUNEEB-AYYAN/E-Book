import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor: attach token ────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

// ── Response interceptor: handle 401 ────────────────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authAPI = {
  register:        (data) => api.post('/auth/register', data),
  login:           (data) => api.post('/auth/login', data),
  getMe:           ()     => api.get('/auth/me'),
  updateProfile:   (data) => api.put('/auth/profile', data),
  updatePassword:  (data) => api.put('/auth/password', data),
  forgotPassword:  (data) => api.post('/auth/forgot-password', data),
  resetPassword:   (token, data) => api.put(`/auth/reset-password/${token}`, data),
}

// ─── Books ───────────────────────────────────────────────────────────────────
export const booksAPI = {
  getAll:     (params) => api.get('/books', { params }),
  getFeatured:(params) => api.get('/books/featured', { params }),
  getPopular: (params) => api.get('/books/popular', { params }),
  getById:    (id)     => api.get(`/books/${id}`),
  getReader:  (id)     => api.get(`/books/${id}/reader`),
  create:     (data)   => api.post('/books', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:     (id, data) => api.put(`/books/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete:     (id)     => api.delete(`/books/${id}`),
  addReview:  (id, data)       => api.post(`/books/${id}/reviews`, data),
  deleteReview: (id, reviewId) => api.delete(`/books/${id}/reviews/${reviewId}`),
}

// ─── Cart ────────────────────────────────────────────────────────────────────
export const cartAPI = {
  get:    ()       => api.get('/cart'),
  add:    (bookId) => api.post('/cart/add', { bookId }),
  remove: (bookId) => api.delete(`/cart/remove/${bookId}`),
  clear:  ()       => api.delete('/cart/clear'),
}

// ─── Orders ──────────────────────────────────────────────────────────────────
// ── Replace the ordersAPI block in src/services/api.js with this ──────────────

// ─────────────────────────────────────────────────────────────────────────────
// In your src/services/api.js, find the ordersAPI block and REPLACE it with this
// ─────────────────────────────────────────────────────────────────────────────

export const ordersAPI = {
  // Creates Razorpay order on backend
  // Returns: { razorpayOrderId, amount, currency, keyId, items, user }
  checkout: () => api.post('/orders/checkout'),

  // Verifies Razorpay payment signature after popup success
  // payload must have: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
  confirm: (payload) => api.post('/orders/confirm', payload),

  // Get current user's orders
  getMy: (params) => api.get('/orders/my', { params }),

  // Get single order by ID
  getById: (id) => api.get('/orders/' + id),

  // Get all orders - admin only
  getAll: (params) => api.get('/orders', { params }),

  // Refund an order - admin only
  refund: (id, reason) => api.put('/orders/' + id + '/refund', { reason }),
}
// ─── Users ───────────────────────────────────────────────────────────────────
export const usersAPI = {
  getLibrary:          ()           => api.get('/users/library'),
  getWishlist:         ()           => api.get('/users/wishlist'),
  toggleWishlist:      (bookId)     => api.post(`/users/wishlist/${bookId}`),
  updateProgress:      (data)       => api.post('/users/reading-progress', data),
  getProgress:         (bookId)     => api.get(`/users/reading-progress/${bookId}`),
  getBookmarks:        (bookId)     => api.get(`/users/bookmarks/${bookId}`),
  addBookmark:         (data)       => api.post('/users/bookmarks', data),
  updateBookmark:      (id, data)   => api.put(`/users/bookmarks/${id}`, data),
  deleteBookmark:      (id)         => api.delete(`/users/bookmarks/${id}`),
  // Admin
  getAdminStats:       ()           => api.get('/users/admin/stats'),
  getAllUsers:          (params)     => api.get('/users/admin/all', { params }),
  getUserById:         (id)         => api.get(`/users/admin/${id}`),
  updateUserStatus:    (id, isActive) => api.put(`/users/admin/${id}/status`, { isActive }),
  updateUserRole:      (id, role)   => api.put(`/users/admin/${id}/role`, { role }),
}

// ─── Categories ───────────────────────────────────────────────────────────────
export const categoriesAPI = {
  getAll:   ()       => api.get('/categories'),
  getById:  (id)     => api.get(`/categories/${id}`),
  create:   (data)   => api.post('/categories', data),
  update:   (id, d)  => api.put(`/categories/${id}`, d),
  delete:   (id)     => api.delete(`/categories/${id}`),
}

export default api
