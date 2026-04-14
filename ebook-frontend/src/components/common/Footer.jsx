import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-ink-950 text-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-ink-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm">📚</span>
              </div>
              <span className="font-display font-bold text-xl">E-Book</span>
            </div>
            <p className="text-ink-300 text-sm leading-relaxed max-w-xs">
              Your digital bookstore. Browse thousands of books, read online, and build your personal library.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display font-semibold text-sm uppercase tracking-widest text-ink-400 mb-4">Explore</h4>
            <ul className="space-y-2">
              {[
                { to: '/books', label: 'Browse Books' },
                { to: '/categories', label: 'Categories' },
                { to: '/books?isFree=true', label: 'Free Books' },
                { to: '/books?isFeatured=true', label: 'Featured' },
              ].map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-ink-300 hover:text-white text-sm transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="font-display font-semibold text-sm uppercase tracking-widest text-ink-400 mb-4">Account</h4>
            <ul className="space-y-2">
              {[
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/library', label: 'My Library' },
                { to: '/orders', label: 'Orders' },
                { to: '/profile', label: 'Profile' },
              ].map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-ink-300 hover:text-white text-sm transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-ink-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-ink-400 text-xs"> {new Date().getFullYear()} E-Book Store.Created by Md Muneebuddin &  Abdul Basit.</p>
          <p className="text-ink-500 text-xs">Built with ❤️ using MERN Stack</p>
        </div>
      </div>
    </footer>
  )
}
