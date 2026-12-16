import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Award, BookOpen, Calculator as CalcIcon, ChartLine, FunctionSquare, Layers, LayoutDashboard, Menu, Moon, Search, Sparkles, Sun, Swords, X, Zap } from 'lucide-react'
import { ProgressBar } from './components/ui'
import { ALL_FORMULAS, CHAPTERS } from './data/materials'
import { levelOf, titleOf, useProgress, XP_PER_LEVEL } from './store/progress'
import Dashboard from './pages/Dashboard'
import Materials from './pages/Materials'
import FormulaExplorer from './pages/FormulaExplorer'
import CalculatorPage from './pages/CalculatorPage'
import Practice from './pages/Practice'
import Flashcards from './pages/Flashcards'
import ProgressPage from './pages/ProgressPage'

export type PageId = 'dashboard' | 'materi' | 'formula' | 'calc' | 'practice' | 'flash' | 'progress'
export interface Nav {
  page: PageId
  params?: { chapter?: number; sub?: string; q?: string; formula?: string; mode?: string; tab?: string }
}
export type Go = (page: PageId, params?: Nav['params']) => void

const NAV: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'materi', label: 'Materi', icon: BookOpen },
  { id: 'formula', label: 'Formula Explorer', icon: FunctionSquare },
  { id: 'calc', label: 'Kalkulator', icon: CalcIcon },
  { id: 'practice', label: 'Practice Arena', icon: Swords },
  { id: 'flash', label: 'Flashcard', icon: Layers },
  { id: 'progress', label: 'Progress', icon: ChartLine },
]

function Splash() {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-bg dark:bg-[#15131f]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative grid h-20 w-20 place-items-center">
          <div className="spinner absolute inset-0 rounded-full border-4 border-primary/20 border-t-primary" />
          <Sparkles className="text-primary" />
        </div>
        <div className="font-display text-xl font-bold tracking-wide">ACTUARY QUEST</div>
        <div className="muted text-sm">Menyiapkan petualanganmu…</div>
      </div>
    </div>
  )
}

function GlobalSearch({ go }: { go: Go }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (t.length < 2) return []
    const out: Array<{ key: string; type: string; title: string; sub: string; action: () => void }> = []
    for (const f of ALL_FORMULAS) {
      if ((f.nama + ' ' + f.raw + ' ' + f.use).toLowerCase().includes(t)) {
        out.push({ key: f.id, type: 'Rumus', title: f.nama, sub: f.pretty, action: () => go('formula', { q: f.nama, formula: f.id }) })
      }
    }
    for (const c of CHAPTERS) {
      for (const s of c.subs) {
        if ((s.title + ' ' + s.concepts.join(' ')).toLowerCase().includes(t)) {
          out.push({ key: s.id, type: `Bab ${c.no}`, title: s.title, sub: c.title, action: () => go('materi', { chapter: c.id, sub: s.id }) })
        }
      }
    }
    return out.slice(0, 8)
  }, [q, go])

  return (
    <div ref={box} className="relative w-full max-w-md">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 dark:text-white/40" />
      <input
        className="input !pl-9"
        placeholder="Cari rumus atau materi… (mis. perpetuitas)"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        aria-label="Cari"
      />
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 animate-pop overflow-y-auto rounded-2xl border border-primary/15 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#211e33]">
          {results.length === 0 ? (
            <div className="muted p-3 text-sm">Tidak ada hasil untuk “{q}”.</div>
          ) : (
            results.map((r) => (
              <button
                key={r.key}
                type="button"
                className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition hover:bg-primary/10"
                onClick={() => {
                  r.action()
                  setOpen(false)
                  setQ('')
                }}
              >
                <span className="mt-0.5 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary dark:bg-secondary/20 dark:text-secondary">{r.type}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{r.title}</span>
                  <span className="math muted block truncate text-xs">{r.sub}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

function Toasts() {
  const { toasts, dismissToast } = useProgress()
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => dismissToast(t.id)}
          className={`pointer-events-auto flex animate-pop items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold shadow-xl ${
            t.kind === 'badge' ? 'bg-accent text-ink' : t.kind === 'success' ? 'bg-success text-ink' : t.kind === 'xp' ? 'bg-primary text-white' : 'bg-white text-ink dark:bg-[#2b2745] dark:text-white'
          }`}
        >
          {t.kind === 'xp' ? <Zap size={16} /> : t.kind === 'badge' ? <Award size={16} /> : <Sparkles size={16} />}
          {t.text}
        </button>
      ))}
    </div>
  )
}

function parseHash(): Nav {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [p, a, b] = h.split('/')
  const ids = NAV.map((n) => n.id)
  const page = (ids.includes(p as PageId) ? p : 'dashboard') as PageId
  if (page === 'materi' && a !== undefined && a !== '') return { page, params: { chapter: Number(a), sub: b } }
  return { page }
}

