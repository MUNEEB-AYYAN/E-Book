import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { ordersAPI } from '../../services/api'
import { formatPrice, getErrorMessage } from '../../utils/helpers'
import { useScrollTop } from '../../hooks'
import toast from 'react-hot-toast'

export default function CartPage() {
  useScrollTop()
  const { cart, total, itemCount, removeFromCart, clearCart, loading } = useCart()
  const navigate = useNavigate()
  const [checkingOut, setCheckingOut] = useState(false)

  const handleCheckout = async () => {
    setCheckingOut(true)
    try {
      const res = await ordersAPI.checkout()
      window.location.href = res.data.url
    } catch (err) {
      toast.error(getErrorMessage(err))
      setCheckingOut(false)
    }
  }

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="skeleton h-8 w-40 mb-8" />
      <div className="space-y-4">{Array(3).fill(0).map((_, i) => <div key={i} className="skeleton h-24 rounded-xl" />)}</div>
    </div>
  )

  const items = cart?.items || []

  return (
    <div className="page-enter max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display font-bold text-3xl text-ink-900 mb-8">
        Shopping Cart <span className="text-ink-400 font-body text-xl">({itemCount})</span>
      </h1>

      {items.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🛒</div>
          <h2 className="font-display font-semibold text-2xl text-ink-900 mb-2">Your cart is empty</h2>
          <p className="text-ink-400 mb-8">Add some books to get started!</p>
          <Link to="/books" className="btn-primary px-8 py-3">Browse Books</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
          {/* Items */}
          <div className="space-y-4">
            {items.map(({ book, addedAt }) => (
              <div key={book?._id} className="flex gap-4 bg-white rounded-xl p-4 border border-ink-100 shadow-sm">
                <Link to={`/books/${book?._id}`} className="shrink-0">
                  <img
                    src={book?.coverImage?.url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=280&fit=crop'}
                    alt={book?.title}
                    className="w-16 h-22 object-cover rounded-lg shadow-sm"
                    style={{ height: '88px' }}
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/books/${book?._id}`}>
                    <h3 className="font-display font-semibold text-ink-900 hover:text-ink-600 transition-colors line-clamp-2">{book?.title}</h3>
                  </Link>
                  <p className="text-ink-400 text-sm">{book?.author}</p>
                  <p className={`font-bold mt-2 ${book?.isFree ? 'text-emerald-600' : 'text-ink-900'}`}>
                    {formatPrice(book?.price || 0)}
                  </p>
                </div>
                <button onClick={() => removeFromCart(book?._id)}
                  className="shrink-0 p-2 text-ink-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}

            <button onClick={clearCart} className="text-sm text-ink-400 hover:text-red-500 transition-colors">
              Clear cart
            </button>
          </div>

          {/* Summary */}
          <div className="bg-white rounded-xl border border-ink-100 shadow-sm p-6 h-fit sticky top-20">
            <h2 className="font-display font-semibold text-lg text-ink-900 mb-5">Order Summary</h2>

            <div className="space-y-3 mb-5">
              {items.map(({ book }) => (
                <div key={book?._id} className="flex justify-between text-sm">
                  <span className="text-ink-600 truncate max-w-[160px]">{book?.title}</span>
                  <span className="font-medium text-ink-900 shrink-0">{formatPrice(book?.price || 0)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-ink-100 pt-4 mb-6">
              <div className="flex justify-between font-bold">
                <span className="text-ink-900">Total</span>
                <span className="text-xl text-ink-900">{formatPrice(total)}</span>
              </div>
            </div>

            <button onClick={handleCheckout} disabled={checkingOut}
              className="btn-gold w-full justify-center py-3 text-base">
              {checkingOut
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Redirecting…</>
                : '💳 Checkout with Stripe'
              }
            </button>
            <p className="text-xs text-ink-400 text-center mt-3">Secure payment via Stripe</p>
          </div>
        </div>
      )}
    </div>
  )
}
