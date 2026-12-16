import { useMemo } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, Circle, Clock, Flame, Lock, Target, Trophy, Zap } from 'lucide-react'
import type { Go } from '../App'
import { ProgressBar, Stat } from '../components/ui'
import { CHAPTERS } from '../data/materials'
import { BADGES, MISSIONS, levelOf, titleOf, useProgress, XP_PER_LEVEL } from '../store/progress'

const QUOTES = [
  'Rumus bukan untuk dihafal, tapi dipahami sampai kamu bisa menurunkannya sendiri.',
  'Satu soal hari ini lebih berharga dari sepuluh soal yang ditunda sampai besok.',
  'Setiap arus kas punya waktunya; setiap usaha belajar punya hasilnya.',
  'Konsisten 30 menit sehari mengalahkan begadang semalam sebelum ujian.',
  'Bunga majemuk bekerja pada uang, dan juga pada kebiasaan belajar.',
  'Kesalahan hitung hari ini adalah poin yang selamat di hari ujian.',
  'Gambar timeline dulu, baru hitung. Separuh soal aktuaria selesai di situ.',
  'Jangan bulatkan terlalu awal, dan jangan menyerah terlalu cepat.',
  'Durasi mengajarkan kita: yang paling penting adalah kapan, bukan hanya berapa.',
  'Aktuaris hebat dimulai dari fondasi: anuitas, pinjaman, obligasi.',
  'Progres kecil yang dikumpulkan setiap hari adalah investasi dengan imbal hasil terbaik.',
  'Understand first, memorize later.',
]

function Ring({ value }: { value: number }) {
  const r = 38
  const c = 2 * Math.PI * r
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`Progres ${value}%`}>
      <circle cx="48" cy="48" r={r} fill="none" strokeWidth="9" className="stroke-primary/15 dark:stroke-white/10" />
      <circle cx="48" cy="48" r={r} fill="none" strokeWidth="9" strokeLinecap="round" stroke="url(#g)" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 48 48)" style={{ transition: 'stroke-dashoffset .8s ease' }} />
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7566C8" />
          <stop offset="100%" stopColor="#A99BEF" />
        </linearGradient>
      </defs>
      <text x="48" y="54" textAnchor="middle" className="fill-ink font-display text-xl font-bold dark:fill-white">{value}%</text>
    </svg>
  )
}

function HeroArt() {
  return (
    <svg viewBox="0 0 240 150" className="h-32 w-auto sm:h-40" aria-hidden="true">
      <circle cx="190" cy="34" r="20" fill="#FFCA80" opacity=".9" />
      <path d="M0 150 L70 55 L110 105 L150 40 L240 150Z" fill="#fff" opacity=".28" />
      <path d="M20 150 L85 78 L120 118 L165 62 L240 150Z" fill="#fff" opacity=".45" />
      <path d="M165 62 L165 30" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M165 30 L190 38 L165 46Z" fill="#FFCA80" />
      <g stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".95">
        <polyline points="18,128 52,104 82,112 120,84 158,92" />
      </g>
      <g fill="#fff">
        <circle cx="18" cy="128" r="4" /><circle cx="52" cy="104" r="4" /><circle cx="82" cy="112" r="4" /><circle cx="120" cy="84" r="4" /><circle cx="158" cy="92" r="4" />
      </g>
    </svg>
  )
}

