import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { symTex } from '../lib/tex'
import type { Sym } from '../data/materials'

function render(tex: string, display: boolean): string {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' })
  } catch {
    return tex.replace(/[<>&]/g, '')
  }
}

export function Tex({ tex, display = false, className = '' }: { tex: string; display?: boolean; className?: string }) {
  const html = useMemo(() => render(tex, display), [tex, display])
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Teks dengan potongan matematika di antara $...$ . */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const parts = text.split('$')
  return (
    <span className={className}>
      {parts.map((p, i) => (i % 2 === 1 ? <Tex key={i} tex={p} /> : <span key={i}>{p}</span>))}
    </span>
  )
}

/** Rumus tampil besar; bila belum punya LaTeX, tampil sebagai teks. */
export function FormulaMath({ tex, fallback, size = 'lg' }: { tex: string | null; fallback: string; size?: 'md' | 'lg' }) {
  return (
    <div className={`overflow-x-auto rounded-xl bg-primary/5 px-4 py-3 text-primary dark:bg-secondary/10 dark:text-secondary ${size === 'lg' ? 'text-[1.15rem] sm:text-[1.3rem]' : 'text-base'}`}>
      {tex ? <Tex tex={tex} display className="[&_.katex-display]:!m-0" /> : <span className="math font-semibold">{fallback}</span>}
    </div>
  )
}

/** Daftar simbol: kolom kiri simbol (matematika), kolom kanan penjelasan. */
export function SymbolList({ syms }: { syms: Sym[] }) {
  if (!syms.length) return <p className="muted text-sm">Belum ada definisi simbol.</p>
  return (
    <dl className="grid grid-cols-[minmax(3.75rem,auto)_1fr] items-center gap-x-3 gap-y-2">
      {syms.map((s) => (
        <div key={s.sym + s.desc} className="contents">
          <dt className="rounded-lg bg-primary/10 px-2.5 py-1.5 text-center text-primary dark:bg-secondary/15 dark:text-secondary">
            <Tex tex={s.tex ?? symTex(s.sym)} />
          </dt>
          <dd className="min-w-0 text-sm leading-relaxed">
            <RichText text={s.desc} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
