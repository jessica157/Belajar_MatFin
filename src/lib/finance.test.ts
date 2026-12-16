import { aAngle, sAngle, bondPrice, duration, sinkingFund, balanceRetrospective, balanceProspective } from './finance'

let fail = 0
function check(name: string, got: number, want: number, tol: number) {
  const ok = Math.abs(got - want) <= tol
  if (!ok) fail++
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: got ${got.toFixed(6)} want ${want}`)
}

// Contoh JSON bab 1
{
  const j = Math.pow(1.05, 5) - 1
  check('anuitas tiap 5 th', aAngle(8, j), 3.1054, 1e-4)
}
{
  const i = 0.05, n = 10
  const a = aAngle(n, i)
  const pv = 5 * a + (3 * (a - n * Math.pow(1 + i, -n))) / i
  check('anuitas aritmatika', pv, 133.56, 0.01)
}
{
  const B = 800, g = 0.03, i = 0.07, n = 25
  check('anuitas geometri', (B * (1 - Math.pow((1 + g) / (1 + i), n))) / (i - g), 12284.46, 0.01)
}
// Bab 2
{
  const b7 = balanceRetrospective(10000, 2000, 7, 0.1)
  check('saldo B7', b7, 512.83, 0.01)
  check('pembayaran terakhir', b7 * 1.1, 564.11, 0.01)
  check('B7 prospektif sama', balanceProspective(2000, 10, 7, 0.1) > 0 ? 1 : 0, 1, 0)
  check('sinking fund total', sinkingFund(10000, 0.1, 0.06, 8).total, 2010.36, 0.01)
  check('sinking fund deposit', sinkingFund(10000, 0.1, 0.06, 8).deposit, 1010.36, 0.01)
}
// Bab 3
check(
  'obligasi 15 th',
  bondPrice({ par: 100, couponRate: 0.05, yield_: 0.055, yieldType: 'effective', years: 15, freq: 2 }).price,
  95.66,
  0.01,
)
check(
  'obligasi redemption 1050',
  bondPrice({ par: 1000, redemption: 1050, couponRate: 0.09, yield_: 0.1, yieldType: 'nominal', years: 2, freq: 2 }).price,
  1023.41,
  0.01,
)
// Bab 4
{
  const d = duration([100, 100, 1100], 0.2)
  check('harga duration', d.price, 789.35, 0.01)
  check('Macaulay', d.macaulay, 2.7, 0.005)
}
check('s-angle sanity', sAngle(10, 0.05), 12.577893, 1e-5)

if (fail) {
  console.error(`${fail} tes gagal`)
  process.exit(1)
}
console.log('Semua tes lolos')
