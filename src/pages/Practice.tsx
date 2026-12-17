import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Flag, RotateCcw, Swords, Target, Timer, Trophy, XCircle, Zap } from 'lucide-react'
import type { Go, Nav } from '../App'
import { ProgressBar, PageHeader, QuestionCard, Tag } from '../components/ui'
import { CHAPTERS, CHAPTER_IDS, chapterNo } from '../data/materials'
import { buildExam, buildSet, type Difficulty, type Question } from '../lib/quiz'
import { useProgress, type QuizRecord } from '../store/progress'

type Mode = 'quick' | 'topic' | 'exam'

interface RunConfig {
  mode: Mode
  questions: Question[]
  /** feedback langsung per soal */
  immediate: boolean
  /** detik; undefined = tanpa timer */
  seconds?: number
  title: string
}

const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/* ------------------------------------------------------------------ */
/* Hasil                                                               */
/* ------------------------------------------------------------------ */
function Results({ cfg, answers, onRetry, onExit, go }: { cfg: RunConfig; answers: (number | null)[]; onRetry: () => void; onExit: () => void; go: Go }) {
  const total = cfg.questions.length
  const correct = cfg.questions.filter((q, i) => answers[i] === q.correct).length
  const blank = answers.filter((a) => a === null).length
  const wrong = total - correct - blank
  const score = Math.round((correct / total) * 100)
  const points = cfg.questions.reduce((a, q, i) => a + (answers[i] === q.correct ? (q.difficulty === 'easy' ? 10 : q.difficulty === 'medium' ? 20 : 30) : 0), 0)

  const per = CHAPTERS.map((c) => {
    const qs = cfg.questions.map((q, i) => ({ q, i })).filter(({ q }) => q.chapter === c.id)
    const ok = qs.filter(({ q, i }) => answers[i] === q.correct).length
    return { c, n: qs.length, ok, pct: qs.length ? ok / qs.length : null }
  }).filter((x) => x.n > 0)
  const weak = per.filter((x) => x.pct !== null && x.pct < 0.7).sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0))

  const [showAll, setShowAll] = useState(false)
  const review = cfg.questions.map((q, i) => ({ q, i, ok: answers[i] === q.correct })).filter((r) => showAll || !r.ok)

  return (
    <div className="space-y-5 animate-fadeUp">
      <div className="card overflow-hidden !p-0">
        <div className="bg-gradient-to-br from-primary to-secondary p-6 text-center text-white">
          <Trophy className="mx-auto mb-2" size={30} />
          <div className="text-sm font-semibold text-white/80">{cfg.title} selesai</div>
          <div className="font-display text-5xl font-bold">{score}%</div>
          <div className="mt-1 text-sm text-white/90">{score >= 80 ? 'Luar biasa! Kamu siap tempur 🎉' : score >= 60 ? 'Bagus, tinggal sedikit lagi.' : 'Tidak apa-apa, pembahasan di bawah akan membantumu.'}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
          <div className="rounded-xl bg-success/25 p-3 text-center"><div className="font-display text-2xl font-bold">{correct}</div><div className="muted text-xs">Benar</div></div>
          <div className="rounded-xl bg-red-100 p-3 text-center dark:bg-red-500/15"><div className="font-display text-2xl font-bold">{wrong}</div><div className="muted text-xs">Salah</div></div>
          <div className="rounded-xl bg-primary/10 p-3 text-center"><div className="font-display text-2xl font-bold">{blank}</div><div className="muted text-xs">Tidak dijawab</div></div>
          <div className="rounded-xl bg-accent/30 p-3 text-center"><div className="font-display text-2xl font-bold">{points}</div><div className="muted text-xs">Poin (10/20/30)</div></div>
        </div>
      </div>

      {per.length > 0 && (
        <div className="card">
          <h3 className="mb-3 font-display text-lg font-bold">Hasil per bab</h3>
          <div className="space-y-3">
            {per.map(({ c, n, ok, pct }) => (
              <div key={c.id}>
                <div className="mb-1 flex justify-between text-sm"><span>{c.emoji} Bab {c.no} · {c.short}</span><span className="font-semibold">{ok}/{n}</span></div>
                <ProgressBar value={(pct ?? 0) * 100} color={(pct ?? 0) >= 0.7 ? 'from-success to-[#5fb585]' : 'from-accent to-[#ffb255]'} label={c.title} />
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-accent/20 p-4 text-sm">
            <div className="mb-1 flex items-center gap-2 font-bold"><AlertTriangle size={16} /> Rekomendasi belajar</div>
            {weak.length === 0 ? (
              <p>Semua bab di atas 70%. Pertahankan dengan latihan berkala dan flashcard.</p>
            ) : (
              <ul className="space-y-2">
                {weak.map(({ c, ok, n }) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>Pelajari kembali <b>Bab {c.no} — {c.title}</b> ({ok}/{n} benar)</span>
                    <button type="button" className="btn-soft !py-1 !text-xs" onClick={() => go('materi', { chapter: c.id })}>Buka materi <ArrowRight size={12} /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={onRetry}><RotateCcw size={16} /> Ulangi dengan soal baru</button>
        <button type="button" className="btn-soft" onClick={onExit}>Kembali ke menu</button>
      </div>

      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold">Pembahasan {showAll ? '(semua soal)' : '(soal yang salah / kosong)'}</h3>
          <button type="button" className="btn-soft !py-1.5 !text-xs" onClick={() => setShowAll((v) => !v)}>{showAll ? 'Hanya yang salah' : 'Tampilkan semua'}</button>
        </div>
        {review.length === 0 ? (
          <div className="rounded-xl bg-success/20 p-4 text-center text-sm font-semibold">Semua jawaban benar! 🎯</div>
        ) : (
          <div className="space-y-6">
            {review.map(({ q, i, ok }) => (
              <div key={q.id} className="rounded-2xl border border-primary/10 p-4 dark:border-white/10">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  {ok ? <CheckCircle2 size={16} className="text-[#4e9b6f]" /> : <XCircle size={16} className="text-red-400" />}
                  Soal {i + 1} · Bab {chapterNo(q.chapter)}
                  {answers[i] === null && <Tag tone="muted">Tidak dijawab</Tag>}
                </div>
                <QuestionCard q={q} selected={answers[i]} onSelect={() => undefined} revealed />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Runner                                                              */
/* ------------------------------------------------------------------ */
function Runner({ cfg, onFinished, onAbort, go }: { cfg: RunConfig; onFinished: () => void; onAbort: () => void; go: Go }) {
  const { recordAnswer, recordBatch, recordQuiz } = useProgress()
  const n = cfg.questions.length
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>(() => Array(n).fill(null))
  const [done, setDone] = useState(false)
  const [left, setLeft] = useState(cfg.seconds ?? 0)
  const finishedRef = useRef(false)

  const finish = (final: (number | null)[]) => {
    if (finishedRef.current) return
    finishedRef.current = true
    const correct = cfg.questions.filter((q, i) => final[i] === q.correct).length
    if (!cfg.immediate) recordBatch(cfg.questions.map((q, i) => ({ chapter: q.chapter, correct: final[i] === q.correct })))
    const rec: Omit<QuizRecord, 'ts'> = { mode: cfg.mode, chapters: Array.from(new Set(cfg.questions.map((q) => q.chapter))), total: n, correct, score: Math.round((correct / n) * 100) }
    recordQuiz(rec)
    setAnswers(final)
    setDone(true)
  }

  // timer
  useEffect(() => {
    if (!cfg.seconds || done) return
    const id = setInterval(() => setLeft((l) => l - 1), 1000)
    return () => clearInterval(id)
  }, [cfg.seconds, done])
  useEffect(() => {
    if (cfg.seconds && left <= 0 && !done) finish(answers)
  }, [left]) // eslint-disable-line react-hooks/exhaustive-deps

  const q = cfg.questions[idx]
  const sel = answers[idx]
  const revealed = cfg.immediate && sel !== null

  const choose = (i: number) => {
    if (revealed) return
    const next = [...answers]
    next[idx] = i
    setAnswers(next)
    if (cfg.immediate) recordAnswer(q.chapter, i === q.correct)
  }

  if (done) return <Results cfg={cfg} answers={answers} go={go} onRetry={onAbort} onExit={onAbort} />

  const answered = answers.filter((a) => a !== null).length
  const lowTime = cfg.seconds ? left <= 60 : false

  return (
    <div className="space-y-4 animate-fadeUp">
      <div className="card flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between text-xs font-semibold"><span>{cfg.title}</span><span>{answered}/{n} dijawab</span></div>
          <ProgressBar value={(answered / n) * 100} label="Progres sesi" />
        </div>
        {cfg.seconds !== undefined && (
          <div className={`flex items-center gap-2 rounded-xl px-3 py-2 font-display text-lg font-bold ${lowTime ? 'bg-red-100 text-red-600 dark:bg-red-500/20' : 'bg-primary/10 text-primary dark:text-secondary'}`}>
            <Clock size={18} /> {fmtTime(Math.max(0, left))}
          </div>
        )}
        <button type="button" className="btn-ghost !text-xs" onClick={() => { if (window.confirm('Keluar dari sesi? Progres sesi ini tidak disimpan.')) onAbort() }}>Keluar</button>
      </div>

      {cfg.mode === 'exam' && (
        <div className="card flex flex-wrap gap-1.5">
          {cfg.questions.map((_, i) => (
            <button key={i} type="button" onClick={() => setIdx(i)} className={`h-9 w-9 rounded-lg text-sm font-semibold transition ${i === idx ? 'bg-primary text-white' : answers[i] !== null ? 'bg-success/40' : 'bg-primary/10'}`} aria-label={`Soal ${i + 1}`}>{i + 1}</button>
          ))}
        </div>
      )}

      <div className="card">
        <QuestionCard key={q.id} q={q} selected={sel} onSelect={choose} revealed={revealed} index={idx} total={n} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="btn-ghost" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>Sebelumnya</button>
        {idx < n - 1 ? (
          <button type="button" className="btn-primary" disabled={cfg.immediate && sel === null} onClick={() => setIdx((i) => i + 1)}>Berikutnya <ArrowRight size={16} /></button>
        ) : (
          <button
            type="button"
            className="btn-success"
            disabled={cfg.immediate && sel === null}
            onClick={() => {
              if (cfg.mode === 'exam' && answered < n && !window.confirm(`${n - answered} soal belum dijawab. Akhiri ujian sekarang?`)) return
              finish(answers)
            }}
          >
            <Flag size={16} /> {cfg.mode === 'exam' ? 'Akhiri ujian' : 'Lihat hasil'}
          </button>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Halaman                                                             */
/* ------------------------------------------------------------------ */
export default function Practice({ go, initial }: { go: Go; initial?: Nav['params'] }) {
  const [mode, setMode] = useState<Mode>((initial?.mode as Mode) ?? 'quick')
  const [run, setRun] = useState<{ cfg: RunConfig; key: number } | null>(null)

  const [qCount, setQCount] = useState(5)
  const [tChapter, setTChapter] = useState(CHAPTERS[0].id)
  const [tDiff, setTDiff] = useState<Difficulty>('easy')
  const [tCount, setTCount] = useState(8)
  const [eCount, setECount] = useState(20)

  const start = (cfg: RunConfig) => setRun({ cfg, key: Date.now() })

  const startQuick = () => start({ mode: 'quick', immediate: true, title: 'Quick Practice', questions: buildSet({ chapters: CHAPTER_IDS, count: qCount }) })
  const startTopic = () => start({ mode: 'topic', immediate: true, title: `Topic Challenge · Bab ${tChapter + 1} · ${tDiff.toUpperCase()}`, questions: buildSet({ chapters: [tChapter], difficulty: tDiff, count: tCount }) })
  const startExam = () => start({ mode: 'exam', immediate: false, seconds: eCount * 120, title: 'Exam Simulation', questions: buildExam(eCount) })

  const last = useMemo(() => run, [run])

  const retry = () => {
    if (!last) return
    const m = last.cfg.mode
    if (m === 'quick') startQuick()
    else if (m === 'topic') startTopic()
    else startExam()
  }
  void retry

  if (run) {
    return (
      <div>
        <PageHeader icon={<Swords size={22} />} title="Practice Arena" subtitle={run.cfg.title} />
        <Runner key={run.key} cfg={run.cfg} go={go} onFinished={() => undefined} onAbort={() => setRun(null)} />
      </div>
    )
  }

  const modes: Array<{ id: Mode; label: string; icon: typeof Zap; desc: string }> = [
    { id: 'quick', label: 'Quick Practice', icon: Zap, desc: '5–10 soal campuran, feedback langsung' },
    { id: 'topic', label: 'Topic Challenge', icon: Target, desc: 'Pilih bab dan tingkat kesulitan' },
    { id: 'exam', label: 'Exam Simulation', icon: Timer, desc: 'Timer, seluruh bab, jawaban dibuka di akhir' },
  ]

  return (
    <div>
      <PageHeader icon={<Swords size={22} />} title="Practice Arena" subtitle="Soal dibuat dengan angka acak, jadi tidak ada sesi yang persis sama." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {modes.map((m) => (
          <button key={m.id} type="button" onClick={() => setMode(m.id)} className={`rounded-2xl border-2 p-4 text-left transition ${mode === m.id ? 'border-primary bg-primary/10 shadow-soft' : 'border-primary/10 bg-white hover:border-secondary dark:border-white/10 dark:bg-[#211e33]'}`}>
            <m.icon className="mb-2 text-primary dark:text-secondary" size={22} />
            <div className="font-display font-bold">{m.label}</div>
            <div className="muted text-xs">{m.desc}</div>
          </button>
        ))}
      </div>

      <div className="card max-w-2xl animate-fadeUp" key={mode}>
        {mode === 'quick' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold">Quick Practice</h2>
            <div>
              <div className="label">Jumlah soal</div>
              <div className="flex gap-2">{[5, 7, 10].map((c) => <button key={c} type="button" className={`chip !px-4 !py-2 ${qCount === c ? 'chip-active' : ''}`} onClick={() => setQCount(c)}>{c} soal</button>)}</div>
            </div>
            <p className="muted text-sm">Soal campuran dari semua bab. Setelah menjawab, kamu langsung melihat benar/salah, pembahasan, dan langkah perhitungan.</p>
            <button type="button" className="btn-primary" onClick={startQuick}><Zap size={16} /> Mulai</button>
          </div>
        )}
        {mode === 'topic' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold">Topic Challenge</h2>
            <div>
              <div className="label">Bab</div>
              <div className="flex flex-wrap gap-2">{CHAPTERS.map((c) => <button key={c.id} type="button" className={`chip ${tChapter === c.id ? 'chip-active' : ''}`} onClick={() => setTChapter(c.id)}>{c.emoji} Bab {c.no} · {c.short}</button>)}</div>
            </div>
            <div>
              <div className="label">Tingkat kesulitan</div>
              <div className="flex gap-2">{(['easy', 'medium', 'hard'] as const).map((d) => <button key={d} type="button" className={`chip !px-4 !py-2 capitalize ${tDiff === d ? 'chip-active' : ''}`} onClick={() => setTDiff(d)}>{d}</button>)}</div>
            </div>
            <div>
              <div className="label">Jumlah soal</div>
              <div className="flex gap-2">{[5, 8, 10].map((c) => <button key={c} type="button" className={`chip !px-4 !py-2 ${tCount === c ? 'chip-active' : ''}`} onClick={() => setTCount(c)}>{c} soal</button>)}</div>
            </div>
            <p className="muted text-sm">Skor = persentase benar, plus poin: easy 10, medium 20, hard 30 per jawaban benar.</p>
            <button type="button" className="btn-primary" onClick={startTopic}><Target size={16} /> Mulai tantangan</button>
          </div>
        )}
        {mode === 'exam' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold">Exam Simulation</h2>
            <div>
              <div className="label">Jumlah soal (2 menit per soal)</div>
              <div className="flex gap-2">{[10, 20, 30].map((c) => <button key={c} type="button" className={`chip !px-4 !py-2 ${eCount === c ? 'chip-active' : ''}`} onClick={() => setECount(c)}>{c} soal · {c * 2} menit</button>)}</div>
            </div>
            <ul className="muted list-disc space-y-1 pl-5 text-sm">
              <li>Soal seimbang dari keempat bab.</li>
              <li>Jawaban tidak ditampilkan sampai ujian selesai; kamu bebas pindah soal dan mengubah jawaban.</li>
              <li>Ujian berakhir otomatis saat waktu habis.</li>
              <li>Hasil: skor, benar/salah, pembahasan, dan rekomendasi bab.</li>
            </ul>
            <button type="button" className="btn-primary" onClick={startExam}><Timer size={16} /> Mulai ujian</button>
          </div>
        )}
      </div>
    </div>
  )
}
