import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CHAPTERS, chapterOf } from '../data/materials'
import { FLASHCARDS } from '../data/flashcards'

/* ------------------------------------------------------------------ */
/* Bentuk data tersimpan                                               */
/* ------------------------------------------------------------------ */
export interface QuizRecord {
  ts: number
  mode: 'quick' | 'topic' | 'exam' | 'formula'
  chapters: number[]
  total: number
  correct: number
  score: number
}
export interface ChapterStats {
  answered: number
  correct: number
}
export interface MissionState {
  date: string
  formulasViewed: string[]
  questionsToday: number
  correctToday: number
  bondReviewed: boolean
  bestQuizToday: number
  quizzesToday: number
}
export interface ProgressState {
  version: 1
  name: string
  xp: number
  streak: number
  lastActiveDate: string
  dailyGoalMinutes: number
  minutesToday: number
  minutesDate: string
  completedSubs: string[]
  favorites: string[]
  flashKnown: string[]
  flashNeed: string[]
  chapterStats: Record<number, ChapterStats>
  history: QuizRecord[]
  badges: string[]
  mission: MissionState
  dark: boolean
  calcUses: number
}

const KEY = 'actuary-quest:v1'
const today = () => new Date().toISOString().slice(0, 10)

const freshMission = (): MissionState => ({
  date: today(),
  formulasViewed: [],
  questionsToday: 0,
  correctToday: 0,
  bondReviewed: false,
  bestQuizToday: 0,
  quizzesToday: 0,
})

const initial = (): ProgressState => ({
  version: 1,
  name: 'Jessica',
  xp: 0,
  streak: 0,
  lastActiveDate: '',
  dailyGoalMinutes: 30,
  minutesToday: 0,
  minutesDate: today(),
  completedSubs: [],
  favorites: [],
  flashKnown: [],
  flashNeed: [],
  chapterStats: { 0: { answered: 0, correct: 0 }, 1: { answered: 0, correct: 0 }, 2: { answered: 0, correct: 0 }, 3: { answered: 0, correct: 0 } },
  history: [],
  badges: [],
  mission: freshMission(),
  dark: false,
  calcUses: 0,
})

function load(): ProgressState {
  try {
    const s = localStorage.getItem(KEY)
    if (!s) return initial()
    const p = { ...initial(), ...JSON.parse(s) } as ProgressState
    if (p.mission.date !== today()) p.mission = freshMission()
    if (p.minutesDate !== today()) {
      p.minutesDate = today()
      p.minutesToday = 0
    }
    return p
  } catch {
    return initial()
  }
}

/* ------------------------------------------------------------------ */
/* Level, badge, misi                                                  */
/* ------------------------------------------------------------------ */
export const XP_PER_LEVEL = 200
export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1
export const LEVEL_TITLES = ['Pemula', 'Penjelajah', 'Pemburu Rumus', 'Analis Muda', 'Aktuaris Magang', 'Aktuaris Handal', 'Master Aktuaria']
export const titleOf = (lvl: number) => LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((lvl - 1) / 2))]

export interface BadgeDef {
  id: string
  name: string
  desc: string
  emoji: string
  test: (s: ProgressState) => boolean
}

const totalAnswered = (s: ProgressState) => Object.values(s.chapterStats).reduce((a, c) => a + c.answered, 0)

