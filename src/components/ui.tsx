import { useState, type ReactNode } from 'react'
import { Check, CircleX, Inbox, Lightbulb } from 'lucide-react'
import type { Question } from '../lib/quiz'
import { Tex } from './Tex'

export function ProgressBar({ value, color = 'from-primary to-secondary', height = 'h-2.5', label }: { value: number; color?: string; height?: string; label?: string }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div className={`w-full ${height} overflow-hidden rounded-full bg-primary/10 dark:bg-white/10`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`${height} rounded-full bg-gradient-to-r ${color} transition-all duration-700 ease-out`} style={{ width: `${v}%` }} />
    </div>
  )
}

export function PageHeader({ icon, title, subtitle, right }: { icon: ReactNode; title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-soft">{icon}</div>
        <div>
          <h1 className="font-display text-2xl font-bold leading-tight">{title}</h1>
          {subtitle && <p className="muted text-sm">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  )
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-primary/20 px-6 py-10 text-center dark:border-white/10">
      <div className="bounce-soft grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary">
        <Inbox size={26} />
      </div>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p className="muted max-w-sm text-sm">{text}</p>
      {action}
    </div>
  )
}

export function Tag({ children, tone = 'primary' }: { children: ReactNode; tone?: 'primary' | 'accent' | 'success' | 'muted' }) {
  const cls = {
    primary: 'bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary',
    accent: 'bg-accent/40 text-[#7a5a14] dark:bg-accent/20 dark:text-accent',
    success: 'bg-success/30 text-[#2f6b47] dark:bg-success/20 dark:text-success',
    muted: 'bg-ink/5 text-ink/60 dark:bg-white/10 dark:text-white/60',
  }[tone]
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>{children}</span>
}

/** Label wajib untuk konten yang tidak berasal dari JSON sumber. */
export function ExtraBadge() {
  return <Tag tone="accent">Tambahan · di luar rangkuman</Tag>
}

export function MathBlock({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`math overflow-x-auto rounded-xl bg-primary/5 px-4 py-3 text-base font-semibold tracking-wide text-primary dark:bg-secondary/10 dark:text-secondary sm:text-lg ${className}`}>{children}</div>
}

export function Stat({ icon, label, value, sub, tone = 'primary' }: { icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode; tone?: 'primary' | 'accent' | 'success' }) {
  const bg = { primary: 'bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary', accent: 'bg-accent/40 text-[#7a5a14] dark:bg-accent/20 dark:text-accent', success: 'bg-success/30 text-[#2f6b47] dark:bg-success/20 dark:text-success' }[tone]
  return (
    <div className="card card-hover flex items-center gap-3">
      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${bg}`}>{icon}</div>
      <div className="min-w-0">
        <div className="muted text-xs font-semibold uppercase tracking-wide">{label}</div>
        <div className="font-display text-xl font-bold leading-tight">{value}</div>
        {sub && <div className="muted truncate text-xs">{sub}</div>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Kartu soal pilihan ganda                                            */
/* ------------------------------------------------------------------ */
export function QuestionCard({
  q,
  selected,
  onSelect,
  revealed,
  index,
  total,
}: {
  q: Question
  selected: number | null
  onSelect: (i: number) => void
  revealed: boolean
  index?: number
  total?: number
}) {
  const [showSteps, setShowSteps] = useState(true)
  return (
    <div className="animate-fadeUp">
      <div className="mb-3 flex items-center gap-2">
        {index !== undefined && total !== undefined && <Tag>Soal {index + 1}/{total}</Tag>}
        <Tag tone={q.difficulty === 'easy' ? 'success' : q.difficulty === 'medium' ? 'accent' : 'muted'}>{q.difficulty.toUpperCase()}</Tag>
      </div>
      <p className="mb-4 text-base font-semibold leading-relaxed sm:text-lg">{q.question}</p>
      <div className="grid gap-2.5">
        {q.options.map((o, i) => {
          const isSel = selected === i
          const isCorrect = revealed && i === q.correct
          const isWrong = revealed && isSel && i !== q.correct
          return (
            <button
              key={i}
              type="button"
              disabled={revealed}
              onClick={() => onSelect(i)}
              className={`math flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm transition sm:text-base ${
                isCorrect
                  ? 'border-success bg-success/20'
                  : isWrong
                    ? 'border-red-300 bg-red-100/70 dark:bg-red-500/10'
                    : isSel
                      ? 'border-primary bg-primary/10'
                      : 'border-primary/15 hover:border-secondary hover:bg-primary/5 dark:border-white/10'
              }`}
            >
              <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${isCorrect ? 'bg-success text-ink' : isWrong ? 'bg-red-400 text-white' : 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}>
                {isCorrect ? <Check size={14} /> : isWrong ? <CircleX size={14} /> : String.fromCharCode(65 + i)}
              </span>
              {q.optionTex?.[i] ? (
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-sans text-sm font-semibold">{o.slice(0, o.indexOf(': '))}</span>
                  <span className="block overflow-x-auto py-1"><Tex tex={q.optionTex[i]!} /></span>
                </span>
              ) : (
                <span className="min-w-0 break-words">{o}</span>
              )}
            </button>
          )
        })}
      </div>
      {revealed && (
        <div className="mt-4 animate-pop rounded-xl border border-accent/60 bg-accent/15 p-4 text-sm">
          <div className="mb-1 flex items-center gap-2 font-bold">
            <Lightbulb size={16} className="text-[#b9801a]" /> Pembahasan
          </div>
          <p className="mb-2 leading-relaxed">{q.explanation}</p>
          {q.steps.length > 0 && (
            <>
              <button type="button" className="mb-1 text-xs font-semibold text-primary underline dark:text-secondary" onClick={() => setShowSteps((v) => !v)}>
                {showSteps ? 'Sembunyikan' : 'Tampilkan'} langkah perhitungan
              </button>
              {showSteps && (
                <ol className="math list-decimal space-y-1 pl-5">
                  {q.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