export default function Dashboard({ go }: { go: Go }) {
  const { s, totalProgress, avgScore, totalAnswered, level, setGoal } = useProgress()
  const quote = useMemo(() => QUOTES[Math.floor(Math.random() * QUOTES.length)], [])
  const totalSubs = CHAPTERS.reduce((a, c) => a + c.subs.length, 0)
  const nextSub = CHAPTERS.flatMap((c) => c.subs.map((x) => ({ c, x }))).find(({ x }) => !s.completedSubs.includes(x.id))
  const xpInLevel = s.xp % XP_PER_LEVEL
  const goalPct = (s.minutesToday / s.dailyGoalMinutes) * 100
  const minutes = Math.floor(s.minutesToday)

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#8c7edb] to-secondary p-6 text-white shadow-soft sm:p-8">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-sm font-semibold text-white/80">Halo, {s.name}! 👋</p>
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">Ready to conquer your actuarial exam?</h1>
            <p className="mt-3 text-sm italic text-white/90 sm:text-base">“{quote}”</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="btn-accent" onClick={() => (nextSub ? go('materi', { chapter: nextSub.c.id, sub: nextSub.x.id }) : go('practice'))}>
                {nextSub ? 'Lanjut belajar' : 'Latihan soal'} <ArrowRight size={16} />
              </button>
              <button type="button" className="btn bg-white/20 text-white hover:bg-white/30" onClick={() => go('practice')}>
                Mulai latihan
              </button>
            </div>
          </div>
          <HeroArt />
        </div>
        <div className="shimmer pointer-events-none absolute inset-0" />
      </section>

      {/* Statistik utama */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="card card-hover flex items-center gap-4">
          <Ring value={totalProgress} />
          <div>
            <div className="muted text-xs font-semibold uppercase tracking-wide">Total progres belajar</div>
            <p className="muted text-xs">Gabungan materi, flashcard, dan latihan soal.</p>
          </div>
        </div>
        <Stat icon={<BookOpen size={20} />} label="Materi selesai" value={`${s.completedSubs.length}/${totalSubs}`} sub="submateri" />
        <Stat icon={<Target size={20} />} label="Soal dikerjakan" value={totalAnswered} sub={totalAnswered ? `${Object.values(s.chapterStats).reduce((a, c) => a + c.correct, 0)} benar` : 'belum ada'} tone="accent" />
        <Stat icon={<Trophy size={20} />} label="Rata-rata skor quiz" value={s.history.length ? `${Math.round(avgScore)}%` : '–'} sub={`${s.history.filter((h) => h.mode !== 'formula').length} sesi`} tone="success" />
        <Stat icon={<Flame size={20} />} label="Learning streak" value={`${s.streak} hari`} sub={s.streak ? 'Pertahankan!' : 'Belajar hari ini untuk mulai'} tone="accent" />
        <div className="card card-hover">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide muted">
              <Clock size={14} /> Daily study goal
            </div>
            <select className="rounded-lg border border-primary/20 bg-transparent px-2 py-1 text-xs" value={s.dailyGoalMinutes} onChange={(e) => setGoal(Number(e.target.value))} aria-label="Target menit belajar harian">
              {[15, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>{m} menit</option>
              ))}
            </select>
          </div>
          <div className="font-display text-xl font-bold">{minutes} <span className="muted text-sm font-medium">/ {s.dailyGoalMinutes} menit</span></div>
          <div className="mt-2"><ProgressBar value={goalPct} color="from-success to-[#5fb585]" label="Target harian" /></div>
          <div className="muted mt-1 text-xs">{goalPct >= 100 ? 'Target hari ini tercapai! 🎉' : 'Waktu dihitung saat tab ini aktif.'}</div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Misi harian */}
        <section className="card lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Daily missions</h2>
            <span className="muted text-xs">Reset setiap hari</span>
          </div>
          <ul className="space-y-3">
            {MISSIONS.map((m) => {
              const v = Math.min(m.target, m.value(s))
              const done = v >= m.target
              const action = m.id === 'm-formula' ? () => go('formula') : m.id === 'm-bond' ? () => go('materi', { chapter: 2 }) : () => go('practice')
              return (
                <li key={m.id} className={`rounded-xl border p-3 transition ${done ? 'border-success/60 bg-success/10' : 'border-primary/10 dark:border-white/10'}`}>
                  <div className="flex items-center gap-3">
                    {done ? <CheckCircle2 className="shrink-0 text-[#4e9b6f]" /> : <Circle className="shrink-0 text-primary/40" />}
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-semibold ${done ? 'line-through opacity-60' : ''}`}>{m.label}</div>
                      <div className="mt-1.5"><ProgressBar value={(v / m.target) * 100} height="h-1.5" color="from-success to-[#5fb585]" label={m.label} /></div>
                    </div>
                    <div className="text-right text-xs">
                      <div className="font-bold text-primary dark:text-secondary">+{m.xp} XP</div>
                      <div className="muted">{v}/{m.target}</div>
                    </div>
                    {!done && <button type="button" className="btn-soft !px-2.5 !py-1.5 !text-xs" onClick={action}>Kerjakan</button>}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Level & XP */}
        <section className="card lg:col-span-2">
          <h2 className="mb-3 font-display text-lg font-bold">Level & XP</h2>
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-accent to-[#ffb255] font-display text-2xl font-bold text-ink shadow-soft">{level}</div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{titleOf(level)}</div>
              <div className="muted text-xs">{s.xp} XP total · {xpInLevel}/{XP_PER_LEVEL} menuju Level {levelOf(s.xp) + 1}</div>
              <div className="mt-2"><ProgressBar value={(xpInLevel / XP_PER_LEVEL) * 100} color="from-accent to-[#ffb255]" label="XP level" /></div>
            </div>
          </div>
          <div className="muted mt-4 flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-xs dark:bg-white/5">
            <Zap size={14} className="mt-0.5 shrink-0 text-primary" />
            Dapatkan XP dari menjawab soal (+10 benar), menyelesaikan submateri (+20), sesi latihan, flashcard, dan misi harian.
          </div>
        </section>
      </div>

      {/* Badges */}
      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Achievement badges</h2>
          <span className="muted text-xs">{s.badges.length}/{BADGES.length} terbuka</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {BADGES.map((b) => {
            const got = s.badges.includes(b.id)
            return (
              <div key={b.id} className={`flex items-center gap-3 rounded-xl border p-3 transition ${got ? 'border-accent bg-accent/15' : 'border-primary/10 opacity-60 dark:border-white/10'}`} title={b.desc}>
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl ${got ? 'bg-accent/60' : 'bg-primary/10'}`}>{got ? b.emoji : <Lock size={16} />}</div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{b.name}</div>
                  <div className="muted truncate text-[11px]">{b.desc}</div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Peta bab */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CHAPTERS.map((c) => {
          const done = c.subs.filter((x) => s.completedSubs.includes(x.id)).length
          return (
            <button key={c.id} type="button" onClick={() => go('materi', { chapter: c.id })} className="card card-hover text-left">
              <div className="text-2xl">{c.emoji}</div>
              <div className="mt-1 text-xs font-bold uppercase tracking-wide text-primary dark:text-secondary">Bab {c.no}</div>
              <div className="mb-2 font-semibold leading-snug">{c.title}</div>
              <ProgressBar value={(done / c.subs.length) * 100} label={`Bab ${c.no}`} />
              <div className="muted mt-1 text-xs">{done}/{c.subs.length} submateri</div>
            </button>
          )
        })}
      </section>
    </div>
  )
}
