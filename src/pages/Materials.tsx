import { useEffect, useState } from 'react'
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Circle, Eye, EyeOff, Lightbulb } from 'lucide-react'
import type { Go, Nav } from '../App'
import { FormulaCard } from '../components/FormulaCard'
import { ExtraBadge, PageHeader, ProgressBar, Tag } from '../components/ui'
import { CHAPTERS, FORMULA_BY_ID, STRATEGI, chapterOf, type Example } from '../data/materials'
import { SourceBox } from '../components/SourceBox'
import { useProgress } from '../store/progress'

function ExampleBlock({ ex, n }: { ex: Example; n: number }) {
  const [show, setShow] = useState(false)
  return (
    <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="mb-1 flex items-center gap-2">
        <Tag>Contoh soal {n}</Tag>
      </div>
      <p className="mb-3 text-sm leading-relaxed sm:text-base">{ex.soal}</p>
      <button type="button" className="btn-soft !py-1.5 !text-xs" onClick={() => setShow((v) => !v)}>
        {show ? <EyeOff size={14} /> : <Eye size={14} />} {show ? 'Sembunyikan' : 'Lihat'} langkah penyelesaian
      </button>
      {show && (
        <div className="mt-3 animate-fadeUp">
          <ol className="math list-decimal space-y-1.5 pl-5 text-sm sm:text-base">
            {ex.penyelesaian.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
          <div className="mt-3 rounded-xl bg-success/25 px-3 py-2 text-sm font-semibold">Jawaban: <span className="math">{ex.jawaban}</span></div>
        </div>
      )}
    </div>
  )
}

export default function Materials({ go, initial }: { go: Go; initial?: Nav['params'] }) {
  const { s, completeSub } = useProgress()
  const [ch, setCh] = useState(initial?.chapter ?? CHAPTERS[0].id)
  const [subId, setSubId] = useState<string | null>(initial?.sub ?? null)

  useEffect(() => {
    if (initial?.chapter !== undefined) setCh(initial.chapter)
    if (initial?.sub !== undefined) setSubId(initial.sub)
  }, [initial?.chapter, initial?.sub])

  const chapter = chapterOf(ch)
  const sub = chapter.subs.find((x) => x.id === subId) ?? null
  const subIdx = sub ? chapter.subs.indexOf(sub) : -1
  const done = chapter.subs.filter((x) => s.completedSubs.includes(x.id)).length

  const selectChapter = (i: number) => {
    setCh(i)
    setSubId(null)
    go('materi', { chapter: i })
  }
  const selectSub = (id: string | null) => {
    setSubId(id)
    go('materi', { chapter: ch, sub: id ?? undefined })
  }

  return (
    <div>
      <PageHeader icon={<BookOpen size={22} />} title="Learning Materials" subtitle="Ringkasan, rumus, dan contoh langkah demi langkah per bab" />

      {/* Tab bab */}
      <div className="mb-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {CHAPTERS.map((c) => {
          const d = c.subs.filter((x) => s.completedSubs.includes(x.id)).length
          const active = c.id === ch
          return (
            <button key={c.id} type="button" onClick={() => selectChapter(c.id)} className={`rounded-2xl border-2 p-3 text-left transition ${active ? 'border-primary bg-primary/10 shadow-soft' : 'border-primary/10 bg-white hover:border-secondary dark:bg-[#211e33] dark:border-white/10'}`}>
              <div className="flex items-center gap-2">
                <span className="text-xl">{c.emoji}</span>
                <span className="text-[11px] font-bold uppercase tracking-wide text-primary dark:text-secondary">Bab {c.no}</span>
              </div>
              <div className="mt-1 text-sm font-semibold leading-snug">{c.title}</div>
              <div className="mt-2"><ProgressBar value={(d / c.subs.length) * 100} height="h-1.5" label={`Bab ${c.no}`} /></div>
            </button>
          )
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        {/* Daftar submateri */}
        <aside className="card h-fit lg:sticky lg:top-20">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-base font-bold">Chapter {chapter.no}</h2>
            <span className="muted text-xs">{done}/{chapter.subs.length} selesai</span>
          </div>
          <button type="button" onClick={() => selectSub(null)} className={`mb-1 w-full rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${!sub ? 'bg-primary/10 text-primary dark:text-secondary' : 'hover:bg-primary/5'}`}>
            Ringkasan bab & tips ujian
          </button>
          <ul className="space-y-1">
            {chapter.subs.map((x, k) => {
              const ok = s.completedSubs.includes(x.id)
              return (
                <li key={x.id}>
                  <button type="button" onClick={() => selectSub(x.id)} className={`flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${sub?.id === x.id ? 'bg-primary/10 font-semibold text-primary dark:text-secondary' : 'hover:bg-primary/5'}`}>
                    {ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#4e9b6f]" /> : <Circle size={16} className="mt-0.5 shrink-0 opacity-40" />}
                    <span>{k + 1}. {x.title}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>

        {/* Konten */}
        <section className="min-w-0 space-y-5">
          {!sub ? (
            <>
              <div className="card">
                <h2 className="mb-1 font-display text-xl font-bold">{chapter.emoji} {chapter.title}</h2>
                <p className="muted mb-4 text-sm">{chapter.subs.length} submateri · {chapter.formulas.length} rumus</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {chapter.subs.map((x, k) => (
                    <button key={x.id} type="button" onClick={() => selectSub(x.id)} className="card-hover flex items-center justify-between rounded-xl border border-primary/15 px-4 py-3 text-left text-sm font-semibold dark:border-white/10">
                      <span>{k + 1}. {x.title}</span>
                      <ChevronRight size={16} className="text-primary" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="card">
                <h3 className="mb-2 flex items-center gap-2 font-display text-lg font-bold"><Lightbulb size={18} className="text-[#b9801a]" /> Tips ujian Bab {chapter.no}</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
                  {chapter.tips.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
              <div className="card">
                <h3 className="mb-2 font-display text-lg font-bold">Strategi umum mengerjakan soal</h3>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
                  {STRATEGI.map((t, i) => <li key={i}>{t}</li>)}
                </ol>
              </div>
              <SourceBox chapter={chapter} />
            </>
          ) : (
            <>
              <div className="card">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Tag>Bab {chapter.no} · {chapter.title}</Tag>
                  {s.completedSubs.includes(sub.id) && <Tag tone="success">Selesai</Tag>}
                </div>
                <h2 className="mb-2 font-display text-2xl font-bold">{sub.title}</h2>
                <div className="mb-3"><SourceBox chapter={chapter} compact /></div>
                {sub.concepts.length > 0 && (
                  <>
                    <div className="label">Konsep inti</div>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed sm:text-base">
                      {sub.concepts.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </>
                )}
              </div>

              {chapter.timelineSubs.includes(sub.id) && (
                <div className="card flex flex-wrap items-center justify-between gap-3 !bg-primary/5">
                  <div className="text-sm"><b>Timeline arus kas interaktif.</b> <span className="muted">Lihat kapan tiap pembayaran terjadi dan nilainya di titik waktu mana pun.</span></div>
                  <button type="button" className="btn-primary" onClick={() => go('calc', { tab: 'timeline' })}>Buka timeline</button>
                </div>
              )}

              {sub.formulaIds.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display text-lg font-bold">Rumus</h3>
                  {sub.formulaIds.map((fid) => (
                    <FormulaCard key={fid} f={FORMULA_BY_ID.get(fid)!} defaultOpen />
                  ))}
                </div>
              )}

              {sub.examples.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display text-lg font-bold">Contoh soal</h3>
                  {sub.examples.map((ex, i) => <ExampleBlock key={i} ex={ex} n={i + 1} />)}
                </div>
              )}

              {sub.extra && (
                <div className="card border-accent/70 !bg-accent/10">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold">{sub.extra.title}</h3>
                    <ExtraBadge />
                  </div>
                  <ul className="space-y-1.5 text-sm leading-relaxed">
                    {sub.extra.lines.map((l, i) => <li key={i} className="math">{l}</li>)}
                  </ul>
                </div>
              )}

              {sub.examples.length === 0 && sub.formulaIds.length === 0 && !sub.extra && <div className="muted text-sm">Submateri ini hanya berisi konsep.</div>}

              <div className="card flex flex-wrap items-center justify-between gap-3">
                <button type="button" className="btn-ghost" disabled={subIdx <= 0} onClick={() => selectSub(chapter.subs[subIdx - 1].id)}>
                  <ChevronLeft size={16} /> Sebelumnya
                </button>
                <button type="button" className={s.completedSubs.includes(sub.id) ? 'btn-soft' : 'btn-success'} onClick={() => completeSub(sub.id, chapter.id)} disabled={s.completedSubs.includes(sub.id)}>
                  <CheckCircle2 size={16} /> {s.completedSubs.includes(sub.id) ? 'Sudah selesai' : 'Tandai selesai (+20 XP)'}
                </button>
                <button type="button" className="btn-primary" disabled={subIdx >= chapter.subs.length - 1} onClick={() => selectSub(chapter.subs[subIdx + 1].id)}>
                  Berikutnya <ChevronRight size={16} />
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
