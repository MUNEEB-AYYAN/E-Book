import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useAuth } from '../../context/AuthContext'
import StarRating from '../common/StarRating'
import { formatPrice, truncate } from '../../utils/helpers'

export function BookCard({ book }) {
  const { user } = useAuth()
  const { addToCart, isInCart } = useCart()
  const { toggleWishlist, isInWishlist } = useWishlist()

  const inCart      = isInCart(book._id)
  const inWishlist  = isInWishlist(book._id)
  const owned       = user?.purchasedBooks?.includes(book._id)

  return (
    <div className="book-card group">
      {/* Cover */}
      <Link to={`/books/${book._id}`} className="block relative overflow-hidden aspect-[3/4]">
        <img
          src={book.coverImage?.url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=550&fit=crop'}
          alt={book.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {book.isFree && (
            <span className="badge bg-emerald-100 text-emerald-700 border border-emerald-200">Free</span>
          )}
          {book.discountPercentage > 0 && (
            <span className="badge bg-red-100 text-red-600 border border-red-200">-{book.discountPercentage}%</span>
          )}
          {book.isFeatured && (
            <span className="badge bg-gold-300/80 text-amber-800">⭐ Featured</span>
          )}
        </div>
        {/* Wishlist button */}
        <button
          onClick={(e) => { e.preventDefault(); toggleWishlist(book._id, book.title) }}
          className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm shadow-sm hover:scale-110 transition-transform"
        >
          <span className="text-base">{inWishlist ? '❤️' : '🤍'}</span>
        </button>
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-ink-950/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
          <p className="text-white text-xs leading-relaxed line-clamp-3 font-body">
            {truncate(book.description, 100)}
          </p>
        </div>
      </Link>

      {/* Info */}
      <div className="p-4">
        <Link to={`/books/${book._id}`}>
          <h3 className="font-display font-semibold text-sm text-ink-900 leading-tight line-clamp-2 hover:text-ink-600 transition-colors mb-1">
            {book.title}
          </h3>
        </Link>
        <p className="text-xs text-ink-400 font-body mb-2 truncate">{book.author}</p>

        {book.rating?.count > 0 && (
          <div className="mb-3">
            <StarRating rating={book.rating.average} count={book.rating.count} />
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className={`font-body font-bold text-sm ${book.isFree ? 'text-emerald-600' : 'text-ink-900'}`}>
              {formatPrice(book.price)}
            </span>
            {book.originalPrice > book.price && (
              <span className="text-xs text-ink-300 line-through font-body">{formatPrice(book.originalPrice)}</span>
            )}
          </div>

          {owned ? (
            <Link to={`/reader/${book._id}`}
              className="text-xs font-medium text-ink-500 hover:text-ink-900 transition-colors">
              Read →
            </Link>
          ) : inCart ? (
            <Link to="/cart"
              className="text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
              In Cart ✓
            </Link>
          ) : (
            <button
              onClick={() => addToCart(book._id, book.title)}
              className="text-xs font-medium px-3 py-1.5 bg-ink-900 text-white rounded-lg hover:bg-ink-700 transition-colors"
            >
              {book.isFree ? 'Get Free' : 'Add'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-card">
      <div className="skeleton aspect-[3/4]" />
      <div className="p-4 space-y-2">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-3 w-1/3" />
        <div className="flex justify-between items-center mt-3">
          <div className="skeleton h-5 w-16" />
          <div className="skeleton h-7 w-16 rounded-lg" />
        </div>
      </div>
    </div>
  )
}
