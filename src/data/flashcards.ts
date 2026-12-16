import { ALL_FORMULAS, CHAPTERS } from './materials'

export interface Flashcard {
  id: string
  chapter: number
  front: string
  formula?: string
  definition: string
  note: string
}

const formulaCards: Flashcard[] = ALL_FORMULAS.map((f) => ({
  id: `fc-${f.id}`,
  chapter: f.ch,
  front: `Apa rumus untuk ${f.use}?`,
  formula: f.pretty,
  definition: f.nama,
  note: f.when,
}))

/** Kartu konsep: definisi diambil langsung dari kalimat konsep di JSON. */
const conceptPick: Array<[number, number, string]> = [
  [0, 0, 'Apa itu anuitas, dan apa beda annuity-due dan annuity-immediate?'],
  [0, 1, 'Kapan sebuah anuitas disebut anuitas umum?'],
  [0, 2, 'Apa itu perpetuitas?'],
  [0, 4, 'Apa beda anuitas aritmatika dan geometri?'],
  [1, 1, 'Pada pinjaman level payment, bagaimana pola bunga dan pokok?'],
  [1, 3, 'Apa itu outstanding loan balance (OLB)?'],
  [1, 4, 'Bagaimana cara kerja sinking fund?'],
  [2, 1, 'Apa itu zero coupon bond?'],
  [2, 2, 'Bagaimana harga obligasi ditentukan?'],
  [2, 3, 'Kapan obligasi disebut at par, discount, atau premium?'],
  [3, 1, 'Apa itu exact matching?'],
  [3, 2, 'Apa tujuan immunization?'],
  [3, 4, 'Apa itu Macaulay duration?'],
  [3, 6, 'Apa fungsi convexity?'],
]

const conceptCards: Flashcard[] = conceptPick.map(([ch, k, q]) => {
  const text = CHAPTERS[ch].subs.flatMap((s) => s.concepts).find((c) => c.length > 0) // fallback guard
  void text
  return {
    id: `fc-k${ch}-${k}`,
    chapter: ch,
    front: q,
    definition: rawKonsep(ch, k),
    note: `Konsep inti — Bab ${ch + 1}: ${CHAPTERS[ch].title}`,
  }
})

import raw from './rangkuman_matematika_aktuaria.json'
function rawKonsep(ch: number, k: number): string {
  return raw.materi[ch].konsep[k]
}

export const FLASHCARDS: Flashcard[] = [...conceptCards, ...formulaCards]
