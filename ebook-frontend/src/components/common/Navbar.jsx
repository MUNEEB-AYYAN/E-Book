import { useState, useEffect } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()
  const [scrolled, setScrolled]     = useState(false)
  const [menuOpen, setMenuOpen]     = useState(false)
  const [dropOpen, setDropOpen]     = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-white/95 backdrop-blur-md shadow-card' : 'bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-ink-900 rounded-lg flex items-center justify-center group-hover:bg-ink-700 transition-colors">
              <span className="text-white text-sm">📚</span>
            </div>
            <span className="font-display font-bold text-xl text-ink-900">E-Book</span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-1">
            {[
              { to: '/books', label: 'Browse' },
              { to: '/categories', label: 'Categories' },
            ].map(({ to, label }) => (
              <NavLink key={to} to={to}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-lg text-sm font-body font-medium transition-colors ${
                    isActive ? 'bg-ink-100 text-ink-900' : 'text-ink-600 hover:text-ink-900 hover:bg-ink-50'
                  }`
                }
              >{label}</NavLink>
            ))}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                {/* Cart */}
                <Link to="/cart" className="relative p-2 text-ink-600 hover:text-ink-900 hover:bg-ink-50 rounded-lg transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-ink-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {itemCount > 9 ? '9+' : itemCount}
                    </span>
                  )}
                </Link>

                {/* User dropdown */}
                <div className="relative">
                  <button onClick={() => setDropOpen(d => !d)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-ink-50 transition-colors">
                    <div className="w-8 h-8 bg-ink-900 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      {user.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="text-sm font-medium text-ink-700">{user.name?.split(' ')[0]}</span>
                    <svg className={`w-4 h-4 text-ink-400 transition-transform ${dropOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {dropOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-card-hover border border-ink-100 py-1 z-50 animate-fade-in"
                      onMouseLeave={() => setDropOpen(false)}>
                      <div className="px-4 py-2 border-b border-ink-100">
                        <p className="text-xs text-ink-400 font-medium uppercase tracking-wide">Account</p>
                        <p className="text-sm font-medium text-ink-900 truncate">{user.email}</p>
                      </div>
                      {[
                        { to: '/dashboard', icon: '⊞', label: 'Dashboard' },
                        { to: '/library', icon: '📖', label: 'My Library' },
                        { to: '/orders', icon: '🛍️', label: 'Orders' },
                        { to: '/profile', icon: '👤', label: 'Profile' },
                      ].map(({ to, icon, label }) => (
                        <Link key={to} to={to}
                          onClick={() => setDropOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink-700 hover:bg-ink-50 hover:text-ink-900 transition-colors">
                          <span>{icon}</span>{label}
                        </Link>
                      ))}
                      {isAdmin && (
                        <Link to="/admin" onClick={() => setDropOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink-700 hover:bg-ink-50 transition-colors border-t border-ink-100">
                          <span>⚙️</span> Admin Panel
                        </Link>
                      )}
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-ink-100">
                        <span>🚪</span> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm py-2">Sign In</Link>
                <Link to="/register" className="btn-primary text-sm py-2">Get Started</Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button onClick={() => setMenuOpen(m => !m)}
            className="md:hidden p-2 rounded-lg text-ink-600 hover:bg-ink-50">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-ink-100 px-4 py-4 space-y-1 shadow-lg animate-fade-in">
          <Link to="/books" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm text-ink-700 hover:bg-ink-50">Browse Books</Link>
          <Link to="/categories" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm text-ink-700 hover:bg-ink-50">Categories</Link>
          {user ? (
            <>
              <Link to="/cart" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm text-ink-700 hover:bg-ink-50">Cart {itemCount > 0 && `(${itemCount})`}</Link>
              <Link to="/library" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm text-ink-700 hover:bg-ink-50">My Library</Link>
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm text-ink-700 hover:bg-ink-50">Dashboard</Link>
              {isAdmin && <Link to="/admin" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm text-ink-700 hover:bg-ink-50">Admin</Link>}
              <button onClick={() => { handleLogout(); setMenuOpen(false) }} className="w-full text-left px-4 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50">Sign Out</button>
            </>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary flex-1 justify-center text-sm py-2">Sign In</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary flex-1 justify-center text-sm py-2">Register</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
