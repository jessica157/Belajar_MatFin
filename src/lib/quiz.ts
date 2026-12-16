import { aAngle, sAngle, amortize, balanceProspective, balanceRetrospective, bondPrice, duration, fmt, periodRate, sinkingFund } from './finance'
import { ALL_FORMULAS, FORMULA_BY_ID } from '../data/materials'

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
/* API                                                                 */
/* ------------------------------------------------------------------ */
const BANK: Array<Array<() => Question>> = [ch1, ch2, ch3, ch4]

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
    for (const g of BANK[c]) {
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
  const per = Math.ceil(count / 4)
  const out: Question[] = []
  for (let c = 0; c < 4; c++) out.push(...buildSet({ chapters: [c], count: per }))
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
    correct: opts.indexOf(f),
    explanation: `${f.nama}. ${f.when}`,
    steps: f.syms.map((s) => `${s.sym} = ${s.desc}`),
  }
}
