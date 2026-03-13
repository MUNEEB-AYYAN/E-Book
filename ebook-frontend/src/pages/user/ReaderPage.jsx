import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { booksAPI, usersAPI } from '../../services/api'
import { useDebounce } from '../../hooks'
import toast from 'react-hot-toast'

const THEMES = {
  light:   { bg: '#faf8f5', text: '#1a1a4a', side: '#f0f0f8' },
  sepia:   { bg: '#f8f3e8', text: '#3b2f1a', side: '#ede8d8' },
  dark:    { bg: '#1a1a2e', text: '#e8e8f0', side: '#12122a' },
}

export default function ReaderPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [book, setBook]         = useState(null)
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading]   = useState(true)

  const [currentPage, setCurrentPage]  = useState(1)
  const [fontSize, setFontSize]        = useState(16)
  const [theme, setTheme]              = useState('light')
  const [sidebarTab, setSidebarTab]    = useState('toc')
  const [sidebarOpen, setSidebarOpen]  = useState(true)
  const [toolbarVisible, setToolbarVisible] = useState(true)

  const totalPages = book?.pdfFile?.pages || 1
  const progress   = Math.round((currentPage / totalPages) * 100)
  const colors     = THEMES[theme]

  const debouncedPage = useDebounce(currentPage, 1000)

  // ── Load book & bookmarks ───────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true)
    booksAPI.getReader(id)
      .then(async res => {
        setBook(res.data.book)
        // Restore progress
        const prog = await usersAPI.getProgress(id).catch(() => ({ data: { progress: null } }))
        if (prog.data.progress) setCurrentPage(prog.data.progress.currentPage)
        // Bookmarks
        const bm = await usersAPI.getBookmarks(id).catch(() => ({ data: { bookmarks: [] } }))
        setBookmarks(bm.data.bookmarks)
      })
      .catch(() => { toast.error('You need to purchase this book first.'); navigate(`/books/${id}`) })
      .finally(() => setLoading(false))
  }, [id])

  // ── Auto-save progress ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!book || debouncedPage === 1) return
    usersAPI.updateProgress({ bookId: id, currentPage: debouncedPage, percentage: progress })
      .catch(() => {})
  }, [debouncedPage, book])

  const goToPage = (p) => setCurrentPage(Math.max(1, Math.min(totalPages, p)))

  const addBookmark = async () => {
    try {
      const res = await usersAPI.addBookmark({ bookId: id, pageNumber: currentPage, label: `Page ${currentPage}` })
      setBookmarks(prev => [...prev, res.data.bookmark])
      toast.success(`Bookmarked page ${currentPage}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not bookmark')
    }
  }

  const removeBookmark = async (bmId) => {
    await usersAPI.deleteBookmark(bmId)
    setBookmarks(prev => prev.filter(b => b._id !== bmId))
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-ink-950">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-ink-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-ink-400 text-sm font-body">Loading reader…</p>
      </div>
    </div>
  )

  // TOC mock sections (in real app, parse from PDF)
  const tocItems = Array.from({ length: Math.min(10, Math.floor(totalPages / 30)) + 1 }, (_, i) => ({
    label: i === 0 ? 'Introduction' : `Chapter ${i}`,
    page: i === 0 ? 1 : Math.floor((totalPages / 10) * i),
  }))

  return (
    <div className="flex h-screen overflow-hidden font-body" style={{ background: colors.bg, color: colors.text }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      {sidebarOpen && (
        <aside className="w-64 shrink-0 border-r flex flex-col h-full"
          style={{ background: colors.side, borderColor: theme === 'dark' ? '#2a2a4a' : '#e4e4f7' }}>
          {/* Sidebar header */}
          <div className="px-4 py-3 border-b" style={{ borderColor: theme === 'dark' ? '#2a2a4a' : '#e4e4f7' }}>
            <p className="font-display font-bold text-sm truncate">{book?.title}</p>
            <p className="text-xs opacity-50 mt-0.5">{book?.author}</p>
          </div>

          {/* Tabs */}
          <div className="flex border-b" style={{ borderColor: theme === 'dark' ? '#2a2a4a' : '#e4e4f7' }}>
            {[['toc','Contents'],['bookmarks','Marks']].map(([key, label]) => (
              <button key={key} onClick={() => setSidebarTab(key)}
                className={`flex-1 py-2 text-xs font-medium transition-colors ${sidebarTab === key ? 'border-b-2 border-ink-500' : 'opacity-50'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {sidebarTab === 'toc' ? (
              tocItems.map((item, i) => (
                <button key={i} onClick={() => goToPage(item.page)}
                  className="w-full text-left px-4 py-2.5 text-xs hover:bg-black/5 transition-colors flex items-center justify-between">
                  <span className="truncate">{item.label}</span>
                  <span className="opacity-40 shrink-0 ml-2">{item.page}</span>
                </button>
              ))
            ) : bookmarks.length === 0 ? (
              <p className="px-4 py-8 text-xs opacity-40 text-center">No bookmarks yet.<br/>Press 🔖 to add one.</p>
            ) : (
              bookmarks.map(bm => (
                <div key={bm._id} className="flex items-center justify-between px-4 py-2 hover:bg-black/5 group">
                  <button onClick={() => goToPage(bm.pageNumber)} className="text-left flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{bm.label}</p>
                    <p className="text-xs opacity-40">Page {bm.pageNumber}</p>
                  </button>
                  <button onClick={() => removeBookmark(bm._id)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all text-xs">✕</button>
                </div>
              ))
            )}
          </div>
        </aside>
      )}

      {/* ── Main reading area ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">

        {/* Top toolbar */}
        {toolbarVisible && (
          <div className="shrink-0 flex items-center justify-between px-4 py-2 border-b"
            style={{ background: colors.side, borderColor: theme === 'dark' ? '#2a2a4a' : '#e4e4f7' }}>
            <div className="flex items-center gap-2">
              <button onClick={() => setSidebarOpen(s => !s)}
                className="p-1.5 rounded hover:bg-black/10 transition-colors text-sm" title="Toggle sidebar">
                ☰
              </button>
              <Link to="/library" className="p-1.5 rounded hover:bg-black/10 transition-colors text-sm" title="Back to library">
                ← Library
              </Link>
            </div>

            <div className="flex items-center gap-1">
              {/* Theme */}
              {Object.keys(THEMES).map(t => (
                <button key={t} onClick={() => setTheme(t)}
                  className={`w-5 h-5 rounded-full border-2 transition-all ${theme === t ? 'border-ink-500 scale-110' : 'border-transparent'}`}
                  style={{ background: THEMES[t].bg }} title={t} />
              ))}

              {/* Font size */}
              <div className="flex items-center gap-1 ml-3">
                <button onClick={() => setFontSize(s => Math.max(12, s - 1))} className="w-7 h-7 flex items-center justify-center rounded hover:bg-black/10 text-sm font-bold">A-</button>
                <span className="text-xs opacity-50 w-8 text-center">{fontSize}px</span>
                <button onClick={() => setFontSize(s => Math.min(24, s + 1))} className="w-7 h-7 flex items-center justify-center rounded hover:bg-black/10 text-sm font-bold">A+</button>
              </div>

              {/* Bookmark */}
              <button onClick={addBookmark} className="p-1.5 rounded hover:bg-black/10 transition-colors ml-2" title="Bookmark this page">🔖</button>
            </div>
          </div>
        )}

        {/* Reading content */}
        <div className="flex-1 overflow-y-auto relative">
          <button onClick={() => setToolbarVisible(v => !v)}
            className="absolute top-2 right-3 text-xs opacity-20 hover:opacity-60 transition-opacity z-10">
            {toolbarVisible ? '▲' : '▼'}
          </button>

          <div className="max-w-2xl mx-auto px-8 py-12">
            {/* Page header */}
            <div className="text-center mb-10 opacity-30">
              <p className="text-xs uppercase tracking-widest">{book?.title}</p>
            </div>

            {/* Mock reading content */}
            <div style={{ fontSize: `${fontSize}px`, lineHeight: 1.85, fontFamily: '"Playfair Display", Georgia, serif' }}>
              <h2 className="text-2xl font-bold mb-6 text-center">
                {tocItems.find(t => t.page <= currentPage)?.label || 'Introduction'}
              </h2>
              <p className="mb-4 text-justify opacity-90">
                This is page {currentPage} of {totalPages}. In a production environment with a real PDF URL, this would render the actual PDF content here using a PDF.js viewer or an iframe pointing to the Cloudinary-hosted PDF.
              </p>
              <p className="mb-4 text-justify opacity-75">
                The reader supports dark mode, sepia mode, adjustable font sizes, bookmarks, progress tracking, and a table of contents. All reading state is persisted to the backend automatically.
              </p>
              <p className="mb-4 text-justify opacity-75">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
              </p>
              <p className="text-justify opacity-75">
                Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
              </p>
            </div>

            {/* Progress bar */}
            <div className="mt-16 opacity-30">
              <div className="h-0.5 rounded-full overflow-hidden" style={{ background: 'currentColor', opacity: 0.2 }}>
                <div className="h-full rounded-full" style={{ width: `${progress}%`, background: 'currentColor', opacity: 1 }} />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom navigation */}
        <div className="shrink-0 flex items-center justify-between px-6 py-3 border-t"
          style={{ background: colors.side, borderColor: theme === 'dark' ? '#2a2a4a' : '#e4e4f7' }}>
          <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage <= 1}
            className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-black/10 disabled:opacity-30 transition-colors">
            ← Prev
          </button>

          <div className="flex items-center gap-3 text-xs">
            <span className="opacity-50">Page</span>
            <input
              type="number" value={currentPage}
              onChange={e => goToPage(parseInt(e.target.value) || 1)}
              className="w-14 text-center rounded border border-current/20 py-1 bg-transparent text-sm"
              min={1} max={totalPages}
            />
            <span className="opacity-50">of {totalPages}</span>
            <span className="ml-2 px-2 py-0.5 rounded-full text-xs" style={{ background: 'currentColor', color: colors.bg, opacity: 0.7 }}>
              {progress}%
            </span>
          </div>

          <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= totalPages}
            className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-black/10 disabled:opacity-30 transition-colors">
            Next →
          </button>
        </div>
      </div>
    </div>
  )
}
