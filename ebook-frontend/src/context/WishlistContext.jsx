import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { usersAPI } from '../services/api'
import { useAuth } from './AuthContext'
import toast from 'react-hot-toast'

const WishlistContext = createContext(null)

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth()
  const [wishlist, setWishlist] = useState([])

  const fetchWishlist = useCallback(async () => {
    if (!user) { setWishlist([]); return }
    try {
      const res = await usersAPI.getWishlist()
      setWishlist(res.data.wishlist || [])
    } catch { /* silent */ }
  }, [user])

  useEffect(() => { fetchWishlist() }, [fetchWishlist])

  const toggleWishlist = useCallback(async (bookId, bookTitle) => {
    if (!user) { toast.error('Sign in to save books to your wishlist'); return }
    try {
      const res = await usersAPI.toggleWishlist(bookId)
      setWishlist(prev =>
        res.data.inWishlist
          ? [...prev, { _id: bookId, title: bookTitle }]
          : prev.filter(b => b._id !== bookId)
      )
      toast.success(res.data.message)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update wishlist')
    }
  }, [user])

  const isInWishlist = useCallback((bookId) => {
    return wishlist.some(b => b._id === bookId)
  }, [wishlist])

  return (
    <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist, refetch: fetchWishlist }}>
      {children}
    </WishlistContext.Provider>
  )
}

export const useWishlist = () => {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider')
  return ctx
}
