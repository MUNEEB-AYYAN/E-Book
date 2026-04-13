import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { cartAPI } from '../services/api'
import { useAuth } from './AuthContext'
import toast from 'react-hot-toast'

const CartContext = createContext(null)

export const CartProvider = ({ children }) => {
  const { user } = useAuth()
  const [cart, setCart]           = useState(null)
  const [total, setTotal]         = useState(0)
  const [itemCount, setItemCount] = useState(0)
  const [loading, setLoading]     = useState(false)

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart(null)
      setTotal(0)
      setItemCount(0)
      return
    }
    try {
      setLoading(true)
      const res = await cartAPI.get()
      setCart(res.data.cart)
      setTotal(res.data.total)
      setItemCount(res.data.itemCount)
    } catch {
      // silent fail
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  const addToCart = useCallback(async (bookId, bookTitle) => {
    try {
      await cartAPI.add(bookId)
      await fetchCart()
      toast.success('"' + bookTitle + '" added to cart!')
    } catch (err) {
      toast.error(err.response && err.response.data && err.response.data.message
        ? err.response.data.message
        : 'Could not add to cart')
      throw err
    }
  }, [fetchCart])

  const removeFromCart = useCallback(async (bookId) => {
    try {
      await cartAPI.remove(bookId)
      await fetchCart()
    } catch (err) {
      toast.error(err.response && err.response.data && err.response.data.message
        ? err.response.data.message
        : 'Could not remove from cart')
    }
  }, [fetchCart])

  const clearCart = useCallback(async () => {
    try {
      await cartAPI.clear()
      await fetchCart()
    } catch {
      // silent fail
    }
  }, [fetchCart])

  const isInCart = useCallback((bookId) => {
    if (!cart || !cart.items) return false
    return cart.items.some(function(item) {
      return item.book && item.book._id === bookId
    })
  }, [cart])

  return (
    <CartContext.Provider value={{
      cart,
      total,
      itemCount,
      loading,
      addToCart,
      removeFromCart,
      clearCart,
      isInCart,
      refetch: fetchCart,   // ← exposed so CartPage can refresh after payment
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}