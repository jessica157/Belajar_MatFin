import { useState } from 'react'
import { Brain, ChevronDown, GitCompareArrows, Star } from 'lucide-react'
import type { Formula } from '../data/materials'
import { CHAPTERS } from '../data/materials'
import { formulaQuiz, type Question } from '../lib/quiz'
import { useProgress } from '../store/progress'
import { MathBlock, QuestionCard, Tag } from './ui'

interface Props {
  f: Formula
  /** kartu terbuka sejak awal */
  defaultOpen?: boolean
  showChapter?: boolean
  compareChecked?: boolean
  onToggleCompare?: (id: string) => void
  onShowSimilar?: (f: Formula) => void
}

export function FormulaCard({ f, defaultOpen = false, showChapter = false, compareChecked, onToggleCompare, onShowSimilar }: Props) {
  const { s, toggleFavorite, viewFormula, recordAnswer } = useProgress()
  const [open, setOpen] = useState(defaultOpen)
  const [quiz, setQuiz] = useState<Question | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const fav = s.favorites.includes(f.id)

  const toggle = () => {
    if (!open) viewFormula(f.id)
    setOpen((o) => !o)
  }
  const startQuiz = () => {
    setQuiz(formulaQuiz(f.id))
    setSel(null)
  }
  const answer = (i: number) => {
    if (!quiz || sel !== null) return
    setSel(i)
    recordAnswer(quiz.chapter, i === quiz.correct)
  }

  return (
    <div className="card !p-0 overflow-hidden transition" id={f.id}>
      <div className="flex items-start gap-2 p-4">
        <button type="button" onClick={toggle} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-expanded={open}>
          <ChevronDown size={18} className={`mt-1 shrink-0 text-primary transition-transform dark:text-secondary ${open ? 'rotate-180' : ''}`} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="font-semibold leading-snug">{f.nama}</span>
              {showChapter && <Tag>Bab {f.ch + 1} · {CHAPTERS[f.ch].short}</Tag>}
            </div>
            <MathBlock className="!px-3 !py-2 !text-sm sm:!text-base">{f.pretty}</MathBlock>
          </div>
        </button>
        <div className="flex shrink-0 flex-col items-center gap-1">
          <button type="button" onClick={() => toggleFavorite(f.id)} className="rounded-lg p-2 transition hover:bg-accent/30" aria-label={fav ? 'Hapus dari favorit' : 'Simpan sebagai favorit'} aria-pressed={fav}>
            <Star size={18} className={fav ? 'fill-accent text-accent' : 'text-ink/40 dark:text-white/40'} />
          </button>
          {onToggleCompare && (
            <label className="flex cursor-pointer items-center gap-1 text-[10px] font-semibold text-primary dark:text-secondary" title="Pilih untuk dibandingkan">
              <input type="checkbox" checked={!!compareChecked} onChange={() => onToggleCompare(f.id)} className="accent-primary" />
              Banding
            </label>
          )}
        </div>
      </div>

      {open && (
        <div className="animate-fadeUp space-y-4 border-t border-primary/10 p-4 pt-4 dark:border-white/5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="label">Kapan dipakai</div>
              <p className="text-sm leading-relaxed">{f.when}</p>
              <p className="muted mt-2 text-xs">
                Notasi asli di sumber: <code className="rounded bg-primary/10 px-1.5 py-0.5">{f.raw}</code>
              </p>
            </div>
            <div>
              <div className="label">Definisi simbol</div>
              <dl className="space-y-1.5 text-sm">
                {f.syms.map((s) => (
                  <div key={s.sym + s.desc} className="flex gap-2">
                    <dt className="math w-16 shrink-0 font-bold text-primary dark:text-secondary">{s.sym}</dt>
                    <dd className="min-w-0">{s.desc}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={startQuiz}>
              <Brain size={16} /> Test My Understanding
            </button>
            {onShowSimilar && f.similar.length > 0 && (
              <button type="button" className="btn-soft" onClick={() => onShowSimilar(f)}>
                <GitCompareArrows size={16} /> Bandingkan dengan yang mirip
              </button>
            )}
          </div>

          {quiz && (
            <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 dark:border-white/10 dark:bg-white/5">
              <QuestionCard q={quiz} selected={sel} onSelect={answer} revealed={sel !== null} />
              {sel !== null && (
                <button type="button" className="btn-soft mt-3" onClick={startQuiz}>
                  Pertanyaan lain
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
