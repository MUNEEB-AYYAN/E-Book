import { Outlet } from 'react-router-dom'
import Navbar from '../components/common/Navbar'
import Footer from '../components/common/Footer'

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-parchment">
      <Navbar />
      <main className="flex-1 pt-16">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

export function AdminLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="flex-1 pt-16">
        <Outlet />
      </div>
    </div>
  )
}

export function ReaderLayout() {
  return (
    <div className="min-h-screen bg-neutral-100">
      <Outlet />
    </div>
  )
}
