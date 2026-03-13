import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { MainLayout, AdminLayout, ReaderLayout } from './layouts/index'
import { ProtectedRoute, AdminRoute } from './components/common/ProtectedRoute'

// Public pages
const HomePage       = lazy(() => import('./pages/public/HomePage'))
const BooksPage      = lazy(() => import('./pages/public/BooksPage'))
const BookDetailPage = lazy(() => import('./pages/public/BookDetailPage'))
const CategoriesPage = lazy(() => import('./pages/public/CategoriesPage'))
const LoginPage      = lazy(() => import('./pages/public/AuthPages').then(m => ({ default: m.LoginPage })))
const RegisterPage   = lazy(() => import('./pages/public/AuthPages').then(m => ({ default: m.RegisterPage })))

// User pages
const CartPage         = lazy(() => import('./pages/user/CartPage'))
const ReaderPage       = lazy(() => import('./pages/user/ReaderPage'))
const DashboardPage    = lazy(() => import('./pages/user/UserPages').then(m => ({ default: m.DashboardPage })))
const LibraryPage      = lazy(() => import('./pages/user/UserPages').then(m => ({ default: m.LibraryPage })))
const WishlistPage     = lazy(() => import('./pages/user/UserPages').then(m => ({ default: m.WishlistPage })))
const OrdersPage       = lazy(() => import('./pages/user/UserPages').then(m => ({ default: m.OrdersPage })))
const OrderSuccessPage = lazy(() => import('./pages/user/UserPages').then(m => ({ default: m.OrderSuccessPage })))
const ProfilePage      = lazy(() => import('./pages/user/UserPages').then(m => ({ default: m.ProfilePage })))

// Admin pages
const AdminDashboard      = lazy(() => import('./pages/admin/AdminPages').then(m => ({ default: m.AdminDashboard })))
const ManageBooksPage     = lazy(() => import('./pages/admin/AdminPages').then(m => ({ default: m.ManageBooksPage })))
const BookFormPage        = lazy(() => import('./pages/admin/AdminPages').then(m => ({ default: m.BookFormPage })))
const ManageUsersPage     = lazy(() => import('./pages/admin/AdminPages').then(m => ({ default: m.ManageUsersPage })))
const AdminOrdersPage     = lazy(() => import('./pages/admin/AdminPages').then(m => ({ default: m.AdminOrdersPage })))
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminPages').then(m => ({ default: m.AdminCategoriesPage })))

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-ink-400 border-t-transparent rounded-full animate-spin" />
  </div>
)

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* Main layout */}
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="books" element={<BooksPage />} />
          <Route path="books/:id" element={<BookDetailPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />

          <Route path="cart"     element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
          <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="library"  element={<ProtectedRoute><LibraryPage /></ProtectedRoute>} />
          <Route path="wishlist" element={<ProtectedRoute><WishlistPage /></ProtectedRoute>} />
          <Route path="orders"   element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
          <Route path="orders/success" element={<ProtectedRoute><OrderSuccessPage /></ProtectedRoute>} />
          <Route path="profile"  element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        </Route>

        {/* Reader layout (no navbar/footer) */}
        <Route element={<ReaderLayout />}>
          <Route path="reader/:id" element={<ProtectedRoute><ReaderPage /></ProtectedRoute>} />
        </Route>

        {/* Admin layout */}
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="books" element={<AdminRoute><ManageBooksPage /></AdminRoute>} />
          <Route path="books/new" element={<AdminRoute><BookFormPage /></AdminRoute>} />
          <Route path="books/:id/edit" element={<AdminRoute><BookFormPage /></AdminRoute>} />
          <Route path="users" element={<AdminRoute><ManageUsersPage /></AdminRoute>} />
          <Route path="orders" element={<AdminRoute><AdminOrdersPage /></AdminRoute>} />
          <Route path="categories" element={<AdminRoute><AdminCategoriesPage /></AdminRoute>} />
        </Route>

        {/* 404 */}
        <Route path="*" element={
          <div className="min-h-screen bg-parchment flex flex-col items-center justify-center text-center px-4">
            <div className="text-7xl mb-4">📭</div>
            <h1 className="font-display font-bold text-4xl text-ink-900 mb-2">404</h1>
            <p className="text-ink-400 mb-8">This page doesn't exist.</p>
            <a href="/" className="btn-primary px-8 py-3">Go Home</a>
          </div>
        } />

      </Routes>
    </Suspense>
  )
}