export default function App() {
  const { s, setDark } = useProgress()
  const [nav, setNav] = useState<Nav>(parseHash)
  const [drawer, setDrawer] = useState(false)
  const [booting, setBooting] = useState(true)
  const mainRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 900)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const h = () => setNav(parseHash())
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])

  const go: Go = useCallback((page, params) => {
    setNav({ page, params })
    setDrawer(false)
    const hash = page === 'materi' && params?.chapter !== undefined ? `#/materi/${params.chapter}/${params.sub ?? ''}` : `#/${page}`
    if (window.location.hash !== hash) history.replaceState(null, '', hash)
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const lvl = levelOf(s.xp)
  const xpInLevel = s.xp % XP_PER_LEVEL

  const sidebar = (
    <div className="flex h-full flex-col gap-4 p-4">
      <button type="button" className="flex items-center gap-3 text-left" onClick={() => go('dashboard')}>
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-secondary text-white shadow-soft">
          <Sparkles size={20} />
        </div>
        <div>
          <div className="font-display text-base font-bold leading-none tracking-wide">ACTUARY QUEST</div>
          <div className="muted text-[10px] leading-tight">Your Journey to Master Actuarial Mathematics</div>
        </div>
      </button>

      <nav className="flex flex-1 flex-col gap-1" aria-label="Navigasi utama">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = nav.page === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => go(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-soft' : 'text-ink/70 hover:bg-primary/10 dark:text-white/70'}`}
            >
              <Icon size={18} /> {label}
            </button>
          )
        })}
      </nav>

      <div className="rounded-2xl bg-primary/10 p-3 dark:bg-white/5">
        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
          <span>Level {lvl} · {titleOf(lvl)}</span>
          <span className="text-primary dark:text-secondary">{s.xp} XP</span>
        </div>
        <ProgressBar value={(xpInLevel / XP_PER_LEVEL) * 100} color="from-accent to-[#ffb255]" label="Progres level" />
        <div className="muted mt-1 text-[10px]">{XP_PER_LEVEL - xpInLevel} XP lagi menuju Level {lvl + 1}</div>
      </div>

      <button type="button" className="btn-soft w-full" onClick={() => setDark(!s.dark)}>
        {s.dark ? <Sun size={16} /> : <Moon size={16} />} {s.dark ? 'Mode terang' : 'Mode gelap'}
      </button>
    </div>
  )

  return (
    <div className="min-h-screen">
      {booting && <Splash />}

      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-primary/10 bg-white/80 backdrop-blur dark:border-white/5 dark:bg-[#1b1830]/90 lg:block">{sidebar}</aside>

      {/* Drawer mobile/tablet */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fadeUp bg-white dark:bg-[#1b1830]">
            <button type="button" className="btn-ghost absolute right-2 top-2 !p-2" onClick={() => setDrawer(false)} aria-label="Tutup menu">
              <X size={18} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-primary/10 bg-bg/85 px-4 py-3 backdrop-blur dark:border-white/5 dark:bg-[#15131f]/85">
          <button type="button" className="btn-ghost !p-2 lg:hidden" onClick={() => setDrawer(true)} aria-label="Buka menu">
            <Menu size={20} />
          </button>
          <GlobalSearch go={go} />
          <div className="ml-auto hidden items-center gap-2 sm:flex">
            <div className="flex items-center gap-1.5 rounded-full bg-accent/40 px-3 py-1.5 text-xs font-bold text-[#7a5a14] dark:bg-accent/20 dark:text-accent" title="Learning streak">
              🔥 {s.streak} hari
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary dark:bg-secondary/15 dark:text-secondary">
              <Zap size={13} /> {s.xp} XP
            </div>
          </div>
          <button type="button" className="btn-ghost !p-2" onClick={() => setDark(!s.dark)} aria-label="Ganti tema">
            {s.dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        <main ref={mainRef} className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          {/* key memaksa remount → animasi transisi halaman */}
          <div key={nav.page + JSON.stringify(nav.params ?? {})} className="animate-fadeUp">
            {nav.page === 'dashboard' && <Dashboard go={go} />}
            {nav.page === 'materi' && <Materials go={go} initial={nav.params} />}
            {nav.page === 'formula' && <FormulaExplorer go={go} initial={nav.params} />}
            {nav.page === 'calc' && <CalculatorPage initial={nav.params} />}
            {nav.page === 'practice' && <Practice go={go} initial={nav.params} />}
            {nav.page === 'flash' && <Flashcards go={go} />}
            {nav.page === 'progress' && <ProgressPage go={go} />}
          </div>
          <footer className="muted mt-10 pb-4 text-center text-xs">
            Understand the Formula. Master the Concept. Conquer the Exam.
            <br />
            Sumber materi: {`Rangkuman Matematika Aktuaria (materi kuliah Departemen Aktuaria ITS)`}
          </footer>
        </main>
      </div>
      <Toasts />
    </div>
  )
}
