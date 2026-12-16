import { useEffect, useMemo, useState } from 'react'
import { FunctionSquare, GitCompareArrows, Search, Star, X } from 'lucide-react'
import type { Go, Nav } from '../App'
import { FormulaCard } from '../components/FormulaCard'
import { EmptyState, MathBlock, PageHeader, Tag } from '../components/ui'
import { ALL_FORMULAS, CHAPTERS, FORMULA_BY_ID, type Formula } from '../data/materials'
import { useProgress } from '../store/progress'

export default function FormulaExplorer({ go, initial }: { go: Go; initial?: Nav['params'] }) {
  const { s, notify } = useProgress()
  const [q, setQ] = useState(initial?.q ?? '')
  const [chapter, setChapter] = useState<number | 'all'>('all')
  const [favOnly, setFavOnly] = useState(false)
  const [compare, setCompare] = useState<string[]>([])

  useEffect(() => {
    if (initial?.formula) {
      requestAnimationFrame(() => document.getElementById(initial.formula!)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    }
  }, [initial?.formula])

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return ALL_FORMULAS.filter((f) => {
      if (chapter !== 'all' && f.ch !== chapter) return false
      if (favOnly && !s.favorites.includes(f.id)) return false
      if (!t) return true
      const hay = [f.nama, f.raw, f.pretty, f.use, f.when, ...f.syms.map((x) => x.sym + ' ' + x.desc)].join(' ').toLowerCase()
      return t.split(/\s+/).every((w) => hay.includes(w))
    })
  }, [q, chapter, favOnly, s.favorites])

  const toggleCompare = (id: string) =>
    setCompare((c) => {
      if (c.includes(id)) return c.filter((x) => x !== id)
      if (c.length >= 3) {
        notify('Maksimal 3 rumus untuk dibandingkan', 'info')
        return c
      }
      return [...c, id]
    })

  const showSimilar = (f: Formula) => {
    setCompare([f.id, ...f.similar].slice(0, 3))
    requestAnimationFrame(() => document.getElementById('compare-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const compared = compare.map((id) => FORMULA_BY_ID.get(id)!).filter(Boolean)

  return (
    <div>
      <PageHeader
        icon={<FunctionSquare size={22} />}
        title="Formula Explorer"
        subtitle={`${ALL_FORMULAS.length} rumus dari seluruh bab. Cari, bandingkan, dan uji pemahamanmu.`}
        right={<Tag tone="accent">{s.favorites.length} favorit</Tag>}
      />

      {/* Filter */}
      <div className="card mb-5 space-y-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
          <input className="input !pl-9" placeholder="Cari berdasarkan keyword: perpetuitas, saldo, duration, kupon…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari rumus" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`chip ${chapter === 'all' ? 'chip-active' : ''}`} onClick={() => setChapter('all')}>Semua bab</button>
          {CHAPTERS.map((c) => (
            <button key={c.id} type="button" className={`chip ${chapter === c.id ? 'chip-active' : ''}`} onClick={() => setChapter(c.id)}>
              {c.emoji} Bab {c.no} · {c.short}
            </button>
          ))}
          <button type="button" className={`chip ${favOnly ? 'chip-active' : ''}`} onClick={() => setFavOnly((v) => !v)}>
            <Star size={12} /> Favorit saja
          </button>
        </div>
      </div>

      {/* Panel perbandingan */}
      {compared.length > 0 && (
        <section id="compare-panel" className="card mb-5 animate-fadeUp border-primary/30">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold"><GitCompareArrows size={18} /> Perbandingan rumus</h2>
            <button type="button" className="btn-ghost !py-1.5 !text-xs" onClick={() => setCompare([])}><X size={14} /> Tutup</button>
          </div>
          {compared.length < 2 && <p className="muted mb-3 text-sm">Pilih minimal satu rumus lagi (centang “Banding”) untuk membandingkan.</p>}
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(compared.length, 3)}, minmax(0, 1fr))` }}>
            {compared.map((f) => (
              <div key={f.id} className="min-w-0 rounded-xl border border-primary/15 p-3 dark:border-white/10">
                <Tag>Bab {f.ch + 1}</Tag>
                <div className="mt-1 text-sm font-semibold leading-snug">{f.nama}</div>
                <MathBlock className="mt-2 !px-2 !py-2 !text-sm">{f.pretty}</MathBlock>
                <div className="label mt-3">Kapan dipakai</div>
                <p className="text-xs leading-relaxed">{f.when}</p>
                <div className="label mt-3">Simbol</div>
                <ul className="space-y-1 text-xs">
                  {f.syms.map((x) => (
                    <li key={x.sym + x.desc}><span className="math font-bold text-primary dark:text-secondary">{x.sym}</span> — {x.desc}</li>
                  ))}
                </ul>
                <button type="button" className="btn-ghost mt-2 !px-2 !py-1 !text-xs" onClick={() => toggleCompare(f.id)}>Keluarkan</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Daftar */}
      <div className="muted mb-2 text-xs">{list.length} rumus ditemukan</div>
      {list.length === 0 ? (
        <EmptyState
          title={favOnly && !s.favorites.length ? 'Belum ada rumus favorit' : 'Rumus tidak ditemukan'}
          text={favOnly && !s.favorites.length ? 'Tekan ikon bintang pada sebuah rumus untuk menyimpannya di sini.' : 'Coba keyword lain, atau reset filter bab.'}
          action={<button type="button" className="btn-soft" onClick={() => { setQ(''); setChapter('all'); setFavOnly(false) }}>Reset filter</button>}
        />
      ) : (
        <div className="space-y-3">
          {list.map((f) => (
            <FormulaCard key={f.id} f={f} showChapter defaultOpen={initial?.formula === f.id} compareChecked={compare.includes(f.id)} onToggleCompare={toggleCompare} onShowSimilar={showSimilar} />
          ))}
        </div>
      )}
      <div className="mt-6 text-center">
        <button type="button" className="btn-soft" onClick={() => go('calc')}>Coba di Kalkulator</button>
      </div>
    </div>
  )
}
