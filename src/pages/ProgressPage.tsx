import { useMemo } from 'react'
import { Award, ChartLine, Target, TrendingDown, TrendingUp, Trash2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Go } from '../App'
import { EmptyState, PageHeader, ProgressBar, Stat } from '../components/ui'
import { CHAPTERS } from '../data/materials'
import { FLASHCARDS } from '../data/flashcards'
import { useProgress } from '../store/progress'

const tick = { fontSize: 11, fill: '#8b86a8' }

export default function ProgressPage({ go }: { go: Go }) {
  const { s, accuracy, totalAnswered, avgScore, resetAll } = useProgress()

  const scored = s.history.filter((h) => h.mode !== 'formula')
  const lineData = scored.map((h, k) => ({ n: k + 1, skor: h.score, mode: h.mode }))

  const chapterData = CHAPTERS.map((c) => {
    const done = c.subs.filter((x) => s.completedSubs.includes(x.id)).length / c.subs.length
    const cs = s.chapterStats[c.id] ?? { answered: 0, correct: 0 }
    const acc = cs.answered ? cs.correct / cs.answered : 0
    const fcAll = FLASHCARDS.filter((f) => f.chapter === c.id)
    const fc = fcAll.filter((f) => s.flashKnown.includes(f.id)).length / fcAll.length
    // penguasaan: 40% materi, 40% akurasi (butuh data), 20% flashcard
    const hasData = cs.answered > 0 || done > 0 || fc > 0
    const mastery = 0.4 * done + 0.4 * acc + 0.2 * fc
    return { c, done, acc, cs, fc, mastery, hasData, name: `Bab ${c.no}`, Materi: Math.round(done * 100), Akurasi: Math.round(acc * 100), Flashcard: Math.round(fc * 100) }
  })

  const ranked = useMemo(() => [...chapterData].filter((x) => x.hasData).sort((a, b) => b.mastery - a.mastery), [chapterData])
  const best = ranked.slice(0, 2)
  const weak = [...chapterData].sort((a, b) => a.mastery - b.mastery).slice(0, 2)

  const empty = totalAnswered === 0 && s.completedSubs.length === 0 && s.flashKnown.length === 0

  return (
    <div>
      <PageHeader icon={<ChartLine size={22} />} title="Learning Progress" subtitle="Lihat perkembanganmu dan temukan bab yang perlu diperkuat." />

      {empty ? (
        <EmptyState
          title="Belum ada data belajar"
          text="Selesaikan satu submateri, jawab beberapa soal, atau nilai flashcard. Statistikmu akan muncul di sini."
          action={<div className="flex gap-2"><button type="button" className="btn-primary" onClick={() => go('materi')}>Mulai belajar</button><button type="button" className="btn-soft" onClick={() => go('practice')}>Latihan soal</button></div>}
        />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat icon={<Target size={20} />} label="Soal dikerjakan" value={totalAnswered} sub={`${Object.values(s.chapterStats).reduce((a, c) => a + c.correct, 0)} benar`} />
            <Stat icon={<Award size={20} />} label="Akurasi jawaban" value={totalAnswered ? `${Math.round(accuracy * 100)}%` : '–'} tone="success" />
            <Stat icon={<ChartLine size={20} />} label="Rata-rata skor sesi" value={scored.length ? `${Math.round(avgScore)}%` : '–'} sub={`${scored.length} sesi`} tone="accent" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card">
              <h2 className="mb-3 font-display text-lg font-bold">Penyelesaian setiap bab</h2>
              <div className="space-y-4">
                {chapterData.map((d) => (
                  <div key={d.c.id}>
                    <div className="mb-1 flex justify-between text-sm"><span>{d.c.emoji} Bab {d.c.no} · {d.c.short}</span><span className="font-semibold">{Math.round(d.done * 100)}%</span></div>
                    <ProgressBar value={d.done * 100} label={d.c.title} />
                  </div>
                ))}
              </div>
            </section>

            <section className="card">
              <h2 className="mb-3 font-display text-lg font-bold">Grafik nilai quiz</h2>
              {lineData.length === 0 ? (
                <EmptyState title="Belum ada sesi quiz" text="Selesaikan satu sesi di Practice Arena untuk melihat grafik skor." />
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lineData} margin={{ left: -15, right: 10, top: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="n" tick={tick} label={{ value: 'Sesi ke-', position: 'insideBottom', offset: -2, fontSize: 11, fill: '#8b86a8' }} />
                      <YAxis domain={[0, 100]} tick={tick} unit="%" />
                      <Tooltip formatter={(v) => `${v}%`} labelFormatter={(l) => `Sesi ${l}`} />
                      <Line type="monotone" dataKey="skor" name="Skor" stroke="#7566C8" strokeWidth={3} dot={{ r: 4, fill: '#FFCA80', stroke: '#7566C8' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          <section className="card">
            <h2 className="mb-3 font-display text-lg font-bold">Perbandingan per bab</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chapterData} margin={{ left: -15, right: 10, top: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={tick} />
                  <YAxis domain={[0, 100]} tick={tick} unit="%" />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Materi" fill="#A99BEF" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Akurasi" fill="#8CC9A5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Flashcard" fill="#FFCA80" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card">
              <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><TrendingUp size={18} className="text-[#4e9b6f]" /> Penguasaan tertinggi</h2>
              {best.length === 0 ? (
                <p className="muted text-sm">Belum cukup data.</p>
              ) : (
                <ul className="space-y-3">
                  {best.map((d) => (
                    <li key={d.c.id} className="rounded-xl bg-success/15 p-3">
                      <div className="flex justify-between text-sm font-semibold"><span>Bab {d.c.no} · {d.c.title}</span><span>{Math.round(d.mastery * 100)}%</span></div>
                      <div className="muted text-xs">Materi {Math.round(d.done * 100)}% · Akurasi {d.cs.answered ? Math.round(d.acc * 100) + '%' : '–'} · Flashcard {Math.round(d.fc * 100)}%</div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card">
              <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><TrendingDown size={18} className="text-[#c0891f]" /> Perlu diperbaiki</h2>
              <ul className="space-y-3">
                {weak.map((d) => (
                  <li key={d.c.id} className="rounded-xl bg-accent/20 p-3">
                    <div className="flex items-center justify-between gap-2 text-sm font-semibold"><span>Bab {d.c.no} · {d.c.title}</span><span>{Math.round(d.mastery * 100)}%</span></div>
                    <div className="muted text-xs">Materi {Math.round(d.done * 100)}% · Akurasi {d.cs.answered ? Math.round(d.acc * 100) + '%' : 'belum ada soal'} · Flashcard {Math.round(d.fc * 100)}%</div>
                    <div className="mt-2 flex gap-2">
                      <button type="button" className="btn-soft !py-1 !text-xs" onClick={() => go('materi', { chapter: d.c.id })}>Pelajari</button>
                      <button type="button" className="btn-soft !py-1 !text-xs" onClick={() => go('practice', { mode: 'topic' })}>Latihan</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      <div className="mt-8 text-center">
        <button type="button" className="btn-ghost !text-xs text-red-500" onClick={() => { if (window.confirm('Hapus semua progres belajar? Tindakan ini tidak bisa dibatalkan.')) resetAll() }}>
          <Trash2 size={14} /> Reset semua progres
        </button>
      </div>
    </div>
  )
}
