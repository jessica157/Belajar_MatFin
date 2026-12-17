import { aAngle, sAngle, amortize, balanceProspective, balanceRetrospective, bondPrice, duration, fmt, periodRate, sinkingFund } from './finance'
import { ALL_FORMULAS, CHAPTER_IDS, FORMULA_BY_ID } from '../data/materials'

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Question {
  id: string
  chapter: number
  difficulty: Difficulty
  question: string
  options: string[]
  correct: number
  explanation: string
  steps: string[]
  /** LaTeX per opsi (opsional) */
  optionTex?: Array<string | null>
}

/* ------------------------------------------------------------------ */
/* Util                                                                */
/* ------------------------------------------------------------------ */
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const rint = (a: number, b: number) => Math.floor(rnd(a, b + 1))
const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)]
export function shuffle<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let k = a.length - 1; k > 0; k--) {
    const r = Math.floor(Math.random() * (k + 1))
    ;[a[k], a[r]] = [a[r], a[k]]
  }
  return a
}
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`
let counter = 0
const uid = () => `q${Date.now().toString(36)}${(counter++).toString(36)}`

/** Susun 4 opsi numerik: 1 benar + distraktor (kesalahan umum), tanpa duplikat. */
function numericOptions(correct: number, distractors: number[], d = 2, prefix = '', suffix = ''): { options: string[]; correct: number } {
  const f = (x: number) => `${prefix}${fmt(x, d)}${suffix}`
  const seen = new Set<string>([f(correct)])
  const pool: number[] = []
  for (const x of distractors) {
    if (Number.isFinite(x) && !seen.has(f(x))) {
      seen.add(f(x))
      pool.push(x)
    }
  }
  const mult = [1.1, 0.9, 1.25, 0.8, 1.5, 0.7, 2, 0.5]
  for (const m of mult) {
    if (pool.length >= 3) break
    const x = correct * m
    if (!seen.has(f(x))) {
      seen.add(f(x))
      pool.push(x)
    }
  }
  const opts = shuffle([correct, ...pool.slice(0, 3)])
  return { options: opts.map(f), correct: opts.indexOf(correct) }
}

function make(
  chapter: number,
  difficulty: Difficulty,
  question: string,
  correct: number,
  distractors: number[],
  explanation: string,
  steps: string[],
  d = 2,
  prefix = '',
  suffix = '',
): Question {
  const o = numericOptions(correct, distractors, d, prefix, suffix)
  return { id: uid(), chapter, difficulty, question, options: o.options, correct: o.correct, explanation, steps }
}

function mc(chapter: number, difficulty: Difficulty, question: string, right: string, wrong: string[], explanation: string, steps: string[] = []): Question {
  const opts = shuffle([right, ...wrong.slice(0, 3)])
  return { id: uid(), chapter, difficulty, question, options: opts, correct: opts.indexOf(right), explanation, steps }
}

/* ------------------------------------------------------------------ */
/* Bab 1 — Anuitas Umum                                                */
/* ------------------------------------------------------------------ */
const ch1: Array<() => Question> = [
  // easy
  () => {
    const i = pick([0.04, 0.05, 0.06, 0.08])
    const n = rint(5, 15)
    const pay = pick([100, 200, 500, 1000])
    const a = aAngle(n, i)
    return make(0, 'easy', `Pembayaran $${pay} dilakukan di akhir setiap tahun selama ${n} tahun. Bunga efektif tahunan ${pct(i, 0)}. Berapa present value-nya?`, pay * a,
      [pay * a * (1 + i), pay * sAngle(n, i), pay * n],
      'Pembayaran di akhir periode → annuity-immediate, PV = pembayaran × a⌝n.',
      [`a⌝${n} = [1 − (1+${i})^(−${n})]/${i} = ${a.toFixed(6)}`, `PV = ${pay} × ${a.toFixed(6)} = ${fmt(pay * a)}`], 2, '$')
  },
  () => {
    const i = pick([0.04, 0.05, 0.08, 0.10])
    const pay = pick([50, 100, 250])
    return make(0, 'easy', `Perpetuitas akhir membayar $${pay} per tahun. Bunga efektif ${pct(i, 0)}. Berapa present value-nya?`, pay / i,
      [pay / (i / (1 + i)), pay * i, pay / (1 + i)],
      'Perpetuitas akhir: a⌝∞ = 1/i, sehingga PV = pembayaran/i. Perpetuitas awal baru memakai 1/d.',
      [`PV = ${pay}/${i} = ${fmt(pay / i)}`], 2, '$')
  },
  () => {
    const i = pick([0.05, 0.06, 0.07])
    const n = rint(6, 12)
    const a = aAngle(n, i)
    return make(0, 'easy', `Anuitas awal (annuity-due) $1 per tahun selama ${n} tahun pada bunga efektif ${pct(i, 0)}. Berapa ä⌝${n}?`, a * (1 + i),
      [a, a / (1 + i), sAngle(n, i)],
      'ä⌝n = (1+i)·a⌝n karena setiap pembayaran bergeser satu periode lebih awal.',
      [`a⌝${n} = ${a.toFixed(6)}`, `ä⌝${n} = ${(1 + i)} × ${a.toFixed(6)} = ${(a * (1 + i)).toFixed(6)}`], 4)
  },
  // medium
  () => {
    const i = pick([0.04, 0.05, 0.06])
    const k = pick([2, 3, 5])
    const pmts = rint(4, 10)
    const n = k * pmts
    const j = Math.pow(1 + i, k) - 1
    const v = aAngle(pmts, j)
    return make(0, 'medium', `Pembayaran $1 dilakukan di akhir setiap ${k} tahun selama ${n} tahun. Bunga efektif tahunan ${pct(i, 0)}. Tentukan present value.`, v,
      [aAngle(pmts, i), aAngle(n, i), aAngle(pmts, j) * (1 + j)],
      `Periode bayar ${k} tahun ≠ periode bunga 1 tahun. Ubah dulu bunga: 1 + j = (1+i)^${k}. Jumlah pembayaran = ${n}/${k} = ${pmts}.`,
      [`j = (1+${i})^${k} − 1 = ${j.toFixed(8)}`, `Jumlah pembayaran = ${pmts}`, `PV = a⌝${pmts} pada j = ${v.toFixed(4)}`], 4)
  },
  () => {
    const i = pick([0.04, 0.05, 0.06])
    const n = rint(8, 12)
    const P = pick([5, 10, 20])
    const Q = pick([2, 3, 4])
    const a = aAngle(n, i)
    const vn = Math.pow(1 + i, -n)
    const pv = P * a + (Q * (a - n * vn)) / i
    return make(0, 'medium', `Anuitas akhir ${n} tahun membayar ${P}, ${P + Q}, ${P + 2 * Q}, … (naik ${Q} tiap tahun). Bunga efektif ${pct(i, 0)}. Hitung PV.`, pv,
      [P * a, P * a + Q * a, (P * (a - n * vn)) / i + Q * a],
      'Gunakan PV = P·a⌝n + Q·[a⌝n − n·v^n]/i, dengan P pembayaran pertama dan Q kenaikan.',
      [`a⌝${n} = ${a.toFixed(6)}, v^${n} = ${vn.toFixed(6)}`, `PV = ${P}(${a.toFixed(6)}) + ${Q}(${a.toFixed(6)} − ${n}×${vn.toFixed(6)})/${i}`, `PV ≈ ${fmt(pv)}`])
  },
  () => {
    const i = pick([0.06, 0.08, 0.12])
    const years = rint(5, 10)
    const pay = pick([100, 200])
    const j = periodRate(i, 12)
    const n = years * 12
    const pv = pay * aAngle(n, j)
    return make(0, 'medium', `Pembayaran $${pay} dilakukan di akhir setiap bulan selama ${years} tahun. Bunga efektif tahunan ${pct(i, 0)}. Berapa present value?`, pv,
      [pay * aAngle(n, i / 12), pay * aAngle(years, i) * 12, pay * aAngle(n, i)],
      'Bunga efektif tahunan harus diubah ke bunga efektif bulanan: j = (1+i)^(1/12) − 1 (bukan i/12).',
      [`j = (1+${i})^(1/12) − 1 = ${j.toFixed(8)}`, `n = ${years}×12 = ${n}`, `PV = ${pay} × a⌝${n} pada j = ${fmt(pv)}`], 2, '$')
  },
  // hard
  () => {
    const B = pick([500, 800, 1000])
    const g = pick([0.02, 0.03, 0.04])
    const i = pick([0.06, 0.07, 0.08])
    const n = rint(15, 25)
    const pv = (B * (1 - Math.pow((1 + g) / (1 + i), n))) / (i - g)
    return make(0, 'hard', `Anuitas geometri: pembayaran pertama $${B} di akhir tahun ke-1, tumbuh ${pct(g, 0)} per tahun selama ${n} tahun. Bunga efektif ${pct(i, 0)}. Tentukan PV.`, pv,
      [(B * n) / (1 + i), B * aAngle(n, i), (B * (1 - Math.pow((1 + g) / (1 + i), n))) / (i + g)],
      'i ≠ g, maka PV = B·[1 − ((1+g)/(1+i))^n]/(i − g).',
      [`(1+g)/(1+i) = ${((1 + g) / (1 + i)).toFixed(6)}`, `PV = ${B}·[1 − ${Math.pow((1 + g) / (1 + i), n).toFixed(6)}]/${(i - g).toFixed(2)} = ${fmt(pv)}`], 2, '$')
  },
  () => {
    const i = pick([0.05, 0.06, 0.08])
    const n = rint(10, 20)
    const B = pick([100, 300])
    return make(0, 'hard', `Anuitas geometri dengan pembayaran pertama $${B} dan laju pertumbuhan g = ${pct(i, 0)} per tahun, selama ${n} tahun. Bunga efektif i = ${pct(i, 0)}. Hitung PV.`, (n * B) / (1 + i),
      [n * B, B * aAngle(n, i), (n * B) / (1 + i) ** 2],
      'Saat i = g, rumus umum menghasilkan 0/0. Gunakan kasus khusus: PV = n·B/(1+i).',
      [`PV = ${n}×${B}/(1+${i}) = ${fmt((n * B) / (1 + i))}`], 2, '$')
  },
  () => {
    const i = pick([0.04, 0.05, 0.06])
    const P = pick([100, 200])
    const Q = pick([10, 20])
    return make(0, 'hard', `Perpetuitas akhir meningkat: pembayaran pertama $${P}, naik $${Q} tiap tahun, bunga efektif ${pct(i, 0)}. Hitung PV.`, P / i + Q / (i * i),
      [P / i, P / i + Q / i, P / i + Q / (i * (1 + i))],
      'Perpetuitas meningkat akhir: PV = P/i + Q/i².',
      [`P/i = ${fmt(P / i)}`, `Q/i² = ${fmt(Q / (i * i))}`, `PV = ${fmt(P / i + Q / (i * i))}`], 2, '$')
  },
]

/* ------------------------------------------------------------------ */
/* Bab 2 — Pengembalian Pinjaman                                       */
/* ------------------------------------------------------------------ */
const ch2: Array<() => Question> = [
  () => {
    const L = pick([10000, 20000, 50000])
    const i = pick([0.05, 0.06, 0.08])
    const n = rint(5, 12)
    const R = L / aAngle(n, i)
    return make(1, 'easy', `Pinjaman $${fmt(L, 0)} dilunasi dengan ${n} cicilan tetap di akhir tahun, bunga efektif ${pct(i, 0)}. Berapa besar cicilan?`, R,
      [L / n, L / sAngle(n, i), L * i],
      'Pinjaman = PV cicilan: L = R·a⌝n sehingga R = L/a⌝n.',
      [`a⌝${n} = ${aAngle(n, i).toFixed(6)}`, `R = ${L}/${aAngle(n, i).toFixed(6)} = ${fmt(R)}`], 2, '$')
  },
  () => {
    const L = pick([10000, 20000, 40000])
    const i = pick([0.05, 0.06, 0.1])
    const n = rint(5, 10)
    const R = L / aAngle(n, i)
    return make(1, 'easy', `Pinjaman $${fmt(L, 0)}, bunga ${pct(i, 0)} per tahun, cicilan tetap ${n} tahun. Berapa bagian bunga pada cicilan pertama?`, i * L,
      [R, R - i * L, i * (L - R)],
      'Bunga pada pembayaran ke-t: I_t = i·B_(t−1). Untuk t = 1, B_0 = L.',
      [`I_1 = ${i} × ${fmt(L, 0)} = ${fmt(i * L)}`], 2, '$')
  },
  () => {
    const L = pick([10000, 20000])
    const i = pick([0.06, 0.08])
    const n = rint(8, 12)
    const t = rint(3, n - 3)
    const R = L / aAngle(n, i)
    const B = balanceProspective(R, n, t, i)
    return make(1, 'medium', `Pinjaman $${fmt(L, 0)} dilunasi dengan ${n} cicilan tetap di akhir tahun pada bunga efektif ${pct(i, 0)}. Hitung outstanding loan balance setelah pembayaran ke-${t}.`, B,
      [L - t * R, R * aAngle(n - t + 1, i), L * Math.pow(1 + i, t)],
      'Metode prospektif: B_t = R·a⌝(n−t), yaitu PV sisa cicilan. Hasilnya sama dengan metode retrospektif.',
      [`R = ${fmt(R)}`, `Sisa cicilan = ${n} − ${t} = ${n - t}`, `B_${t} = ${fmt(R)} × a⌝${n - t} = ${fmt(B)}`, `Cek retrospektif: ${fmt(balanceRetrospective(L, R, t, i))}`], 2, '$')
  },
  () => {
    const L = pick([10000, 25000])
    const i = pick([0.05, 0.06, 0.08])
    const n = rint(8, 15)
    const k = rint(2, 4)
    const R = L / aAngle(n, i)
    const P1 = R - i * L
    const Pk = P1 * Math.pow(1 + i, k)
    return make(1, 'medium', `Pinjaman $${fmt(L, 0)} dilunasi dengan ${n} cicilan tetap di akhir tahun, bunga ${pct(i, 0)}. Berapa bagian pokok pada pembayaran ke-${k + 1}?`, Pk,
      [P1, P1 * (1 + i) ** (k + 1), R - i * (L - k * R)],
      'Pada level payment, pokok tumbuh dengan faktor (1+i) tiap periode: P_(t+k) = P_t·(1+i)^k.',
      [`R = ${fmt(R)}`, `P_1 = R − iL = ${fmt(P1)}`, `P_${k + 1} = P_1(1+${i})^${k} = ${fmt(Pk)}`], 2, '$')
  },
  () => {
    const L = pick([10000, 20000])
    const i = pick([0.08, 0.1])
    const jf = pick([0.04, 0.05, 0.06])
    const n = rint(6, 10)
    const sf = sinkingFund(L, i, jf, n)
    return make(1, 'hard', `Pinjaman $${fmt(L, 0)} selama ${n} tahun dilunasi dengan sinking fund. Bunga pinjaman ${pct(i, 0)}, bunga rekening sinking fund ${pct(jf, 0)}. Hitung total pengeluaran tahunan debitur.`, sf.total,
      [i * L + L / sAngle(n, i), L / aAngle(n, i), i * L + L / n],
      'Total = bunga ke kreditur (i·L) + setoran sinking fund (L/s⌝n pada bunga rekening j). Bunga i dan j boleh berbeda.',
      [`Bunga ke kreditur = ${i}×${fmt(L, 0)} = ${fmt(sf.interestToLender)}`, `Setoran = ${fmt(L, 0)}/s⌝${n} pada ${pct(jf, 0)} = ${fmt(sf.deposit)}`, `Total = ${fmt(sf.total)}`], 2, '$')
  },
  () => {
    // cicilan tetap R tidak pas: cari pembayaran akhir
    const i = pick([0.08, 0.1])
    const L = 10000
    let R = 0
    let n = 0
    for (let tries = 0; tries < 50; tries++) {
      R = pick([1800, 2000, 2200, 2500])
      const x = 1 - (L * i) / R
      if (x <= 0) continue
      n = -Math.log(x) / Math.log(1 + i)
      if (n - Math.floor(n) > 0.15 && n - Math.floor(n) < 0.85) break
    }
    const nf = Math.floor(n)
    const Bn = L * Math.pow(1 + i, nf) - R * sAngle(nf, i)
    const last = Bn * (1 + i)
    return make(1, 'hard', `Pinjaman $${fmt(L, 0)} dilunasi dengan cicilan $${fmt(R, 0)} tiap akhir tahun selama mungkin, ditambah satu pembayaran akhir yang lebih kecil setahun setelah cicilan penuh terakhir. Bunga ${pct(i, 0)}. Berapa pembayaran akhir tersebut?`, last,
      [Bn, R, Bn * (1 + i) ** 2],
      `Cari n dari L = R·a⌝n; ambil ${nf} cicilan penuh, lalu pembayaran akhir = B_${nf}(1+i).`,
      [`n ≈ ${n.toFixed(2)} → ${nf} cicilan penuh`, `B_${nf} = ${fmt(L, 0)}(1+${i})^${nf} − ${fmt(R, 0)}·s⌝${nf} = ${fmt(Bn)}`, `Pembayaran akhir = B_${nf}(1+${i}) = ${fmt(last)}`], 2, '$')
  },
  () =>
    mc(1, 'easy', 'Pada pinjaman dengan cicilan tetap (level payment), bagaimana perubahan komposisi cicilan dari waktu ke waktu?',
      'Bagian bunga menurun dan bagian pokok meningkat', ['Bagian bunga meningkat dan pokok menurun', 'Bunga dan pokok keduanya tetap', 'Bunga dan pokok keduanya menurun'],
      'Saldo pinjaman turun sehingga bunga (i·B_(t−1)) menurun; karena cicilan tetap, bagian pokok naik.'),
]

/* ------------------------------------------------------------------ */
/* Bab 3 — Obligasi                                                    */
/* ------------------------------------------------------------------ */
const ch3: Array<() => Question> = [
  () => {
    const F = pick([100, 1000])
    const r = pick([0.04, 0.06, 0.08])
    const m = pick([2, 4])
    const c = (F * r) / m
    return make(2, 'easy', `Obligasi par $${F}, kupon tahunan ${pct(r, 0)} dibayar ${m === 2 ? 'semesteran' : 'triwulanan'}. Berapa kupon per periode?`, c,
      [F * r, F * r * m, F / m],
      'Kupon per periode = F·r, dengan r = tingkat kupon per periode (kupon tahunan dibagi frekuensi).',
      [`Kupon = ${F} × ${r}/${m} = ${fmt(c)}`], 2, '$')
  },
  () => {
    const r = pick([0.04, 0.05, 0.06])
    const j = pick([0.03, 0.07, 0.08])
    const premium = r > j
    return mc(2, 'easy', `Obligasi dengan nilai tebus = par, kupon per periode ${pct(r, 0)} dan yield per periode ${pct(j, 0)}. Dijual pada...`,
      premium ? 'Premium (harga > nilai tebus)' : 'Discount (harga < nilai tebus)',
      [premium ? 'Discount (harga < nilai tebus)' : 'Premium (harga > nilai tebus)', 'At par (harga = nilai tebus)', 'Tidak dapat ditentukan'],
      'Dengan C = F: P = F + F(r − j)·a⌝n. Jika r > j → premium; jika r < j → discount; jika r = j → par.',
      [`r = ${pct(r, 0)}, j = ${pct(j, 0)} → r ${premium ? '>' : '<'} j`])
  },
  () => {
    const C = pick([1000, 5000])
    const i = pick([0.05, 0.06, 0.08])
    const n = rint(5, 15)
    const m = 2
    const j = i / m
    const P = C / Math.pow(1 + j, 2 * n)
    return make(2, 'medium', `Zero coupon bond nilai tebus $${fmt(C, 0)}, jatuh tempo ${n} tahun, yield nominal ${pct(i, 0)} dikonversi semesteran. Hitung harganya.`, P,
      [C / Math.pow(1 + i, n), C / Math.pow(1 + j, n), C / Math.pow(1 + i, 2 * n)],
      'Zero coupon: P = C/(1+j)^n dengan j per periode dan n = jumlah periode (di sini 2 per tahun).',
      [`j = ${i}/2 = ${j}`, `n = ${n}×2 = ${2 * n}`, `P = ${fmt(C, 0)}/(1+${j})^${2 * n} = ${fmt(P)}`], 2, '$')
  },
  () => {
    const F = 1000
    const r = pick([0.06, 0.08])
    const i = pick([0.07, 0.09, 0.1])
    const n = rint(3, 8)
    const m = 2
    const j = i / m
    const cpn = (F * r) / m
    const P = cpn * aAngle(2 * n, j) + F * Math.pow(1 + j, -2 * n)
    return make(2, 'medium', `Obligasi par $${F}, ${n} tahun, kupon tahunan ${pct(r, 0)} semesteran, nilai tebus = par. Yield nominal ${pct(i, 0)} dikonversi semesteran. Hitung harga.`, P,
      [F * r * aAngle(n, i) + F * Math.pow(1 + i, -n), cpn * aAngle(2 * n, i) + F * Math.pow(1 + i, -2 * n), F],
      'P = Fr·a⌝n pada j + C·v^n, dengan kupon dan yield pada frekuensi yang sama (semesteran).',
      [`Kupon = ${cpn}, n = ${2 * n}, j = ${j}`, `P = ${cpn}·a⌝${2 * n} + ${F}(1+${j})^(−${2 * n}) = ${fmt(P)}`], 2, '$')
  },
  () => {
    const F = 100
    const r = pick([0.04, 0.05, 0.06])
    const i = pick([0.05, 0.055, 0.065, 0.07])
    const n = rint(8, 20)
    const j = periodRate(i, 2)
    const cpn = (F * r) / 2
    const P = cpn * aAngle(2 * n, j) + F * Math.pow(1 + j, -2 * n)
    return make(2, 'hard', `Obligasi par $${F}, ${n} tahun, kupon tahunan ${pct(r, 0)} dibayar semesteran, yield EFEKTIF tahunan ${pct(i, 1)}. Hitung harga.`, P,
      [cpn * aAngle(2 * n, i / 2) + F * Math.pow(1 + i / 2, -2 * n), cpn * aAngle(2 * n, i) + F * Math.pow(1 + i, -2 * n), F * r * aAngle(n, i) + F * Math.pow(1 + i, -n)],
      'Yield efektif tahunan → yield semesteran: j = (1+i)^(1/2) − 1 (bukan i/2).',
      [`j = (1+${i})^(1/2) − 1 = ${j.toFixed(6)}`, `Kupon = ${cpn}, n = ${2 * n}`, `P = ${fmt(P)}`], 2, '$')
  },
  () => {
    const F = 1000
    const r = pick([0.04, 0.05])
    const j = pick([0.03, 0.06])
    const n = 4
    const cpn = F * r
    let B = cpn * aAngle(n, j) + F * Math.pow(1 + j, -n)
    const B0 = B
    const lines: string[] = [`B_0 = ${fmt(B0)}`]
    const tt = rint(1, 3)
    for (let t = 1; t <= tt; t++) {
      B = B * (1 + j) - cpn
      lines.push(`B_${t} = B_${t - 1}(1+${j}) − ${cpn} = ${fmt(B)}`)
    }
    return make(2, 'hard', `Obligasi par $${F} jatuh tempo ${n} periode, kupon ${pct(r, 0)} per periode, yield ${pct(j, 0)} per periode, nilai tebus = par. Berapa nilai buku setelah kupon ke-${tt}?`, B,
      [B0, B0 * (1 + j) ** tt, F],
      'Nilai buku: B_t = B_(t−1)(1+j) − Kupon_t, mulai dari harga awal.',
      lines, 2, '$')
  },
  () =>
    mc(2, 'easy', 'Jika yield pasar naik, apa yang umumnya terjadi pada harga obligasi?',
      'Harga turun', ['Harga naik', 'Harga tidak berubah', 'Harga selalu menjadi par'],
      'Harga dan yield bergerak berlawanan arah karena arus kas didiskontokan dengan tingkat yang lebih tinggi.'),
]

/* ------------------------------------------------------------------ */
/* Bab 4 — ALM, Durasi, Convexity                                      */
/* ------------------------------------------------------------------ */
const ch4: Array<() => Question> = [
  () => {
    const i = pick([0.05, 0.08, 0.1])
    const D = pick([4, 5.5, 7, 9])
    return make(3, 'easy', `Macaulay duration suatu obligasi ${D} tahun pada yield efektif ${pct(i, 0)}. Berapa modified duration-nya?`, D / (1 + i),
      [D * (1 + i), D, D * i],
      'D_mac = D_mod·(1+i), sehingga D_mod = D_mac/(1+i).',
      [`D_mod = ${D}/(1+${i}) = ${(D / (1 + i)).toFixed(4)}`], 4)
  },
  () => {
    const N = rint(3, 12)
    const i = pick([0.05, 0.06, 0.08])
    return make(3, 'easy', `Zero coupon bond jatuh tempo ${N} tahun, yield efektif ${pct(i, 0)}. Berapa Macaulay duration-nya?`, N,
      [N / (1 + i), N * (1 + i), N / 2],
      'Zero coupon hanya punya satu arus kas di tahun N, sehingga rata-rata tertimbang waktunya = N.',
      [`D_mac = N = ${N} tahun (D_mod = ${(N / (1 + i)).toFixed(4)})`], 2, '', ' tahun')
  },
  () => {
    const cpn = pick([60, 80, 100])
    const i = pick([0.1, 0.15, 0.2])
    const cf = [cpn, cpn, 1000 + cpn]
    const d = duration(cf, i)
    return make(3, 'medium', `Obligasi membayar $${cpn} di akhir tahun 1 dan 2, dan $${1000 + cpn} di akhir tahun 3. Yield efektif ${pct(i, 0)}. Hitung Macaulay duration.`, d.macaulay,
      [d.modified, (1 + 2 + 3) / 3, d.price / 1000],
      'D_mac = Σ t·C_t·v^t / P, yaitu rata-rata waktu dengan bobot nilai kini arus kas.',
      [`P = ${fmt(d.price)}`, `Σ t·C_t·v^t = ${fmt(d.macaulay * d.price)}`, `D_mac = ${fmt(d.macaulay * d.price)}/${fmt(d.price)} = ${d.macaulay.toFixed(4)} tahun`], 2, '', ' tahun')
  },
  () => {
    const P = pick([100, 200, 500])
    const dD = pick([-300, -500, -700, -900])
    const i = pick([0.05, 0.08, 0.1])
    const Dmod = -dD / P
    return make(3, 'medium', `Harga obligasi $${P}, dP/di = ${dD}, yield efektif ${pct(i, 0)}. Tentukan Macaulay duration.`, Dmod * (1 + i),
      [Dmod, Dmod / (1 + i), -dD * (1 + i)],
      'D_mod = −(1/P)(dP/di) lalu D_mac = D_mod·(1+i).',
      [`D_mod = −(1/${P})(${dD}) = ${Dmod}`, `D_mac = ${Dmod}×${1 + i} = ${(Dmod * (1 + i)).toFixed(4)} tahun`], 4, '', ' tahun')
  },
  () => {
    const cf = [100, 100, 1100]
    const i = 0.2
    const d = duration(cf, i)
    const di = pick([0.01, 0.02, -0.01])
    const approx = -d.modified * di
    return make(3, 'hard', `Obligasi dengan arus kas 100, 100, 1100 pada t = 1, 2, 3 dan yield 20% punya modified duration ${d.modified.toFixed(4)}. Jika yield berubah sebesar ${di > 0 ? '+' : ''}${(di * 100).toFixed(0)}%, berapa perkiraan perubahan harga relatif ΔP/P (hanya duration)?`, approx,
      [-d.macaulay * di, d.modified * di, -d.modified * di * 100],
      'ΔP/P ≈ −D_mod·Δi (pendekatan tingkat pertama).',
      [`ΔP/P ≈ −${d.modified.toFixed(4)} × ${di} = ${approx.toFixed(5)}`, `Artinya harga ${approx < 0 ? 'turun' : 'naik'} sekitar ${Math.abs(approx * 100).toFixed(2)}%`], 5)
  },
  () => {
    const cf = [100, 100, 1100]
    const i = 0.2
    const d = duration(cf, i)
    const di = pick([0.02, 0.03, -0.02])
    const approx = -d.modified * di + 0.5 * d.convexityMod * di * di
    return make(3, 'hard', `Untuk obligasi arus kas 100, 100, 1100 (yield 20%), D_mod = ${d.modified.toFixed(4)} dan C_mod = ${d.convexityMod.toFixed(4)}. Jika yield berubah ${di > 0 ? '+' : ''}${(di * 100).toFixed(0)}%, hitung ΔP/P dengan duration dan convexity.`, approx,
      [-d.modified * di, -d.modified * di - 0.5 * d.convexityMod * di * di, 0.5 * d.convexityMod * di * di],
      'ΔP/P ≈ −D_mod·Δi + ½·C_mod·(Δi)². Suku convexity selalu positif untuk obligasi biasa.',
      [`−D_mod·Δi = ${(-d.modified * di).toFixed(5)}`, `½·C_mod·Δi² = ${(0.5 * d.convexityMod * di * di).toFixed(5)}`, `Jumlah = ${approx.toFixed(5)}`], 5)
  },
  () =>
    mc(3, 'medium', 'Syarat immunization (Redington) yang benar adalah...',
      'PV aset = PV liabilitas, durasi aset = durasi liabilitas, convexity aset ≥ convexity liabilitas',
      ['PV aset < PV liabilitas dan durasi aset > durasi liabilitas', 'Hanya durasi aset = durasi liabilitas', 'Convexity aset < convexity liabilitas'],
      'Tiga kondisi ini membuat surplus tidak turun untuk perubahan bunga kecil. (Catatan: materi tambahan di luar rangkuman JSON.)'),
  () =>
    mc(3, 'easy', 'Apa perbedaan utama exact matching dan immunization?',
      'Exact matching mencocokkan arus kas aset dan liabilitas; immunization memakai kondisi nilai kini dan durasi',
      ['Exact matching memakai durasi, immunization memakai arus kas', 'Keduanya sama saja', 'Immunization hanya untuk zero coupon bond'],
      'Exact match: arus kas sama di setiap waktu. Immunization: PV dan sensitivitas (durasi) diselaraskan.'),
]

/* ------------------------------------------------------------------ */
/* Bab id 4 — Teori Suku Bunga                                         */
/* ------------------------------------------------------------------ */
const ch5: Array<() => Question> = [
  () => {
    const K = pick([2000, 5000, 10000])
    const i = pick([0.04, 0.05, 0.06, 0.08])
    const t = rint(2, 6)
    const A = K * (1 + i * t)
    return make(4, 'easy', `Modal $${fmt(K, 0)} diinvestasikan dengan bunga sederhana ${pct(i, 0)} per tahun. Berapa saldo setelah ${t} tahun?`, A,
      [K * Math.pow(1 + i, t), K * i * t, K * (1 + i * (t + 1))],
      'Bunga sederhana: A_K(t) = K(1 + it). Bunga tidak berbunga.',
      [`A = ${K}(1 + ${i}×${t}) = ${fmt(A)}`], 2, '$')
  },
  () => {
    const i = pick([0.05, 0.08, 0.1, 0.125])
    const d = (i / (1 + i)) * 100
    return make(4, 'easy', `Tingkat bunga efektif tahunan ${pct(i, 1)}. Berapa tingkat diskonto efektif d?`, d,
      [i * 100, (i / (1 - i)) * 100, (1 / (1 + i)) * 100],
      'd = i/(1+i). Diskonto memakai saldo akhir sebagai basis, sehingga d < i.',
      [`d = ${i}/(1+${i}) = ${(d / 100).toFixed(6)}`], 3, '', '%')
  },
  () => {
    const i = pick([0.04, 0.05, 0.06, 0.08])
    const n = rint(3, 10)
    const F = pick([1000, 5000, 10000])
    const pv = F / Math.pow(1 + i, n)
    return make(4, 'easy', `Berapa present value dari $${fmt(F, 0)} yang diterima ${n} tahun lagi pada bunga majemuk efektif ${pct(i, 0)}?`, pv,
      [F / (1 + i * n), F * Math.pow(1 + i, n), F * Math.pow(1 - i, n)],
      'PV = F·v^n, dengan v = 1/(1+i).',
      [`v = 1/${1 + i} = ${(1 / (1 + i)).toFixed(6)}`, `PV = ${F} × v^${n} = ${fmt(pv)}`], 2, '$')
  },
  () =>
    mc(4, 'easy', 'Untuk i > 0 dan m > 1, urutan yang benar dari yang terbesar ke terkecil adalah...',
      'i > i^(m) > δ > d^(m) > d', ['d > d^(m) > δ > i^(m) > i', 'i > δ > i^(m) > d > d^(m)', 'i^(m) > i > δ > d^(m) > d'],
      'Urutan besaran dari sumber: i > i^(m) > δ > d^(m) > d untuk i > 0 dan m > 1.'),
  () =>
    mc(4, 'easy', 'Pada diskonto efektif, tingkat diskonto dihitung dengan membandingkan selisih saldo terhadap...',
      'Saldo akhir interval', ['Saldo awal interval', 'Rata-rata saldo awal dan akhir', 'Modal awal K'],
      'Bunga memakai saldo AWAL sebagai penyebut; diskonto memakai saldo AKHIR.'),
  () => {
    const m = pick([2, 4, 12])
    const im = pick([0.06, 0.08, 0.12])
    const i = Math.pow(1 + im / m, m) - 1
    return make(4, 'medium', `Tingkat bunga nominal ${pct(im, 0)} dikonversikan ${m} kali per tahun. Berapa tingkat bunga efektif tahunannya?`, i * 100,
      [im * 100, (Math.pow(1 + im, 1 / m) - 1) * 100 * m, (im / m) * 100],
      '1 + i = (1 + i^(m)/m)^m.',
      [`i^(m)/m = ${(im / m).toFixed(6)}`, `i = (1 + ${(im / m).toFixed(6)})^${m} − 1 = ${i.toFixed(6)}`], 3, '', '%')
  },
  () => {
    const m = pick([2, 4, 12])
    const i = pick([0.06, 0.08, 0.1])
    const im = m * (Math.pow(1 + i, 1 / m) - 1)
    return make(4, 'medium', `Tingkat bunga efektif tahunan ${pct(i, 0)}. Tentukan tingkat bunga nominal i^(${m}) yang dikonversikan ${m} kali per tahun.`, im * 100,
      [i * 100, (i / m) * 100, m * i * 100 / (1 + i)],
      'i^(m) = m[(1+i)^(1/m) − 1].',
      [`(1+i)^(1/${m}) = ${Math.pow(1 + i, 1 / m).toFixed(6)}`, `i^(${m}) = ${m}(${(Math.pow(1 + i, 1 / m) - 1).toFixed(6)}) = ${im.toFixed(6)}`], 3, '', '%')
  },
  () => {
    const i = pick([0.05, 0.06, 0.08, 0.1])
    const dl = Math.log(1 + i)
    return make(4, 'medium', `Tingkat bunga efektif tahunan ${pct(i, 0)}. Berapa force of interest konstan δ yang ekuivalen?`, dl * 100,
      [i * 100, (i / (1 + i)) * 100, Math.exp(i) * 100 - 100],
      'δ = ln(1 + i) untuk force of interest konstan (i = e^δ − 1).',
      [`δ = ln(${1 + i}) = ${dl.toFixed(6)}`], 3, '', '%')
  },
  () => {
    const i = pick([0.06, 0.08, 0.1])
    const r = pick([0.02, 0.03, 0.04])
    const j = (i - r) / (1 + r)
    return make(4, 'medium', `Bunga nominal ${pct(i, 0)} per tahun dan inflasi ${pct(r, 0)} per tahun. Berapa tingkat bunga riil j (eksak)?`, j * 100,
      [(i - r) * 100, ((i - r) / (1 + i)) * 100, ((1 + i) / (1 + r)) * 100],
      '1 + j = (1+i)/(1+r), sehingga j = (i − r)/(1 + r) ≈ i − r.',
      [`j = (${i} − ${r})/(1 + ${r}) = ${j.toFixed(6)}`], 3, '', '%')
  },
  () => {
    const K = pick([10000, 20000])
    const i = pick([0.05, 0.06, 0.08])
    const n = rint(3, 6)
    const I = i * K * Math.pow(1 + i, n - 1)
    return make(4, 'medium', `Modal $${fmt(K, 0)} pada bunga majemuk efektif ${pct(i, 0)}. Berapa bunga yang diperoleh pada tahun ke-${n}?`, I,
      [i * K, i * K * Math.pow(1 + i, n), K * Math.pow(1 + i, n)],
      'I_n = i·A_K(n−1) = i·K(1+i)^(n−1): bunga atas saldo awal tahun ke-n.',
      [`A_K(${n - 1}) = ${fmt(K * Math.pow(1 + i, n - 1))}`, `I_${n} = ${i} × ${fmt(K * Math.pow(1 + i, n - 1))} = ${fmt(I)}`], 2, '$')
  },
  () => {
    const i1 = pick([0.03, 0.04, 0.05])
    const a = rint(2, 5)
    const jn = pick([0.04, 0.06, 0.08])
    const b = rint(1, 3)
    const dl = pick([0.02, 0.03, 0.04])
    const c = rint(2, 4)
    const P = pick([200, 300, 500])
    const f = Math.pow(1 + i1, a) * Math.pow(1 + jn / 4, 4 * b) * Math.exp(dl * c)
    return make(4, 'hard', `Efektif ${pct(i1, 0)} selama ${a} tahun pertama, nominal ${pct(jn, 0)} compounded quarterly selama ${b} tahun berikutnya, lalu force of interest konstan ${pct(dl, 0)} selama ${c} tahun terakhir. PV (di t = 0) dari pembayaran M pada akhir tahun ke-${a + b + c} adalah ${P}. Cari M.`, P * f,
      [P / f, P * Math.pow(1 + i1, a) * Math.pow(1 + jn, b) * Math.exp(dl * c), P * Math.pow(1 + i1, a) * Math.pow(1 + jn / 4, 4 * b) * (1 + dl) ** c],
      'M = PV × faktor akumulasi total. Kalikan faktor tiap rezim: (1+i)^t, (1+i^(4)/4)^(4t), dan e^(δt).',
      [`(1+${i1})^${a} = ${Math.pow(1 + i1, a).toFixed(6)}`, `(1+${jn}/4)^${4 * b} = ${Math.pow(1 + jn / 4, 4 * b).toFixed(6)}`, `e^(${dl}×${c}) = ${Math.exp(dl * c).toFixed(6)}`, `M = ${P} × ${f.toFixed(6)} = ${fmt(P * f)}`])
  },
  () => {
    const m = pick([4, 12])
    const dm = pick([0.03, 0.05, 0.06])
    const i = Math.pow(1 - dm / m, -m) - 1
    return make(4, 'hard', `Tingkat diskonto nominal d^(${m}) = ${pct(dm, 0)} dikonversikan ${m} kali per tahun. Berapa tingkat bunga efektif tahunan i?`, i * 100,
      [(Math.pow(1 + dm / m, m) - 1) * 100, dm * 100, (Math.pow(1 - dm / m, m) - 1) * -100],
      'Untuk diskonto nominal: 1 + i = (1 − d^(m)/m)^(−m). Jebakan: BUKAN (1 + d^(m)/m)^m.',
      [`1 − d^(${m})/${m} = ${(1 - dm / m).toFixed(6)}`, `i = (${(1 - dm / m).toFixed(6)})^(−${m}) − 1 = ${i.toFixed(6)}`], 3, '', '%')
  },
  () => {
    const P = pick([100000, 200000])
    const i = pick([0.04, 0.05, 0.06, 0.08])
    const I5 = Math.round(P * i * Math.pow(1 + i, 4))
    const D2 = Math.round(P * i * (1 + i))
    const ans = Math.pow(I5 / D2, 1 / 3) - 1
    return make(4, 'hard', `Pada rekening dengan bunga efektif tahunan i, bunga tahun ke-5 adalah Rp${fmt(I5, 0)} dan diskonto tahun ke-2 adalah Rp${fmt(D2, 0)}. Cari i.`, ans * 100,
      [(Math.pow(I5 / D2, 1 / 4) - 1) * 100, (I5 / D2 - 1) * 100, (Math.pow(I5 / D2, 1 / 2) - 1) * 100],
      'I₅ = P·i(1+i)^4 dan D₂ = A₂ − A₁ = P·i(1+i), sehingga I₅/D₂ = (1+i)^3.',
      [`I₅/D₂ = ${(I5 / D2).toFixed(6)} = (1+i)^3`, `i = ${(I5 / D2).toFixed(6)}^(1/3) − 1 = ${ans.toFixed(6)}`], 3, '', '%')
  },
]

/* ------------------------------------------------------------------ */
/* Bab id 5 — Tingkat Pengembalian (NPV, IRR, TWRR, DWRR)             */
/* ------------------------------------------------------------------ */
const ch6: Array<() => Question> = [
  () => {
    const i = pick([0.05, 0.08, 0.1])
    const P = pick([1000, 2000, 5000])
    const c1 = Math.round(P * pick([0.4, 0.5]))
    const c2 = Math.round(P * pick([0.7, 0.8]))
    const v = 1 / (1 + i)
    const npv = -P + c1 * v + c2 * v * v
    return make(5, 'easy', `Investasi $${fmt(P, 0)} sekarang menghasilkan $${fmt(c1, 0)} pada t = 1 dan $${fmt(c2, 0)} pada t = 2. Hitung NPV pada tingkat ${pct(i, 0)}.`, npv,
      [-P + c1 + c2, -P + (c1 + c2) * v, -P + c1 * v * v + c2 * v],
      'NPV(i) = Σ C_t/(1+i)^t dengan C₀ = −P (pengeluaran negatif).',
      [`v = ${v.toFixed(6)}`, `NPV = −${P} + ${c1}v + ${c2}v² = ${fmt(npv)}`], 2, '$')
  },
  () =>
    mc(5, 'easy', 'IRR adalah tingkat bunga i yang membuat...',
      'NPV arus kas sama dengan 0', ['Total arus kas sama dengan 0', 'Present value sama dengan nilai akhir', 'Seluruh arus kas bernilai positif'],
      'IRR memenuhi Σ C_t (1+i)^(−t) = 0. Gabungkan arus kas pada waktu yang sama terlebih dahulu.'),
  () =>
    mc(5, 'easy', 'Metode yield mana yang memisahkan efek besar dan waktu kontribusi/penarikan dana dari kinerja investasi?',
      'TWRR (time-weighted rate of return)', ['DWRR (dollar-weighted rate of return)', 'NPV', 'Bunga sederhana'],
      'TWRR memotong periode di setiap kontribusi/penarikan, mengalikan return subperiode, lalu mengurangi 1.'),
  () => {
    const r = pick([0.1, 0.2, 0.25, 0.5])
    const k1 = rint(1, 3)
    const k2 = rint(1, 3)
    const C1 = (1 + r) * 1600 * k1
    const C2 = (1 + r) * (1 + r) * 1600 * k2
    const C0 = -(1600 * k1 + 1600 * k2)
    return make(5, 'medium', `Investasi dengan arus kas C₀ = ${fmt(C0, 0)}, C₁ = ${fmt(C1, 0)}, C₂ = ${fmt(C2, 0)} (t = 0, 1, 2). Tentukan IRR.`, r * 100,
      [(C1 + C2 + C0) / -C0 * 100 / 2, r * 50, r * 200],
      'Bentuk NPV = 0, substitusi v = 1/(1+i) sehingga menjadi persamaan kuadrat dalam v; ambil akar v > 0.',
      [`${fmt(C0, 0)} + ${fmt(C1, 0)}v + ${fmt(C2, 0)}v² = 0`, `Akar positif: v = ${(1 / (1 + r)).toFixed(6)}`, `1 + i = 1/v = ${1 + r} ⇒ i = ${pct(r, 0)}`], 2, '', '%')
  },
  () => {
    const B0 = pick([1000, 2000])
    const g1 = pick([0.05, 0.1])
    const D = pick([500, 1000])
    const g2 = pick([0.02, 0.04])
    const B1 = B0 * (1 + g1)
    const B2 = (B1 + D) * (1 + g2)
    const tw = (1 + g1) * (1 + g2) - 1
    return make(5, 'medium', `Saldo awal $${fmt(B0, 0)}. Di akhir periode 1 saldo $${fmt(B1, 0)}, lalu ada deposit $${fmt(D, 0)}. Di akhir periode 2 saldo $${fmt(B2, 2)}. Hitung TWRR selama dua periode.`, tw * 100,
      [((B2 - B0 - D) / B0) * 100, (g1 + g2) * 100, (B2 / B0 - 1) * 100],
      'TWRR: 1 + j = (B′₁/B₀)·(B′₂/(B′₁ + D)); kontribusi dipisahkan dari return.',
      [`Subperiode 1: ${fmt(B1, 0)}/${fmt(B0, 0)} = ${(1 + g1).toFixed(4)}`, `Subperiode 2: ${fmt(B2, 2)}/(${fmt(B1, 0)}+${fmt(D, 0)}) = ${(1 + g2).toFixed(4)}`, `TWRR = ${(1 + g1).toFixed(4)} × ${(1 + g2).toFixed(4)} − 1 = ${tw.toFixed(5)}`], 3, '', '%')
  },
  () => {
    const A = pick([1000, 2000])
    const C = pick([200, 400])
    const t = pick([0.25, 0.5, 0.75])
    const I = pick([80, 100, 150])
    const B = A + C + I
    const den = A + C * (1 - t)
    return make(5, 'hard', `Saldo awal $${fmt(A, 0)}. Pada t = ${t} (fraksi periode) ada setoran $${fmt(C, 0)}. Saldo akhir periode $${fmt(B, 0)}. Hitung DWRR dengan formula PPT.`, (I / den) * 100,
      [(I / A) * 100, (I / (A + C)) * 100, (I / (A + C * t)) * 100],
      'DWRR = I / (A + Σ C_t(1 − t)), dengan I = B − A − C.',
      [`I = ${fmt(B, 0)} − ${fmt(A, 0)} − ${fmt(C, 0)} = ${fmt(I, 0)}`, `Penyebut = ${fmt(A, 0)} + ${fmt(C, 0)}(1 − ${t}) = ${fmt(den, 2)}`, `DWRR = ${fmt(I, 0)}/${fmt(den, 2)} = ${(I / den).toFixed(5)}`], 3, '', '%')
  },
  () => {
    let B0 = 200, B1 = 225, X = 45, B2 = 252, j = 0.05
    outer: for (let tries = 0; tries < 60; tries++) {
      B0 = pick([200, 400])
      B1 = B0 * pick([1.125, 1.25])
      j = pick([0.05, 0.1])
      for (const x of shuffle([15, 30, 45, 60, 75, 90, 120])) {
        const b2 = (B0 * (1 + j) * (B1 + x)) / B1
        if (Math.abs(b2 - Math.round(b2)) < 1e-9) {
          X = x
          B2 = Math.round(b2)
          break outer
        }
      }
    }
    return make(5, 'hard', `Saldo awal ${fmt(B0, 0)}. Di akhir periode 1 saldo ${fmt(B1, 0)}, lalu deposit X. Di akhir periode 2 saldo ${fmt(B2, 0)}. TWRR selama dua periode adalah ${pct(j, 0)}. Cari X.`, X,
      [B2 - B1, B2 / (1 + j) - B1, (B1 * B2) / B0 - B1],
      'TWRR: (1+j) = (B₁/B₀)·(B₂/(B₁+X)). Selesaikan untuk X.',
      [`(1+j) = ${(1 + j).toFixed(2)} = (${fmt(B1, 0)}/${fmt(B0, 0)})·(${fmt(B2, 0)}/(${fmt(B1, 0)}+X))`, `B₁ + X = ${fmt(B1, 0)}·${fmt(B2, 0)}/(${fmt(B0, 0)}·${(1 + j).toFixed(2)}) = ${fmt(B1 + X, 2)}`, `X = ${fmt(X, 2)}`], 2)
  },
]

/* ------------------------------------------------------------------ */
/* Bab id 6 — Anuitas                                                  */
/* ------------------------------------------------------------------ */
const ch7: Array<() => Question> = [
  () => {
    const i = pick([0.04, 0.05, 0.06, 0.08])
    const n = rint(5, 15)
    const pay = pick([100, 250, 500])
    const a = aAngle(n, i)
    return make(6, 'easy', `Annuity immediate: pembayaran $${pay} di akhir setiap tahun selama ${n} tahun, bunga efektif ${pct(i, 0)}. Hitung present value.`, pay * a,
      [pay * a * (1 + i), pay * sAngle(n, i), pay * n],
      'Annuity immediate: PV = pembayaran × a⌝n, dengan a⌝n = (1 − v^n)/i.',
      [`a⌝${n} = (1 − ${(1 / (1 + i)).toFixed(6)}^${n})/${i} = ${a.toFixed(6)}`, `PV = ${pay} × ${a.toFixed(6)} = ${fmt(pay * a)}`], 2, '$')
  },
  () => {
    const i = pick([0.04, 0.05, 0.08, 0.1])
    const X = pick([100, 500, 1000])
    const d = i / (1 + i)
    return make(6, 'easy', `Perpetuitas due membayar $${X} di awal setiap tahun. Bunga efektif ${pct(i, 0)}. Berapa present value-nya?`, X / d,
      [X / i, X * d, X * (1 + d)],
      'Perpetuitas due: ä⌝∞ = 1/d (immediate: 1/i), dengan d = i/(1+i).',
      [`d = ${i}/${1 + i} = ${d.toFixed(6)}`, `PV = ${X}/${d.toFixed(6)} = ${fmt(X / d)}`], 2, '$')
  },
  () =>
    mc(6, 'easy', 'Pada rumus present value annuity due, ä⌝n = (1 − v^n)/…, penyebutnya adalah...',
      'd (tingkat diskonto efektif)', ['i (tingkat bunga efektif)', 'v (faktor diskonto)', 'δ (force of interest)'],
      'Immediate memakai i pada penyebut; due memakai d. Karena i/d = 1 + i, ä⌝n = (1+i)·a⌝n.'),
  () => {
    const i = pick([0.04, 0.05, 0.06])
    const n = rint(6, 12)
    const pay = pick([200, 500, 1000])
    const s = sAngle(n, i)
    return make(6, 'medium', `Setoran $${pay} di akhir setiap tahun selama ${n} tahun pada bunga efektif ${pct(i, 0)}. Berapa nilai akumulasi tepat setelah setoran terakhir?`, pay * s,
      [pay * s * (1 + i), pay * aAngle(n, i), pay * (s - 1)],
      'FV annuity immediate: s⌝n = ((1+i)^n − 1)/i = (1+i)^n · a⌝n.',
      [`s⌝${n} = ((1+${i})^${n} − 1)/${i} = ${s.toFixed(6)}`, `FV = ${pay} × ${s.toFixed(6)} = ${fmt(pay * s)}`], 2, '$')
  },
  () => {
    const pay = pick([300, 400, 500])
    const nom = pick([0.036, 0.048, 0.06])
    const months = pick([24, 36, 48])
    const dp = pick([1000, 1800, 2500])
    const j = nom / 12
    const loan = pay * aAngle(months, j)
    return make(6, 'medium', `Candace mampu membayar $${pay} per bulan (akhir bulan) selama ${months} bulan, bunga nominal ${(nom * 100).toFixed(1)}% convertible bulanan, dan punya uang muka $${fmt(dp, 0)}. Berapa harga mobil maksimum?`, loan + dp,
      [loan, pay * months + dp, pay * aAngle(months, nom) + dp],
      'Harga mobil = PV cicilan + uang muka. Bunga bulanan j = i^(12)/12.',
      [`j = ${nom}/12 = ${j.toFixed(6)}, n = ${months}`, `PV = ${pay} × a⌝${months} = ${fmt(loan)}`, `Harga = ${fmt(loan)} + ${fmt(dp, 0)} = ${fmt(loan + dp)}`], 2, '$')
  },
  () => {
    const years = rint(2, 5)
    const nom = pick([0.04, 0.052, 0.06])
    const pay = pick([500, 1000])
    const nPay = 4 * years + 1
    const j = nom / 4
    const d = j / (1 + j)
    const pv = (pay * (1 - Math.pow(1 + j, -nPay))) / d
    return make(6, 'medium', `Anuitas $${pay} per kuartal, pembayaran pertama dilakukan hari ini dan terakhir tepat ${years} tahun kemudian (kedua ujung dihitung), dengan i^(4) = ${(nom * 100).toFixed(1)}%. Hitung present value.`, pv,
      [(pay * (1 - Math.pow(1 + j, -4 * years))) / d, (pay * (1 - Math.pow(1 + j, -nPay))) / j, (pay * (1 - Math.pow(1 + j, -(nPay - 1)))) / j],
      'Pembayaran dimulai langsung ⇒ annuity due. Hitung jumlah pembayaran secara inklusif: n = 4 × tahun + 1.',
      [`n = ${4 * years} + 1 = ${nPay}`, `j = ${nom}/4 = ${j}, d = j/(1+j) = ${d.toFixed(6)}`, `PV = ${pay} × ä⌝${nPay} = ${fmt(pv)}`], 2, '$')
  },
  () => {
    const dnom = pick([0.036, 0.048, 0.06])
    const pay = pick([100, 200])
    const d = dnom / 12
    const i = d / (1 - d)
    const fv = (pay * (Math.pow(1 + i, 12) - 1)) / d
    return make(6, 'medium', `Setiap awal bulan selama 12 bulan, Omar menyetor $${pay} ke tabungan dengan diskonto nominal d^(12) = ${(dnom * 100).toFixed(1)}%. Berapa nilai akumulasi pada akhir bulan ke-12?`, fv,
      [(pay * (Math.pow(1 + i, 12) - 1)) / i, pay * 12, (pay * (Math.pow(1 + dnom / 12, 12) - 1)) / d],
      'Setoran di awal ⇒ annuity due: s̈⌝n = ((1+i)^n − 1)/d, dengan d = d^(12)/12 per bulan dan i = d/(1−d).',
      [`d = ${dnom}/12 = ${d.toFixed(6)}, i = d/(1−d) = ${i.toFixed(6)}`, `FV = ${pay} × ((1+i)^12 − 1)/d = ${fmt(fv)}`], 2, '$')
  },
  () => {
    const F = pick([10000, 20000])
    const ifund = pick([0.06, 0.08])
    const jb = pick([0.03, 0.04, 0.05])
    const n = pick([8, 10, 12])
    const tot = F + F * ifund * sAngle(n, jb)
    return make(6, 'hard', `Scott menginvestasikan $${fmt(F, 0)} pada reksa dana (bunga ${pct(ifund, 0)}). Bunganya diambil tiap akhir tahun dan disetor ke bank dengan bunga ${pct(jb, 0)}. Berapa total dana setelah ${n} tahun?`, tot,
      [F * Math.pow(1 + ifund, n), F + F * ifund * n, F * Math.pow(1 + jb, n)],
      'Bunga tahunan F·i adalah anuitas immediate yang disetor ke bank: total = F + F·i·s⌝n pada bunga bank.',
      [`Bunga tahunan = ${fmt(F, 0)} × ${ifund} = ${fmt(F * ifund)}`, `s⌝${n} pada ${pct(jb, 0)} = ${sAngle(n, jb).toFixed(6)}`, `Total = ${fmt(F, 0)} + ${fmt(F * ifund)} × ${sAngle(n, jb).toFixed(6)} = ${fmt(tot)}`], 2, '$')
  },
  () => {
    const p = pick([0.2, 0.3, 0.4, 0.5])
    const K = (1 - p) * (1 - p) * 100
    return make(6, 'hard', `Perpetuity-immediate membayar X per tahun. Brian menerima n pembayaran pertama (${(p * 100).toFixed(0)}% dari PV total), Colleen n pembayaran berikutnya, Jeff semua sisanya. Berapa persen PV total yang diterima Jeff?`, K,
      [(1 - p) * 100, p * p * 100, (1 - 2 * p) * 100],
      'Brian: 1 − v^n = p ⇒ v^n = 1 − p. Jeff menerima setelah tahun 2n: K = v^(2n) = (v^n)².',
      [`v^n = 1 − ${p} = ${(1 - p).toFixed(2)}`, `K = (${(1 - p).toFixed(2)})² = ${(K / 100).toFixed(4)}`], 2, '', '%')
  },
  () => {
    const i = pick([0.05, 0.06, 0.07, 0.08, 0.09])
    const L = 10
    const x10 = Math.round((L / aAngle(10, i)) * 1000) / 1000
    const x20 = Math.round((L / aAngle(20, i)) * 1000) / 1000
    const v10 = x10 / x20 - 1
    const ans = Math.pow(v10, -1 / 10) - 1
    return make(6, 'hard', `Santunan ${L} miliar dapat dibeli anuitas 10 tahun (${x10} miliar per tahun) atau 20 tahun (${x20} miliar per tahun), keduanya di akhir tahun pada bunga efektif i. Tentukan i.`, ans * 100,
      [(1 / v10 - 1) * 100, (Math.pow(v10, -1 / 20) - 1) * 100, (x10 / x20 - 1) * 100],
      'Karena a⌝20 = a⌝10(1 + v^10): x₁₀ = x₂₀(1 + v^10), sehingga v^10 = x₁₀/x₂₀ − 1.',
      [`v^10 = ${x10}/${x20} − 1 = ${v10.toFixed(5)}`, `i = ${v10.toFixed(5)}^(−1/10) − 1 = ${ans.toFixed(6)}`], 2, '', '%')
  },
]


/* ------------------------------------------------------------------ */
/* Bab id 7 — Struktur Jangka Waktu Suku Bunga (materi tambahan)       */
/* ------------------------------------------------------------------ */
const ch8: Array<() => Question> = [
  () => {
    const s1 = pick([0.03, 0.04, 0.05])
    const s2 = s1 + pick([0.01, 0.015, 0.02])
    const f = Math.pow(1 + s2, 2) / (1 + s1) - 1
    return make(7, 'easy', `Spot rate 1 tahun ${pct(s1, 1)} dan spot rate 2 tahun ${pct(s2, 1)}. Berapa forward rate f₁,₂?`, f * 100,
      [((s1 + s2) / 2) * 100, s2 * 2 * 100 - s1 * 100, (Math.pow(1 + s2, 2) / (1 + s1) ** 2 - 1) * 100],
      '(1+s₂)² = (1+s₁)(1+f₁,₂), sehingga f₁,₂ = (1+s₂)²/(1+s₁) − 1.',
      [`1 + f = ${(1 + s2).toFixed(4)}² / ${(1 + s1).toFixed(4)} = ${(1 + f).toFixed(6)}`, `f₁,₂ = ${f.toFixed(6)}`], 3, '', '%')
  },
  () =>
    mc(7, 'easy', 'Spot rate s_t adalah...',
      'Yield investasi zero-coupon berjangka t tahun yang dimulai hari ini', ['Tingkat bunga untuk satu periode di masa depan', 'Rata-rata kupon obligasi berjangka t tahun', 'Selisih antara yield jangka panjang dan jangka pendek'],
      'Spot rate dimulai hari ini; forward rate dimulai pada waktu mendatang.'),
  () =>
    mc(7, 'easy', 'Bila yield curve naik (normal), maka dibanding spot rate jangka yang sama, forward rate cenderung...',
      'Lebih besar', ['Lebih kecil', 'Sama persis', 'Selalu negatif'],
      'Kurva spot yang naik berarti forward rate berada di atas spot rate.'),
  () => {
    const s1 = pick([0.03, 0.04]), s2 = pick([0.045, 0.05]), c = pick([0.04, 0.05, 0.06])
    const P = c * 100 / (1 + s1) + (100 + c * 100) / Math.pow(1 + s2, 2)
    return make(7, 'medium', `Obligasi 2 tahun, nominal 100, kupon ${pct(c, 0)} per tahun. Spot rate 1 tahun ${pct(s1, 1)} dan 2 tahun ${pct(s2, 1)}. Hitung harganya.`, P,
      [c * 100 / (1 + s2) + (100 + c * 100) / Math.pow(1 + s2, 2), 100, (c * 100 / (1 + s1) + (100 + c * 100) / Math.pow(1 + s1, 2))],
      'Diskontokan tiap arus kas dengan spot rate jangkanya sendiri.',
      [`P = ${c * 100}/${(1 + s1).toFixed(4)} + ${100 + c * 100}/${(1 + s2).toFixed(4)}² = ${fmt(P)}`], 2, '$')
  },
  () => {
    const s2 = pick([0.05, 0.06]), s3 = s2 + pick([0.01, 0.015])
    const f = Math.pow(1 + s3, 3) / Math.pow(1 + s2, 2) - 1
    return make(7, 'medium', `Spot rate 2 tahun ${pct(s2, 1)} dan 3 tahun ${pct(s3, 1)}. Hitung forward rate f₂,₃.`, f * 100,
      [Math.pow(1 + s3, 3) / (1 + s2) ** 3 * 100 - 100, (s3 * 3 - s2 * 2) * 100 + 0.0001, s3 * 100],
      '(1+s₃)³ = (1+s₂)²(1+f₂,₃).',
      [`1 + f = ${(1 + s3).toFixed(4)}³ / ${(1 + s2).toFixed(4)}² = ${(1 + f).toFixed(6)}`], 3, '', '%')
  },
  () => {
    const s1 = pick([0.04, 0.05]), c = pick([0.05, 0.06, 0.07])
    const rest = 100 - (c * 100) / (1 + s1)
    const s2 = Math.sqrt((100 + c * 100) / rest) - 1
    return make(7, 'hard', `Obligasi par 2 tahun (harga 100) berkupon ${pct(c, 0)} per tahun. Spot rate 1 tahun ${pct(s1, 1)}. Tentukan spot rate 2 tahun (bootstrapping).`, s2 * 100,
      [c * 100, (Math.sqrt((100 + c * 100) / (100 - c * 100)) - 1) * 100, ((100 + c * 100) / rest - 1) * 100],
      '100 = C/(1+s₁) + (100+C)/(1+s₂)²; selesaikan (1+s₂)².',
      [`(100+C)/(1+s₂)² = ${rest.toFixed(4)}`, `s₂ = ${s2.toFixed(6)}`], 3, '', '%')
  },
  () => {
    const f1 = pick([0.03, 0.04]), f2 = f1 + pick([0.01, 0.02]), f3 = f2 + pick([0.01, 0.015])
    const s3 = Math.pow((1 + f1) * (1 + f2) * (1 + f3), 1 / 3) - 1
    return make(7, 'hard', `Forward rate: f₀,₁ = ${pct(f1, 1)}, f₁,₂ = ${pct(f2, 1)}, f₂,₃ = ${pct(f3, 1)}. Berapa spot rate 3 tahun s₃?`, s3 * 100,
      [((f1 + f2 + f3) / 3) * 100, f3 * 100, (Math.pow((1 + f1) * (1 + f2) * (1 + f3), 1 / 2) - 1) * 100],
      '(1+s₃)³ = (1+f₀,₁)(1+f₁,₂)(1+f₂,₃): rata-rata geometrik, bukan aritmetika.',
      [`Hasil kali = ${((1 + f1) * (1 + f2) * (1 + f3)).toFixed(6)}`, `s₃ = hasil^(1/3) − 1 = ${s3.toFixed(6)}`], 3, '', '%')
  },
]


/* ------------------------------------------------------------------ */
/* Bab id 8 — Soal gaya Evaluasi Akhir Semester (EAS)                  */
/* ------------------------------------------------------------------ */
const ch9: Array<() => Question> = [
  () => {
    const yrs = pick([8, 10, 12]), c = pick([0.08, 0.1, 0.12]), y = pick([0.06, 0.08]), Rd = pick([100, 105, 110])
    const C = (c * 100) / 2, i = y / 2, n = yrs * 2
    const P = C * aAngle(n, i) + Rd / Math.pow(1 + i, n)
    return make(8, 'easy', `Obligasi ${yrs} tahun, nominal 100, kupon ${pct(c, 0)} per tahun dibayar semesteran, harga penebusan ${Rd}, yield ${pct(y, 0)} per tahun (nominal, semesteran). Berapa harganya?`, P,
      [C * aAngle(yrs, y) + Rd / Math.pow(1 + y, yrs), c * 100 * aAngle(n, i) + Rd / Math.pow(1 + i, n), C * aAngle(n, i) + 100 / Math.pow(1 + i, n)],
      'Samakan frekuensi: kupon, yield, dan n semuanya per semester. P = C·a⌝n + F/(1+i)^n.',
      [`C = ${C}, i = ${i}, n = ${n}`, `P = ${C}·a⌝${n} + ${Rd}/(${1 + i})^${n} = ${fmt(P)}`], 2, '$')
  },
  () => {
    const L = pick([5000, 6000, 8000]), n = rint(5, 8), i = pick([0.05, 0.06, 0.07]), k = rint(2, n - 2)
    const Rr = L * i / (1 - Math.pow(1 + i, -n))
    const Bk = Rr * aAngle(n - k, i)
    return make(8, 'easy', `Utang ${fmt(L, 0)} dilunasi dengan ${n} cicilan tahunan sama besar di akhir tahun, bunga efektif ${pct(i, 0)}. Berapa sisa utang tepat setelah cicilan ke-${k}?`, Bk,
      [Rr * aAngle(k, i), L - Rr * k, Bk * (1 + i)],
      'B_k = R·a⌝(n−k) (metode prospektif): nilai sekarang cicilan yang tersisa.',
      [`R = ${fmt(Rr)}`, `B_${k} = ${fmt(Rr)} × a⌝${n - k} = ${fmt(Bk)}`], 2, '$')
  },
  () => {
    const yrs = pick([4, 5, 6]), c = pick([0.04, 0.05, 0.06]), y = pick([0.03, 0.04]), cp = pick([1.03, 1.05, 1.08])
    const F = 1000
    const P = c * F * aAngle(yrs, y) + F / Math.pow(1 + y, yrs)
    const r = (c * F + cp * F) / P - 1
    return make(8, 'medium', `Obligasi ${yrs} tahun, nominal 1.000, kupon ${pct(c, 0)} per tahun, dibeli dengan yield ${pct(y, 0)}. Setelah 1 tahun obligasi ditarik pada ${(cp * 100).toFixed(0)}% par. Berapa return investor selama satu tahun?`, r * 100,
      [(y) * 100, (cp - 1) * 100 + c * 100, ((c * F + F) / P - 1) * 100],
      'Hitung harga beli dengan yield awal, lalu return = (kupon + harga call)/harga − 1.',
      [`P = ${fmt(P)}`, `CF = ${c * F} + ${cp * F} = ${fmt(c * F + cp * F)}`, `r = ${fmt(c * F + cp * F)}/${fmt(P)} − 1 = ${r.toFixed(5)}`], 3, '', '%')
  },
  () => {
    const L = pick([10000, 20000]), jl = pick([0.1, 0.12]), js = pick([0.08, 0.1]), yrs = pick([10, 15])
    const il = jl / 4, is = js / 4, n = yrs * 4
    const Rd = (L * is) / (Math.pow(1 + is, n) - 1)
    const T = 4 * (L * il + Rd)
    return make(8, 'medium', `Pinjaman ${fmt(L, 0)} berbunga nominal ${pct(jl, 0)} (konversi kuartalan), ${yrs} tahun. Sinking fund berbunga nominal ${pct(js, 0)} (konversi kuartalan). Berapa total pembayaran per tahun (bunga + deposit)?`, T,
      [4 * Rd, 4 * L * il, 4 * (L * il + (L * il) / (Math.pow(1 + il, n) - 1))],
      'Total = bunga pinjaman (pada tingkat pinjaman) + deposit sinking fund (pada tingkat sinking fund).',
      [`Bunga per kuartal = ${fmt(L * il)}`, `Deposit = ${L}·${is}/((${1 + is})^${n} − 1) = ${fmt(Rd)}`, `Total per tahun = 4(${fmt(L * il)} + ${fmt(Rd)}) = ${fmt(T)}`], 2, '$')
  },
  () => {
    const L = pick([1000, 2000]), im = pick([0.01, 0.015, 0.02])
    const X = L / (1 / (1 + im) + 2 / Math.pow(1 + im, 2) + 3 / Math.pow(1 + im, 3))
    return make(8, 'medium', `Pinjaman ${fmt(L, 0)} dilunasi dengan 3 pembayaran akhir bulan sebesar X, 2X, dan 3X, bunga ${pct(im, 1)} per bulan. Tentukan X.`, X,
      [L / (1 + 2 + 3), L / (1 / (1 + im) + 1 / Math.pow(1 + im, 2) + 1 / Math.pow(1 + im, 3)) , X * 2],
      'Nilai sekarang semua pembayaran = pinjaman: L = X·v + 2X·v² + 3X·v³.',
      [`v = ${(1 / (1 + im)).toFixed(6)}`, `X = ${L}/(v + 2v² + 3v³) = ${fmt(X)}`], 2, '$')
  },
  () => {
    const d = pick([0.01, 0.015, 0.02]), n = pick([4, 5, 6]), cd = pick([0.08, 0.09, 0.1]), cb = cd - 0.01, i = pick([0.05, 0.06, 0.07])
    const pv = 1000 * (cd - cb) * aAngle(n, i)
    const X = pv * Math.pow(1 + i, n)
    void d
    return make(8, 'medium', `Obligasi lama (kupon ${pct(cb, 0)}) dan baru (kupon ${pct(cd, 0)}) bernominal 1.000, jatuh tempo ${n} tahun lagi, diskonto ${pct(i, 0)}. Berapa bonus X pada jatuh tempo agar nilai ekonomi obligasi lama setara dengan yang baru?`, X,
      [pv, 1000 * (cd - cb) * n, pv * Math.pow(1 + i, n - 1)],
      'Bonus = nilai akumulasi selisih kupon: X = (selisih kupon)·a⌝n·(1+i)^n = selisih · s⌝n.',
      [`Selisih kupon = ${fmt(1000 * (cd - cb), 0)}`, `PV = ${fmt(pv)}`, `X = PV × (1+${i})^${n} = ${fmt(X)}`], 2, '$')
  },
  () => {
    const yrs = pick([6, 8]), c0 = 1000, price = pick([1025, 1040]), y = pick([0.06, 0.08])
    const i = y / 2, n = yrs * 2
    const C = (price - c0 / Math.pow(1 + i, n)) / aAngle(n, i)
    return make(8, 'hard', `Obligasi nominal 1.000 dibeli seharga ${fmt(price, 0)}, dipanggil setelah ${yrs} tahun pada harga 1.000, yield minimum ${pct(y, 0)} nominal (semesteran). Berapa kupon per semester?`, C,
      [(price - c0 / Math.pow(1 + y, yrs)) / aAngle(yrs, y) / 2, (price - c0 / Math.pow(1 + i, n)) / aAngle(2 * n, i), price * i],
      'price = C·a⌝n + 1.000·v^n dengan n = 2 × tahun call; selesaikan untuk C.',
      [`i = ${i}, n = ${n}`, `C = (${price} − 1000/${(1 + i).toFixed(2)}^${n}) / a⌝${n} = ${fmt(C)}`], 2, '$')
  },
  () => {
    const s = [pick([0.04, 0.05]), 0, 0, 0]
    s[1] = s[0] + pick([0.005, 0.0075, 0.01]); s[2] = s[1] + pick([0.0025, 0.005]); s[3] = s[2] + pick([0.0025, 0.005])
    const m = 2, nn = 4
    const f = Math.pow(Math.pow(1 + s[3], nn) / Math.pow(1 + s[1], m), 1 / (nn - m)) - 1
    return make(8, 'hard', `Spot rate: s₁ = ${pct(s[0], 2)}, s₂ = ${pct(s[1], 2)}, s₃ = ${pct(s[2], 2)}, s₄ = ${pct(s[3], 2)}. Hitung forward rate f[2,4].`, f * 100,
      [Math.pow(Math.pow(1 + s[3], 4) / Math.pow(1 + s[1], 2), 1) * 100 - 100, ((s[2] + s[3]) / 2) * 100, (Math.pow(1 + s[3], 4) / Math.pow(1 + s[2], 3) - 1) * 100],
      'f[m,n] = [(1+sₙ)ⁿ/(1+sₘ)ᵐ]^(1/(n−m)) − 1.',
      [`(1+s₄)⁴ = ${Math.pow(1 + s[3], 4).toFixed(6)}`, `(1+s₂)² = ${Math.pow(1 + s[1], 2).toFixed(6)}`, `f[2,4] = (rasio)^(1/2) − 1 = ${f.toFixed(6)}`], 3, '', '%')
  },
]

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */
/** Kunci = id bab yang tetap (lihat CHAPTER_ORDER di materials.ts). */
const BANK: Record<number, Array<() => Question>> = { 0: ch1, 1: ch2, 2: ch3, 3: ch4, 4: ch5, 5: ch6, 6: ch7, 7: ch8, 8: ch9 }

/** Satu soal acak dari bab tertentu dan (opsional) tingkat kesulitan. */
export function generate(chapter: number, difficulty?: Difficulty): Question {
  const gens = BANK[chapter]
  const pool = difficulty ? gens.filter((g) => g().difficulty === difficulty) : gens
  const fn = pick(pool.length ? pool : gens)
  return fn()
}

/** Daftar soal berukuran count; mencampur generator berbeda. */
export function buildSet(opts: { chapters: number[]; difficulty?: Difficulty; count: number }): Question[] {
  const out: Question[] = []
  const gens: Array<() => Question> = []
  for (const c of opts.chapters) {
    for (const g of BANK[c] ?? []) {
      if (!opts.difficulty || g().difficulty === opts.difficulty) gens.push(g)
    }
  }
  if (!gens.length) return out
  let pool = shuffle(gens)
  while (out.length < opts.count) {
    if (!pool.length) pool = shuffle(gens)
    out.push(pool.pop()!())
  }
  return out
}

/** Exam: seimbang antar bab. */
export function buildExam(count: number): Question[] {
  const ids = CHAPTER_IDS.filter((c) => BANK[c])
  const per = Math.ceil(count / ids.length)
  const out: Question[] = []
  for (const c of ids) out.push(...buildSet({ chapters: [c], count: per }))
  return shuffle(out).slice(0, count)
}

/* ------------------------------------------------------------------ */
/* Test My Understanding untuk Formula Explorer                        */
/* ------------------------------------------------------------------ */
export function formulaQuiz(formulaId: string): Question {
  const f = FORMULA_BY_ID.get(formulaId)!
  const sameGroup = ALL_FORMULAS.filter((x) => x.id !== f.id && (x.group === f.group || f.similar.includes(x.id)))
  const sameChapter = ALL_FORMULAS.filter((x) => x.id !== f.id && x.ch === f.ch && !sameGroup.includes(x))
  const wrong = [...shuffle(sameGroup), ...shuffle(sameChapter)].filter((x) => x.pretty !== f.pretty).slice(0, 3)
  const label = (x: typeof f) => `${x.nama}: ${x.pretty}`
  const opts = shuffle([f, ...wrong])
  return {
    id: uid(),
    chapter: f.ch,
    difficulty: 'easy',
    question: `Rumus mana yang digunakan untuk ${f.use}?`,
    options: opts.map(label),
    optionTex: opts.map((x) => x.tex),
    correct: opts.indexOf(f),
    explanation: `${f.nama}. ${f.when}`,
    steps: f.syms.map((s) => `${s.sym} = ${s.desc}`),
  }
}
