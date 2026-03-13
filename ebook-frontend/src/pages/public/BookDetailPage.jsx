import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { booksAPI } from '../../services/api'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useAuth } from '../../context/AuthContext'
import StarRating from '../../components/common/StarRating'
import { formatPrice, formatDate, truncate, getErrorMessage } from '../../utils/helpers'
import { useScrollTop } from '../../hooks'
import toast from 'react-hot-toast'

export default function BookDetailPage() {
  useScrollTop()
  const { id } = useParams()
  const { user } = useAuth()
  const { addToCart, isInCart } = useCart()
  const { toggleWishlist, isInWishlist } = useWishlist()
  const navigate = useNavigate()

  const [book, setBook]             = useState(null)
  const [userOwns, setUserOwns]     = useState(false)
  const [userReview, setUserReview] = useState(null)
  const [loading, setLoading]       = useState(true)
  const [showFull, setShowFull]     = useState(false)

  // Review state
  const [reviewRating,  setReviewRating]  = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submitting, setSubmitting]       = useState(false)

  useEffect(() => {
    setLoading(true)
    booksAPI.getById(id).then(res => {
      setBook(res.data.book)
      setUserOwns(res.data.userOwns)
      setUserReview(res.data.userReview)
      if (res.data.userReview) {
        setReviewRating(res.data.userReview.rating)
        setReviewComment(res.data.userReview.comment)
      }
    }).catch(() => navigate('/books'))
    .finally(() => setLoading(false))
  }, [id])

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!user) { toast.error('Sign in to leave a review'); return }
    if (!userOwns) { toast.error('Purchase this book first'); return }
    setSubmitting(true)
    try {
      const res = await booksAPI.addReview(id, { rating: reviewRating, comment: reviewComment })
      setUserReview(res.data.review)
      toast.success('Review submitted!')
      booksAPI.getById(id).then(r => setBook(r.data.book))
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally { setSubmitting(false) }
  }

  if (loading) return (
    <div className="max-w-5xl mx-auto px-4 py-16">
      <div className="flex gap-8">
        <div className="skeleton w-60 h-80 rounded-xl shrink-0" />
        <div className="flex-1 space-y-4">
          <div className="skeleton h-8 w-2/3" />
          <div className="skeleton h-5 w-1/3" />
          <div className="skeleton h-24 w-full" />
        </div>
      </div>
    </div>
  )

  if (!book) return null

  const inCart     = isInCart(book._id)
  const inWishlist = isInWishlist(book._id)
  const desc       = showFull ? book.description : truncate(book.description, 300)

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 py-10">
      {/* Breadcrumb */}
      <nav className="text-xs text-ink-400 mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-ink-700">Home</Link>
        <span>/</span>
        <Link to="/books" className="hover:text-ink-700">Books</Link>
        <span>/</span>
        <span className="text-ink-600 truncate max-w-xs">{book.title}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-10">
        {/* Cover */}
        <div className="shrink-0">
          <div className="relative rounded-xl overflow-hidden shadow-book">
            <img
              src={book.coverImage?.url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=550&fit=crop'}
              alt={book.title}
              className="w-full aspect-[3/4] object-cover"
            />
            {book.isFree && (
              <div className="absolute top-3 left-3 badge bg-emerald-100 text-emerald-700 border border-emerald-200">Free</div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 space-y-2">
            {userOwns ? (
              <Link to={`/reader/${book._id}`} className="btn-gold w-full justify-center py-3">
                📖 Read Now
              </Link>
            ) : inCart ? (
              <Link to="/cart" className="btn-primary w-full justify-center py-3 bg-emerald-700 hover:bg-emerald-800">
                ✓ Go to Cart
              </Link>
            ) : (
              <button onClick={() => addToCart(book._id, book.title)} className="btn-primary w-full justify-center py-3">
                🛒 {book.isFree ? 'Get Free' : `Add to Cart — ${formatPrice(book.price)}`}
              </button>
            )}
            <button onClick={() => toggleWishlist(book._id, book.title)}
              className={`btn-secondary w-full justify-center py-3 ${inWishlist ? 'text-red-500 border-red-200 hover:bg-red-50' : ''}`}>
              {inWishlist ? '❤️ Wishlisted' : '🤍 Add to Wishlist'}
            </button>
          </div>

          {/* Meta */}
          <div className="mt-5 space-y-2 text-sm text-ink-600">
            {[
              ['Format', 'Digital PDF'],
              ['Pages', book.pdfFile?.pages ? `${book.pdfFile.pages} pages` : '—'],
              ['Language', book.language || 'English'],
              ['Publisher', book.publisher || '—'],
              ['Published', book.publishedDate ? formatDate(book.publishedDate, { year: 'numeric', month: 'short' }) : '—'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-ink-400">{k}</span>
                <span className="font-medium text-ink-800">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Details */}
        <div>
          {book.category && (
            <Link to={`/books?category=${book.category._id}`}
              className="text-xs font-medium text-ink-500 hover:text-ink-800 uppercase tracking-widest">
              {book.category.icon} {book.category.name}
            </Link>
          )}
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink-900 mt-2 leading-tight">{book.title}</h1>
          <p className="text-ink-500 text-lg mt-1 font-body">by {book.author}</p>

          <div className="flex items-center gap-4 mt-4">
            <StarRating rating={book.rating?.average || 0} count={book.rating?.count} size="md" />
            {book.totalSales > 0 && (
              <span className="text-xs text-ink-400">{book.totalSales.toLocaleString()} sold</span>
            )}
          </div>

          <div className="flex items-baseline gap-3 mt-4">
            <span className={`font-display font-bold text-3xl ${book.isFree ? 'text-emerald-600' : 'text-ink-900'}`}>
              {formatPrice(book.price)}
            </span>
            {book.originalPrice > book.price && (
              <>
                <span className="text-ink-300 line-through text-lg">{formatPrice(book.originalPrice)}</span>
                <span className="badge bg-red-100 text-red-600">{book.discountPercentage}% OFF</span>
              </>
            )}
          </div>

          {/* Tags */}
          {book.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {book.tags.map(tag => (
                <span key={tag} className="badge bg-ink-100 text-ink-600 border border-ink-200">#{tag}</span>
              ))}
            </div>
          )}

          {/* Description */}
          <div className="mt-6">
            <h3 className="font-display font-semibold text-lg text-ink-900 mb-2">About this book</h3>
            <p className="text-ink-600 leading-relaxed text-sm whitespace-pre-line">{desc}</p>
            {book.description?.length > 300 && (
              <button onClick={() => setShowFull(f => !f)}
                className="text-ink-500 hover:text-ink-900 text-sm font-medium mt-2 transition-colors">
                {showFull ? 'Show less ↑' : 'Read more ↓'}
              </button>
            )}
          </div>

          {/* Reviews */}
          <div className="mt-10">
            <h3 className="font-display font-semibold text-xl text-ink-900 mb-4">
              Reviews {book.rating?.count > 0 && <span className="text-ink-400 font-body text-base">({book.rating.count})</span>}
            </h3>

            {/* Write review */}
            {user && userOwns && (
              <form onSubmit={handleSubmitReview} className="mb-8 p-5 bg-ink-50 rounded-xl border border-ink-100">
                <h4 className="font-body font-semibold text-ink-800 mb-3">{userReview ? 'Edit Your Review' : 'Write a Review'}</h4>
                <StarRating rating={reviewRating} size="lg" interactive onChange={setReviewRating} />
                <textarea
                  value={reviewComment}
                  onChange={e => setReviewComment(e.target.value)}
                  placeholder="Share your thoughts about this book…"
                  rows={4}
                  className="input-field mt-3 resize-none"
                  required minLength={10}
                />
                <button type="submit" disabled={submitting} className="btn-primary mt-3">
                  {submitting ? 'Submitting…' : userReview ? 'Update Review' : 'Submit Review'}
                </button>
              </form>
            )}

            {/* Reviews list */}
            {book.reviews?.length === 0 ? (
              <p className="text-ink-400 text-sm">No reviews yet. Be the first!</p>
            ) : (
              <div className="space-y-4">
                {book.reviews?.map(review => (
                  <div key={review._id} className="p-4 bg-white rounded-xl border border-ink-100 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-ink-900 text-white flex items-center justify-center text-sm font-bold">
                          {review.user?.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-ink-800">{review.user?.name}</p>
                          <p className="text-xs text-ink-400">{formatDate(review.createdAt, { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StarRating rating={review.rating} size="sm" />
                        {review.isVerifiedPurchase && (
                          <span className="badge bg-emerald-50 text-emerald-600 border border-emerald-200 text-xs">✓ Verified</span>
                        )}
                      </div>
                    </div>
                    <p className="text-ink-600 text-sm leading-relaxed">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
