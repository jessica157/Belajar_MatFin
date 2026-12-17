import { ALL_FORMULAS, chapterNo, chapterOf } from './materials'

export interface Flashcard {
  id: string
  chapter: number
  front: string
  formula?: string
  tex?: string | null
  definition: string
  note: string
}

const formulaCards: Flashcard[] = ALL_FORMULAS.map((f) => ({
  id: `fc-${f.id}`,
  chapter: f.ch,
  front: `Apa rumus untuk ${f.use}?`,
  formula: f.pretty,
  tex: f.tex,
  definition: f.nama,
  note: f.when,
}))

/** Kartu konsep: definisi diambil langsung dari kalimat konsep di JSON. [id bab, indeks konsep, pertanyaan] */
const conceptPick: Array<[number, number, string]> = [
  [8, 0, 'Bagaimana menyamakan bunga nominal dengan periode pembayaran?'],
  [8, 1, 'Bagaimana mengubah bunga efektif tahunan ke periode yang lebih pendek?'],
  [8, 2, 'Apa yang harus diikuti oleh jumlah periode n?'],
  [7, 1, 'Apa itu spot rate?'],
  [7, 2, 'Apa itu forward rate dan bagaimana kaitannya dengan spot rate?'],
  [7, 4, 'Apa itu par yield dan bootstrapping?'],
  [4, 0, 'Apa itu fungsi akumulasi a(t) dan time value of money?'],
  [4, 2, 'Apa ciri bunga sederhana?'],
  [4, 3, 'Apa ciri bunga majemuk?'],
  [4, 6, 'Apa dasar perhitungan diskonto, dan apa bedanya dengan bunga?'],
  [4, 7, 'Apa arti tingkat bunga nominal i^(m)?'],
  [4, 8, 'Apa itu force of interest?'],
  [4, 9, 'Apa itu tingkat bunga riil?'],
  [5, 0, 'Apa itu NPV?'],
  [5, 1, 'Apa itu IRR?'],
  [5, 3, 'Apa itu TWRR dan bagaimana langkahnya?'],
  [5, 4, 'Apa itu DWRR?'],
  [6, 0, 'Apa itu anuitas?'],
  [6, 3, 'Apa jenis anuitas menurut kepastian waktunya?'],
  [6, 4, 'Apa beda annuity immediate dan annuity due?'],
  [6, 6, 'Apa itu perpetuitas, dan apa dua jenisnya?'],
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

const conceptCards: Flashcard[] = conceptPick
  .filter(([ch, k]) => chapterOf(ch).concepts[k])
  .map(([ch, k, q]) => ({
    id: `fc-k${ch}-${k}`,
    chapter: ch,
    front: q,
    definition: chapterOf(ch).concepts[k],
    note: `Konsep inti, Bab ${chapterNo(ch)}: ${chapterOf(ch).title}`,
  }))

export const FLASHCARDS: Flashcard[] = [...conceptCards, ...formulaCards]