export const BADGES: BadgeDef[] = [
  { id: 'first-step', name: 'Langkah Pertama', desc: 'Selesaikan 1 submateri', emoji: '👣', test: (s) => s.completedSubs.length >= 1 },
  { id: 'formula-hunter', name: 'Pemburu Rumus', desc: 'Simpan 5 rumus favorit', emoji: '⭐', test: (s) => s.favorites.length >= 5 },
  { id: 'q10', name: 'Pemanasan', desc: 'Jawab 10 soal', emoji: '🔥', test: (s) => totalAnswered(s) >= 10 },
  { id: 'q50', name: 'Pekerja Keras', desc: 'Jawab 50 soal', emoji: '💪', test: (s) => totalAnswered(s) >= 50 },
  { id: 'perfect', name: 'Sempurna', desc: 'Skor 100% di sesi latihan (min. 5 soal)', emoji: '🎯', test: (s) => s.history.some((h) => h.total >= 5 && h.score === 100) },
  { id: 'streak3', name: 'Konsisten 3 Hari', desc: 'Streak belajar 3 hari', emoji: '📅', test: (s) => s.streak >= 3 },
  { id: 'streak7', name: 'Seminggu Penuh', desc: 'Streak belajar 7 hari', emoji: '🏆', test: (s) => s.streak >= 7 },
  { id: 'flash20', name: 'Kartu Master', desc: 'Kuasai 20 flashcard', emoji: '🃏', test: (s) => s.flashKnown.length >= 20 },
  { id: 'exam', name: 'Pejuang Ujian', desc: 'Selesaikan 1 Exam Simulation', emoji: '📝', test: (s) => s.history.some((h) => h.mode === 'exam') },
  { id: 'calc', name: 'Si Kalkulator', desc: 'Gunakan kalkulator 5 kali', emoji: '🧮', test: (s) => s.calcUses >= 5 },
  { id: 'all-chapters', name: 'Penjelajah Bab', desc: 'Selesaikan minimal 1 submateri di setiap bab', emoji: '🗺️', test: (s) => CHAPTERS.every((c) => c.subs.some((x) => s.completedSubs.includes(x.id))) },
]

export interface MissionDef {
  id: string
  label: string
  xp: number
  target: number
  value: (s: ProgressState) => number
}

export const MISSIONS: MissionDef[] = [
  { id: 'm-formula', label: 'Pelajari 5 rumus anuitas', xp: 30, target: 5, value: (s) => s.mission.formulasViewed.filter((id) => id.startsWith('c0') || id.startsWith('c6')).length },
  { id: 'm-practice', label: 'Selesaikan 10 latihan soal', xp: 40, target: 10, value: (s) => s.mission.questionsToday },
  { id: 'm-bond', label: 'Review materi obligasi', xp: 25, target: 1, value: (s) => (s.mission.bondReviewed ? 1 : 0) },
  { id: 'm-score', label: 'Capai skor minimal 80% pada quiz', xp: 50, target: 1, value: (s) => (s.mission.bestQuizToday >= 80 ? 1 : 0) },
]

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */
interface Toast {
  id: number
  text: string
  kind: 'xp' | 'badge' | 'info' | 'success'
}

interface Ctx {
  s: ProgressState
  toasts: Toast[]
  dismissToast: (id: number) => void
  notify: (text: string, kind?: Toast['kind']) => void
  addXP: (n: number, why?: string) => void
  completeSub: (id: string, chapter: number) => void
  toggleFavorite: (formulaId: string) => void
  viewFormula: (id: string) => void
  recordAnswer: (chapter: number, correct: boolean) => void
  recordBatch: (answers: Array<{ chapter: number; correct: boolean }>) => void
  recordQuiz: (r: Omit<QuizRecord, 'ts'>) => void
  markFlash: (id: string, known: boolean) => void
  resetFlash: () => void
  setDark: (v: boolean) => void
  setGoal: (m: number) => void
  setName: (n: string) => void
  useCalc: () => void
  resetAll: () => void
  chapterCompletion: (chapter: number) => number
  totalProgress: number
  avgScore: number
  accuracy: number
  totalAnswered: number
  level: number
}

