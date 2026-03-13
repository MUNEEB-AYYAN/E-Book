import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/helpers'
import toast from 'react-hot-toast'

export function LoginPage() {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [form, setForm]         = useState({ email: '', password: '' })
  const [loading, setLoading]   = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form)
      navigate(from, { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-parchment flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-ink-950 items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0"
          style={{ backgroundImage: 'radial-gradient(circle at 30% 70%, #3d3d92 0%, transparent 50%), radial-gradient(circle at 70% 30%, #6464c5 0%, transparent 40%)' }} />
        <div className="relative text-center px-12">
          <div className="text-6xl mb-6">📚</div>
          <h2 className="font-display font-bold text-4xl text-white mb-4">Welcome back,<br/>reader.</h2>
          <p className="text-ink-300 font-body">Your library awaits.</p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-ink-900 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm">📚</span>
            </div>
            <span className="font-display font-bold text-xl text-ink-900">E-Book</span>
          </div>

          <h1 className="font-display font-bold text-2xl text-ink-900 mb-1">Sign in</h1>
          <p className="text-ink-400 text-sm mb-8">Don't have an account? <Link to="/register" className="text-ink-600 hover:text-ink-900 font-medium">Register</Link></p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink-600 uppercase tracking-wide mb-1.5">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="input-field" placeholder="you@example.com" required autoFocus />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-600 uppercase tracking-wide mb-1.5">Password</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input-field pr-10" placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 text-xs">
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="text-right mt-1.5">
                <Link to="/forgot-password" className="text-xs text-ink-400 hover:text-ink-700">Forgot password?</Link>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 mt-2">
              {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Signing in…</> : 'Sign In →'}
            </button>
          </form>

          <div className="mt-6 p-4 bg-ink-50 rounded-xl border border-ink-100">
            <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Demo accounts</p>
            <div className="space-y-1">
              {[
                { label: 'Admin', email: 'admin@ebook.com', pass: 'Admin123!' },
                { label: 'User',  email: 'user@ebook.com',  pass: 'User123!' },
              ].map(({ label, email, pass }) => (
                <button key={label} onClick={() => setForm({ email, password: pass })}
                  className="w-full text-left text-xs text-ink-600 hover:text-ink-900 px-2 py-1 rounded hover:bg-ink-100 transition-colors">
                  <span className="font-semibold">{label}:</span> {email}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm]         = useState({ name: '', email: '', password: '' })
  const [loading, setLoading]   = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-parchment flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-ink-900 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm">📚</span>
          </div>
          <span className="font-display font-bold text-xl text-ink-900">E-Book</span>
        </div>

        <h1 className="font-display font-bold text-2xl text-ink-900 mb-1">Create account</h1>
        <p className="text-ink-400 text-sm mb-8">Already have one? <Link to="/login" className="text-ink-600 hover:text-ink-900 font-medium">Sign in</Link></p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { key: 'name',     label: 'Full Name',  type: 'text',     placeholder: 'Jane Reader' },
            { key: 'email',    label: 'Email',      type: 'email',    placeholder: 'you@example.com' },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-ink-600 uppercase tracking-wide mb-1.5">{label}</label>
              <input type={type} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                className="input-field" placeholder={placeholder} required />
            </div>
          ))}

          <div>
            <label className="block text-xs font-semibold text-ink-600 uppercase tracking-wide mb-1.5">Password</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                className="input-field pr-10" placeholder="Min. 6 characters" required minLength={6} />
              <button type="button" onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 text-xs">
                {showPass ? 'Hide' : 'Show'}
              </button>
            </div>
            <p className="text-xs text-ink-400 mt-1">Must include uppercase, lowercase, and a number.</p>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 mt-2">
            {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating…</> : 'Create Account →'}
          </button>
        </form>
      </div>
    </div>
  )
}
