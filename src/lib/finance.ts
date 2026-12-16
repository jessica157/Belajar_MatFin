// Mesin hitung matematika aktuaria. Semua fungsi murni (pure) agar mudah diuji.

/** a-angle-n pada bunga i (anuitas akhir, nilai kini per 1). */
export function aAngle(n: number, i: number): number {
  if (i === 0) return n
  return (1 - Math.pow(1 + i, -n)) / i
}

/** s-angle-n pada bunga i (anuitas akhir, nilai akumulasi per 1). */
export function sAngle(n: number, i: number): number {
  if (i === 0) return n
  return (Math.pow(1 + i, n) - 1) / i
}

/** Bunga efektif per periode dari bunga efektif tahunan dan frekuensi m per tahun. */
export function periodRate(effectiveAnnual: number, m: number): number {
  return Math.pow(1 + effectiveAnnual, 1 / m) - 1
}

export interface AnnuityInput {
  /** bunga efektif tahunan (desimal) */
  i: number
  /** jumlah tahun */
  years: number
  /** besar pembayaran per kali bayar */
  payment: number
  /** frekuensi pembayaran per tahun (1 = tahunan, 12 = bulanan, dst.) */
  freq: number
  /** true = annuity-due (awal periode) */
  due: boolean
}

export interface AnnuityResult {
  periods: number
  j: number
  pv: number
  fv: number
}

/**
 * Anuitas umum: bunga efektif tahunan i diubah ke bunga efektif per periode bayar,
 * j = (1+i)^(1/m) - 1, lalu dipakai a-angle / s-angle dengan n = years*m.
 */
export function annuity({ i, years, payment, freq, due }: AnnuityInput): AnnuityResult {
  const j = periodRate(i, freq)
  const n = Math.round(years * freq)
  const adj = due ? 1 + j : 1
  return {
    periods: n,
    j,
    pv: payment * aAngle(n, j) * adj,
    fv: payment * sAngle(n, j) * adj,
  }
}

export interface LoanRow {
  t: number
  opening: number
  payment: number
  interest: number
  principal: number
  closing: number
}

export interface LoanResult {
  payment: number
  totalInterest: number
  totalPaid: number
  schedule: LoanRow[]
}

/** Pinjaman teramortisasi level payment, bunga efektif per periode j, n pembayaran. */
export function amortize(loan: number, j: number, n: number): LoanResult {
  const R = loan / aAngle(n, j)
  const schedule: LoanRow[] = []
  let bal = loan
  for (let t = 1; t <= n; t++) {
    const interest = j * bal
    const principal = R - interest
    const closing = t === n ? 0 : bal - principal
    schedule.push({ t, opening: bal, payment: R, interest, principal, closing })
    bal = closing
  }
  const totalPaid = R * n
  return { payment: R, totalInterest: totalPaid - loan, totalPaid, schedule }
}

/** Saldo prospektif B_t = R * a-angle-(n-t). */
export function balanceProspective(R: number, n: number, t: number, j: number): number {
  return R * aAngle(n - t, j)
}

/** Saldo retrospektif B_t = L(1+j)^t - R * s-angle-t. */
export function balanceRetrospective(L: number, R: number, t: number, j: number): number {
  return L * Math.pow(1 + j, t) - R * sAngle(t, j)
}

export interface SinkingFundResult {
  interestToLender: number
  deposit: number
  total: number
}

export function sinkingFund(L: number, i: number, jFund: number, n: number): SinkingFundResult {
  const interestToLender = i * L
  const deposit = L / sAngle(n, jFund)
  return { interestToLender, deposit, total: interestToLender + deposit }
}

export interface BondInput {
  par: number
  /** nilai tebus C; default = par */
  redemption?: number
  /** kupon tahunan (desimal) */
  couponRate: number
  /** yield: bunga efektif tahunan atau nominal konversi freq kali */
  yield_: number
  yieldType: 'effective' | 'nominal'
  years: number
  freq: number
}

export interface BondResult {
  n: number
  coupon: number
  j: number
  price: number
  classification: 'par' | 'discount' | 'premium'
}

export function bondPrice(b: BondInput): BondResult {
  const C = b.redemption ?? b.par
  const n = Math.round(b.years * b.freq)
  const coupon = (b.par * b.couponRate) / b.freq
  const j = b.yieldType === 'effective' ? periodRate(b.yield_, b.freq) : b.yield_ / b.freq
  const price = coupon * aAngle(n, j) + C * Math.pow(1 + j, -n)
  const eps = 1e-9 * Math.max(1, C)
  const classification = Math.abs(price - C) < eps ? 'par' : price < C ? 'discount' : 'premium'
  return { n, coupon, j, price, classification }
}

export interface DurationResult {
  price: number
  macaulay: number
  modified: number
  convexityMac: number
  convexityMod: number
}

/** Cash flow pada t=1,2,...; discount rate i efektif per periode. */
export function duration(cashflows: number[], i: number): DurationResult {
  const v = 1 / (1 + i)
  let price = 0
  let num = 0
  let num2 = 0
  cashflows.forEach((c, idx) => {
    const t = idx + 1
    const pv = c * Math.pow(v, t)
    price += pv
    num += t * pv
    num2 += t * t * pv
  })
  const macaulay = num / price
  const modified = macaulay / (1 + i)
  const convexityMac = num2 / price
  // Konveksitas standar: P''(i)/P = sum t(t+1) C v^(t+2) / P
  let second = 0
  cashflows.forEach((c, idx) => {
    const t = idx + 1
    second += t * (t + 1) * c * Math.pow(v, t + 2)
  })
  return { price, macaulay, modified, convexityMac, convexityMod: second / price }
}

export const fmt = (x: number, d = 2): string =>
  Number.isFinite(x) ? x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–'
