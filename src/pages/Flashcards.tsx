import { useEffect, useMemo, useState } from 'react'
import { FormulaMath } from '../components/Tex'
import { Check, Layers, RotateCcw, Shuffle, X } from 'lucide-react'
import type { Go } from '../App'
import { EmptyState, PageHeader, ProgressBar, Tag } from '../components/ui'
import { CHAPTERS, chapterNo, chapterOf } from '../data/materials'
import { FLASHCARDS, type Flashcard } from '../data/flashcards'
import { shuffle } from '../lib/quiz'
import { useProgress } from '../store/progress'

export default function Flashcards({ go }: { go: Go }) {
  const { s, markFlash, resetFlash } = useProgress()
  const [chapter, setChapter] = useState<number | 'all'>('all')
  const [onlyNeed, setOnlyNeed] = useState(false)
  const [order, setOrder] = useState<string[]>(() => FLASHCARDS.map((c) => c.id))
  const [pos, setPos] = useState(0)
  const [flipped, setFlipped] = useState(false)

  const byId = useMemo(() => new Map(FLASHCARDS.map((c) => [c.id, c])), [])
  const deck: Flashcard[] = useMemo(
    () =>
      order
        .map((id) => byId.get(id)!)
        .filter((c) => (chapter === 'all' || c.chapter === chapter) && (!onlyNeed || !s.flashKnown.includes(c.id))),
    [order, byId, chapter, onlyNeed, s.flashKnown],
  )

  const card = deck.length ? deck[Math.min(pos, deck.length - 1)] : null

  useEffect(() => {
    if (pos >= deck.length && deck.length > 0) setPos(0)
  }, [deck.length, pos])

  const next = () => {
    setFlipped(false)
    setPos((p) => (deck.length ? (p + 1) % deck.length : 0))
  }
  const answer = (known: boolean) => {
    if (!card) return
    markFlash(card.id, known)
    // jika filter "belum dikuasai" aktif dan kartu dikuasai, kartu hilang → indeks tetap menunjuk kartu berikutnya
    if (onlyNeed && known) setFlipped(false)
    else next()
  }
  const randomize = () => {
    setOrder(shuffle(FLASHCARDS.map((c) => c.id)))
    setPos(0)
    setFlipped(false)
  }

  // keyboard: spasi = balik, ← → = navigasi
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.code === 'Space') { e.preventDefault(); setFlipped((f) => !f) }
      if (e.code === 'ArrowRight') next()
      if (e.code === 'ArrowLeft') { setFlipped(false); setPos((p) => (deck.length ? (p - 1 + deck.length) % deck.length : 0)) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  const known = FLASHCARDS.filter((c) => s.flashKnown.includes(c.id)).length
  const mastery = (known / FLASHCARDS.length) * 100

  return (
    <div>
      <PageHeader icon={<Layers size={22} />} title="Flashcards" subtitle="Balik kartu, nilai dirimu jujur, ulangi yang masih lemah." right={<Tag tone="success">{known}/{FLASHCARDS.length} dikuasai</Tag>} />

      <div className="card mb-5">
        <div className="mb-1 flex items-center justify-between text-sm font-semibold"><span>Penguasaan keseluruhan</span><span>{Math.round(mastery)}%</span></div>
        <ProgressBar value={mastery} color="from-success to-[#5fb585]" label="Penguasaan flashcard" />
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CHAPTERS.map((c) => {
            const all = FLASHCARDS.filter((f) => f.chapter === c.id)
            const k = all.filter((f) => s.flashKnown.includes(f.id)).length
            return (
              <div key={c.id} className="rounded-xl bg-primary/5 p-2 text-xs dark:bg-white/5">
                <div className="font-semibold">Bab {c.no} · {c.short}</div>
                <div className="muted">{k}/{all.length}</div>
                <div className="mt-1"><ProgressBar value={(k / all.length) * 100} height="h-1.5" color="from-success to-[#5fb585]" label={c.title} /></div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" className={`chip ${chapter === 'all' ? 'chip-active' : ''}`} onClick={() => { setChapter('all'); setPos(0); setFlipped(false) }}>Semua bab</button>
        {CHAPTERS.map((c) => <button key={c.id} type="button" className={`chip ${chapter === c.id ? 'chip-active' : ''}`} onClick={() => { setChapter(c.id); setPos(0); setFlipped(false) }}>Bab {c.no}</button>)}
        <button type="button" className={`chip ${onlyNeed ? 'chip-active' : ''}`} onClick={() => { setOnlyNeed((v) => !v); setPos(0); setFlipped(false) }}>Belum dikuasai saja</button>
        <button type="button" className="btn-soft !py-1.5 !text-xs" onClick={randomize}><Shuffle size={14} /> Acak</button>
      </div>

      {!card ? (
        <EmptyState
          title={onlyNeed ? 'Semua kartu di filter ini sudah kamu kuasai 🎉' : 'Tidak ada kartu'}
          text={onlyNeed ? 'Hebat! Matikan filter “Belum dikuasai saja” atau reset progres kartu untuk mengulang.' : 'Pilih bab lain untuk mulai.'}
          action={<button type="button" className="btn-soft" onClick={() => setOnlyNeed(false)}>Tampilkan semua kartu</button>}
        />
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="muted mb-2 flex items-center justify-between text-xs">
            <span>Kartu {Math.min(pos, deck.length - 1) + 1} dari {deck.length}</span>
            <span>Spasi = balik · ← → = pindah</span>
          </div>
          <div className="flip-scene">
            <div
              className={`flip-card relative h-[22rem] w-full cursor-pointer sm:h-[24rem] ${flipped ? 'flipped' : ''}`}
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              aria-label="Balik kartu"
              onKeyDown={(e) => { if (e.key === 'Enter') setFlipped((f) => !f) }}
            >
              {/* Depan */}
              <div className="flip-face absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-gradient-to-br from-primary to-secondary p-6 text-center text-white shadow-soft">
                <Tag tone="accent">Bab {chapterNo(card.chapter)} · {chapterOf(card.chapter).short}</Tag>
                <p className="font-display text-xl font-bold leading-snug sm:text-2xl">{card.front}</p>
                <span className="text-xs text-white/70">Ketuk untuk melihat jawaban</span>
              </div>
              {/* Belakang */}
              <div className="flip-face flip-back absolute inset-0 flex flex-col gap-3 overflow-y-auto rounded-3xl border-2 border-primary/30 bg-white p-5 shadow-soft dark:bg-[#211e33]">
                {card.formula && (
                  <div>
                    <div className="label">Rumus</div>
                    <FormulaMath tex={card.tex ?? null} fallback={card.formula} size="md" />
                  </div>
                )}
                <div>
                  <div className="label">Definisi</div>
                  <p className="text-sm leading-relaxed">{card.definition}</p>
                </div>
                <div>
                  <div className="label">Penjelasan singkat</div>
                  <p className="text-sm leading-relaxed">{card.note}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" className="btn bg-accent/50 text-ink hover:bg-accent" onClick={() => answer(false)}><X size={16} /> Need More Practice</button>
            <button type="button" className="btn-success" onClick={() => answer(true)}><Check size={16} /> I Know This</button>
          </div>
          <div className="mt-2 flex justify-center gap-2">
            <button type="button" className="btn-ghost !text-xs" onClick={() => { setFlipped(false); setPos((p) => (p - 1 + deck.length) % deck.length) }}>Sebelumnya</button>
            <button type="button" className="btn-ghost !text-xs" onClick={next}>Lewati</button>
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <button type="button" className="btn-ghost !text-xs" onClick={() => { if (window.confirm('Reset semua penilaian flashcard?')) resetFlash() }}><RotateCcw size={14} /> Reset progres kartu</button>
        <button type="button" className="btn-ghost !text-xs" onClick={() => go('formula')}>Buka Formula Explorer</button>
      </div>
    </div>
  )
}
