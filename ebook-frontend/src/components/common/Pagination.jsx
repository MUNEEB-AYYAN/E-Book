export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null

  const range = []
  const delta = 2
  for (let i = Math.max(1, page - delta); i <= Math.min(pages, page + delta); i++) {
    range.push(i)
  }

  return (
    <div className="flex items-center justify-center gap-1 mt-10">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className="w-9 h-9 flex items-center justify-center rounded-lg border border-ink-200 text-ink-600 hover:bg-ink-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm"
      >
        ‹
      </button>

      {range[0] > 1 && (
        <>
          <button onClick={() => onChange(1)} className="w-9 h-9 flex items-center justify-center rounded-lg text-sm text-ink-600 hover:bg-ink-50 transition-colors">1</button>
          {range[0] > 2 && <span className="w-9 h-9 flex items-center justify-center text-ink-300 text-sm">…</span>}
        </>
      )}

      {range.map(p => (
        <button key={p} onClick={() => onChange(p)}
          className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
            p === page
              ? 'bg-ink-900 text-white shadow-sm'
              : 'text-ink-600 hover:bg-ink-50'
          }`}
        >{p}</button>
      ))}

      {range[range.length - 1] < pages && (
        <>
          {range[range.length - 1] < pages - 1 && <span className="w-9 h-9 flex items-center justify-center text-ink-300 text-sm">…</span>}
          <button onClick={() => onChange(pages)} className="w-9 h-9 flex items-center justify-center rounded-lg text-sm text-ink-600 hover:bg-ink-50 transition-colors">{pages}</button>
        </>
      )}

      <button
        onClick={() => onChange(page + 1)}
        disabled={page === pages}
        className="w-9 h-9 flex items-center justify-center rounded-lg border border-ink-200 text-ink-600 hover:bg-ink-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm"
      >
        ›
      </button>
    </div>
  )
}
