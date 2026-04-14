import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { ordersAPI } from '../../services/api'
import { formatPrice, getErrorMessage } from '../../utils/helpers'
import { useScrollTop } from '../../hooks'
import toast from 'react-hot-toast'

// ─────────────────────────────────────────────────────────────────────────────
// Loads the Razorpay checkout.js script from their CDN
// Returns true if loaded successfully, false if failed
// ─────────────────────────────────────────────────────────────────────────────
function loadRazorpayScript() {
  return new Promise(function(resolve) {
    // Already loaded
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const script    = document.createElement('script')
    script.src      = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload   = function() { resolve(true) }
    script.onerror  = function() { resolve(false) }
    document.body.appendChild(script)
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// Cart Page
// ─────────────────────────────────────────────────────────────────────────────
export default function CartPage() {
  useScrollTop()

  const { cart, total, itemCount, removeFromCart, clearCart, loading, refetch } = useCart()
  const navigate      = useNavigate()
  const [checkingOut, setCheckingOut] = useState(false)

  // ── Handle Razorpay checkout ──────────────────────────────────────────────
  const handleCheckout = async () => {
    setCheckingOut(true)

    try {
      // ── Step 1: Load Razorpay script ────────────────────────────────────────
      const scriptLoaded = await loadRazorpayScript()
      if (!scriptLoaded) {
        toast.error('Could not load Razorpay. Check your internet connection.')
        setCheckingOut(false)
        return
      }

      // ── Step 2: Create Razorpay order on our backend ────────────────────────
      const response = await ordersAPI.checkout()
      const data     = response.data

      if (!data.razorpayOrderId || !data.keyId) {
        toast.error('Failed to create payment order. Please try again.')
        setCheckingOut(false)
        return
      }

      // ── Step 3: Configure and open Razorpay popup ───────────────────────────
      const options = {
        // Your Razorpay Key ID (starts with rzp_test_ in test mode)
        key: data.keyId,

        // Amount in paise (100 paise = 1 INR)
        amount: data.amount,

        // Currency
        currency: data.currency || 'INR',

        // Shown in the popup header
        name: 'E-Book Store',

        // Shown below the name
        description: (data.items ? data.items.length : 1) + ' book(s)',

        // Logo shown in popup (using a book image)
        image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=80&h=80&fit=crop',

        // Razorpay order ID from our backend
        order_id: data.razorpayOrderId,

        // Pre-fill user details in the form
        prefill: {
          name:  data.user ? data.user.name  : '',
          email: data.user ? data.user.email : '',
        },

        // Theme color
        theme: {
          color: '#1a1a4a',
        },

        // Called when user closes the popup without paying
        modal: {
          ondismiss: function() {
            toast('Payment cancelled.', { icon: 'ℹ️' })
            setCheckingOut(false)
          },
        },

        // ── Called automatically when payment succeeds ──────────────────────
        // response contains: razorpay_order_id, razorpay_payment_id, razorpay_signature
        handler: async function(response) {
          try {
            toast.loading('Verifying payment…', { id: 'verify' })

            // Send all 3 values to our backend for verification
            await ordersAPI.confirm({
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
            })

            toast.dismiss('verify')
            toast.success('Payment successful! Books added to your library.')

            // Refresh cart (will now be empty)
            if (typeof refetch === 'function') {
              await refetch()
            }

            // Redirect to success page
            navigate('/orders/success?payment_id=' + response.razorpay_payment_id)

          } catch (err) {
            toast.dismiss('verify')
            toast.error(getErrorMessage(err))
            setCheckingOut(false)
          }
        },
      }

      // Create Razorpay instance and open popup
      const rzp = new window.Razorpay(options)

      // Called if payment fails inside the popup
      rzp.on('payment.failed', function(response) {
        const description = response.error ? response.error.description : 'Unknown error'
        toast.error('Payment failed: ' + description)
        setCheckingOut(false)
      })

      // Open the payment popup
      rzp.open()

      // Re-enable button once popup is open (user can close and retry)
      setCheckingOut(false)

    } catch (err) {
      toast.error(getErrorMessage(err))
      setCheckingOut(false)
    }
  }

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <div className="skeleton h-8 w-40 rounded" />
        {[0, 1, 2].map(function(i) {
          return <div key={i} className="skeleton h-24 rounded-xl" />
        })}
      </div>
    )
  }

  const items = cart && cart.items ? cart.items : []

  return (
    <div className="page-enter max-w-4xl mx-auto px-4 sm:px-6 py-10">

      {/* Page title */}
      <h1 className="font-display font-bold text-3xl text-ink-900 mb-8">
        Shopping Cart{' '}
        <span className="text-ink-400 font-body font-normal text-xl">({itemCount})</span>
      </h1>

      {/* Empty state */}
      {items.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🛒</div>
          <h2 className="font-display font-semibold text-2xl text-ink-900 mb-2">
            Your cart is empty
          </h2>
          <p className="text-ink-400 mb-8">Add some books to get started!</p>
          <Link to="/books" className="btn-primary px-8 py-3">Browse Books</Link>
        </div>

      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">

          {/* ── Left: Cart items ──────────────────────────────────────────── */}
          <div className="space-y-4">
            {items.map(function(item, index) {
              const book = item.book

              // Safe fallbacks if book is null
              const bookId     = book ? book._id    : String(index)
              const bookTitle  = book ? book.title  : 'Unknown Book'
              const bookAuthor = book ? book.author : ''
              const bookPrice  = book && book.price  ? book.price  : 0
              const bookFree   = book ? !!book.isFree : false
              const bookCover  = book && book.coverImage && book.coverImage.url
                ? book.coverImage.url
                : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=280&fit=crop'

              return (
                <div
                  key={bookId}
                  className="flex gap-4 bg-white rounded-xl p-4 border border-ink-100 shadow-sm"
                >
                  {/* Cover */}
                  <Link to={'/books/' + bookId} className="shrink-0">
                    <img
                      src={bookCover}
                      alt={bookTitle}
                      className="w-16 rounded-lg shadow-sm object-cover"
                      style={{ height: '88px' }}
                    />
                  </Link>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <Link to={'/books/' + bookId}>
                      <h3 className="font-display font-semibold text-ink-900 hover:text-ink-600 transition-colors line-clamp-2">
                        {bookTitle}
                      </h3>
                    </Link>
                    <p className="text-ink-400 text-sm mt-0.5">{bookAuthor}</p>
                    <p className={'font-bold mt-2 text-sm ' + (bookFree ? 'text-emerald-600' : 'text-ink-900')}>
                      {formatPrice(bookPrice)}
                    </p>
                  </div>

                  {/* Remove button */}
                  <button
                    type="button"
                    onClick={function() { removeFromCart(book ? book._id : '') }}
                    className="shrink-0 p-2 text-ink-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Remove from cart"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              )
            })}

            {/* Clear cart */}
            <button
              type="button"
              onClick={clearCart}
              className="text-sm text-ink-400 hover:text-red-500 transition-colors"
            >
              Clear cart
            </button>
          </div>

          {/* ── Right: Order summary ──────────────────────────────────────── */}
          <div className="bg-white rounded-xl border border-ink-100 shadow-sm p-6 h-fit sticky top-20">
            <h2 className="font-display font-semibold text-lg text-ink-900 mb-5">
              Order Summary
            </h2>

            {/* Line items */}
            <div className="space-y-3 mb-5">
              {items.map(function(item, index) {
                const book  = item.book
                const id    = book ? book._id   : String(index)
                const title = book ? book.title : 'Unknown Book'
                const price = book && book.price ? book.price : 0
                return (
                  <div key={id} className="flex justify-between text-sm">
                    <span className="text-ink-600 truncate max-w-[160px]">{title}</span>
                    <span className="font-medium text-ink-900 shrink-0 ml-2">
                      {formatPrice(price)}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Total */}
            <div className="border-t border-ink-100 pt-4 mb-6">
              <div className="flex justify-between font-bold">
                <span className="text-ink-900">Total</span>
                <span className="text-xl text-ink-900">{formatPrice(total)}</span>
              </div>
            </div>

            {/* Pay button */}
            <button
              type="button"
              onClick={handleCheckout}
              disabled={checkingOut}
              className="btn-gold w-full justify-center py-3 text-base"
            >
              {checkingOut ? (
                <span className="flex items-center justify-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full animate-spin inline-block"
                    style={{
                      border:          '2px solid rgba(255,255,255,0.3)',
                      borderTopColor:  'white',
                    }}
                  />
                  Loading…
                </span>
              ) : (
                '💳 Pay with Razorpay'
              )}
            </button>

            {/* Razorpay trust badge */}
            <div className="flex items-center justify-center gap-1.5 mt-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="#3395FF" />
              </svg>
              <span className="text-xs text-ink-400">Secured by Razorpay</span>
            </div>

            {/* Accepted payment methods */}
            <div className="flex items-center justify-center flex-wrap gap-1.5 mt-2">
              {['UPI', 'Cards', 'NetBanking', 'Wallets'].map(function(method) {
                return (
                  <span
                    key={method}
                    className="text-xs px-1.5 py-0.5 bg-ink-50 text-ink-400 rounded border border-ink-100"
                  >
                    {method}
                  </span>
                )
              })}
            </div>
          </div>

        </div>
      )}
    </div>
  )
}