const C = createContext<Ctx | null>(null)
export const useProgress = () => {
  const c = useContext(C)
  if (!c) throw new Error('useProgress di luar provider')
  return c
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<ProgressState>(load)
  const [toasts, setToasts] = useState<Toast[]>([])

  // simpan ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s))
    } catch {
      /* penyimpanan penuh / diblokir: abaikan */
    }
  }, [s])

  // dark mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', s.dark)
  }, [s.dark])

  // hitung menit belajar (aktif dan tab terlihat)
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return
      setS((p) => {
        const d = today()
        const minutesToday = (p.minutesDate === d ? p.minutesToday : 0) + 1 / 6
        return { ...p, minutesToday, minutesDate: d }
      })
    }, 10000)
    return () => clearInterval(id)
  }, [])

  const notify = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-3), { id, text, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])
  const dismissToast = (id: number) => setToasts((t) => t.filter((x) => x.id !== id))

  /** Terapkan perubahan, perbarui streak, XP misi, dan badge secara konsisten. */
  const apply = useCallback(
    (fn: (p: ProgressState) => ProgressState, xpNote?: string) => {
      setS((prev) => {
        let p = fn(prev)
        const d = today()
        // streak
        if (p.lastActiveDate !== d) {
          const y = new Date()
          y.setDate(y.getDate() - 1)
          const yesterday = y.toISOString().slice(0, 10)
          p = { ...p, streak: p.lastActiveDate === yesterday ? p.streak + 1 : 1, lastActiveDate: d }
        }
        // misi baru selesai → bonus XP
        let bonus = 0
        const done: string[] = []
        for (const m of MISSIONS) {
          if (m.value(p) >= m.target && m.value(prev) < m.target) {
            bonus += m.xp
            done.push(m.label)
          }
        }
        if (bonus) p = { ...p, xp: p.xp + bonus }
        // badge baru
        const newBadges = BADGES.filter((b) => !p.badges.includes(b.id) && b.test(p))
        if (newBadges.length) p = { ...p, badges: [...p.badges, ...newBadges.map((b) => b.id)] }
        // notifikasi (ditunda agar tidak setState di dalam setState)
        queueMicrotask(() => {
          if (xpNote) notify(xpNote, 'xp')
          done.forEach((l) => notify(`Misi selesai: ${l}`, 'success'))
          newBadges.forEach((b) => notify(`Badge baru: ${b.emoji} ${b.name}`, 'badge'))
          if (levelOf(p.xp) > levelOf(prev.xp)) notify(`Naik ke Level ${levelOf(p.xp)}! 🎉`, 'success')
        })
        return p
      })
    },
    [notify],
  )

  const addXP = useCallback((n: number, why?: string) => apply((p) => ({ ...p, xp: p.xp + n }), why ?? `+${n} XP`), [apply])

  const completeSub = useCallback(
    (id: string, chapter: number) => {
      apply((p) => {
        if (p.completedSubs.includes(id)) return p
        return { ...p, completedSubs: [...p.completedSubs, id], xp: p.xp + 20, mission: { ...p.mission, bondReviewed: p.mission.bondReviewed || chapter === 2 } }
      }, '+20 XP · Submateri selesai')
    },
    [apply],
  )

  const toggleFavorite = useCallback(
    (fid: string) => {
      apply((p) => ({ ...p, favorites: p.favorites.includes(fid) ? p.favorites.filter((x) => x !== fid) : [...p.favorites, fid] }))
    },
    [apply],
  )

  const viewFormula = useCallback(
    (id: string) => {
      apply((p) => {
        if (p.mission.formulasViewed.includes(id)) return p
        const bond = id.startsWith('c2')
        return { ...p, mission: { ...p.mission, formulasViewed: [...p.mission.formulasViewed, id], bondReviewed: p.mission.bondReviewed || bond } }
      })
    },
    [apply],
  )

  const recordAnswer = useCallback(
    (chapter: number, correct: boolean) => {
      apply(
        (p) => {
          const cs = p.chapterStats[chapter] ?? { answered: 0, correct: 0 }
          return {
            ...p,
            xp: p.xp + (correct ? 10 : 2),
            chapterStats: { ...p.chapterStats, [chapter]: { answered: cs.answered + 1, correct: cs.correct + (correct ? 1 : 0) } },
            mission: { ...p.mission, questionsToday: p.mission.questionsToday + 1, correctToday: p.mission.correctToday + (correct ? 1 : 0) },
          }
        },
        correct ? '+10 XP · Benar!' : '+2 XP · Terus berlatih',
      )
    },
    [apply],
  )

  /** Catat banyak jawaban sekaligus (mis. hasil ujian) agar hanya satu notifikasi. */
  const recordBatch = useCallback(
    (answers: Array<{ chapter: number; correct: boolean }>) => {
      const xp = answers.reduce((a, x) => a + (x.correct ? 10 : 2), 0)
      apply(
        (p) => {
          const cs = { ...p.chapterStats }
          let right = 0
          for (const a of answers) {
            const c = cs[a.chapter] ?? { answered: 0, correct: 0 }
            cs[a.chapter] = { answered: c.answered + 1, correct: c.correct + (a.correct ? 1 : 0) }
            if (a.correct) right++
          }
          return {
            ...p,
            xp: p.xp + xp,
            chapterStats: cs,
            mission: { ...p.mission, questionsToday: p.mission.questionsToday + answers.length, correctToday: p.mission.correctToday + right },
          }
        },
        `+${xp} XP · ${answers.length} jawaban dicatat`,
      )
    },
    [apply],
  )

  const recordQuiz = useCallback(
    (r: Omit<QuizRecord, 'ts'>) => {
      apply(
        (p) => ({
          ...p,
          history: [...p.history, { ...r, ts: Date.now() }].slice(-100),
          xp: p.xp + (r.mode === 'exam' ? 40 : 15) + (r.score === 100 ? 25 : 0),
          mission: { ...p.mission, bestQuizToday: Math.max(p.mission.bestQuizToday, r.score), quizzesToday: p.mission.quizzesToday + 1 },
        }),
        `+${(r.mode === 'exam' ? 40 : 15) + (r.score === 100 ? 25 : 0)} XP · Sesi selesai (${r.score}%)`,
      )
    },
    [apply],
  )

  const markFlash = useCallback(
    (id: string, known: boolean) => {
      apply((p) => ({
        ...p,
        xp: p.xp + (known ? 3 : 1),
        flashKnown: known ? Array.from(new Set([...p.flashKnown, id])) : p.flashKnown.filter((x) => x !== id),
        flashNeed: known ? p.flashNeed.filter((x) => x !== id) : Array.from(new Set([...p.flashNeed, id])),
      }))
    },
    [apply],
  )

  const resetFlash = useCallback(() => setS((p) => ({ ...p, flashKnown: [], flashNeed: [] })), [])
  const setDark = useCallback((v: boolean) => setS((p) => ({ ...p, dark: v })), [])
  const setGoal = useCallback((m: number) => setS((p) => ({ ...p, dailyGoalMinutes: m })), [])
  const setName = useCallback((n: string) => setS((p) => ({ ...p, name: n })), [])
  const useCalc = useCallback(() => apply((p) => ({ ...p, calcUses: p.calcUses + 1 })), [apply])
  const resetAll = useCallback(() => {
    setS({ ...initial(), dark: s.dark })
    notify('Semua progres direset', 'info')
  }, [notify, s.dark])

  const derived = useMemo(() => {
    const totalSubs = CHAPTERS.reduce((a, c) => a + c.subs.length, 0)
    const chapterCompletion = (ch: number) => {
      const subs = chapterOf(ch).subs
      return subs.length ? subs.filter((x) => s.completedSubs.includes(x.id)).length / subs.length : 0
    }
    const answered = Object.values(s.chapterStats).reduce((a, c) => a + c.answered, 0)
    const correct = Object.values(s.chapterStats).reduce((a, c) => a + c.correct, 0)
    const scored = s.history.filter((h) => h.mode !== 'formula')
    const avgScore = scored.length ? scored.reduce((a, h) => a + h.score, 0) / scored.length : 0
    // progres total: 50% materi, 30% flashcard, 20% latihan (cap 100 soal)
    const mat = s.completedSubs.length / totalSubs
    const fc = s.flashKnown.length / FLASHCARDS.length
    const pr = Math.min(1, answered / 100)
    return {
      chapterCompletion,
      totalProgress: Math.round((mat * 0.5 + fc * 0.3 + pr * 0.2) * 100),
      avgScore,
      accuracy: answered ? correct / answered : 0,
      totalAnswered: answered,
    }
  }, [s])

  const value: Ctx = {
    s,
    toasts,
    dismissToast,
    notify,
    addXP,
    completeSub,
    toggleFavorite,
    viewFormula,
    recordAnswer,
    recordBatch,
    recordQuiz,
    markFlash,
    resetFlash,
    setDark,
    setGoal,
    setName,
    useCalc,
    resetAll,
    level: levelOf(s.xp),
    ...derived,
  }
  return <C.Provider value={value}>{children}</C.Provider>
}
