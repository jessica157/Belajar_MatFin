import { useMemo, useRef, useState, type ReactNode } from 'react'
import Timeline from '../components/Timeline'
import { Calculator, GitCommitHorizontal, Landmark, LineChart as LineIcon, Receipt, Timer } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Nav } from '../App'
import { EmptyState, PageHeader, Tag } from '../components/ui'
import { aAngle, amortize, annuity, balanceProspective, balanceRetrospective, bondPrice, duration, fmt, periodRate, sAngle } from '../lib/finance'
import { useProgress } from '../store/progress'

type Tab = 'annuity' | 'loan' | 'bond' | 'duration' | 'timeline'

const TABS: Array<{ id: Tab; label: string; icon: ReactNode }> = [
  { id: 'annuity', label: 'Anuitas', icon: <Landmark size={16} /> },
  { id: 'loan', label: 'Amortisasi', icon: <Receipt size={16} /> },
  { id: 'bond', label: 'Harga Obligasi', icon: <LineIcon size={16} /> },
  { id: 'duration', label: 'Duration', icon: <Timer size={16} /> },
  { id: 'timeline', label: 'Timeline arus kas', icon: <GitCommitHorizontal size={16} /> },
]

/* --- komponen kecil --- */
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="muted mt-1 block text-[11px]">{hint}</span>}
    </label>
  )
}
function Num({ value, onChange, step = 'any', min }: { value: string; onChange: (v: string) => void; step?: string; min?: number }) {
  return <input className="input" type="number" inputMode="decimal" step={step} min={min} value={value} onChange={(e) => onChange(e.target.value)} />
}
function Result({ label, value, tone = 'primary' }: { label: string; value: ReactNode; tone?: 'primary' | 'accent' | 'success' }) {
  const bg = { primary: 'bg-primary/10', accent: 'bg-accent/30', success: 'bg-success/25' }[tone]
  return (
    <div className={`rounded-2xl p-4 ${bg}`}>
      <div className="muted text-[11px] font-semibold uppercase tracking-wide">{label}</div>
      <div className="math mt-0.5 break-words font-display text-xl font-bold sm:text-2xl">{value}</div>
    </div>
  )
}
const num = (s: string) => (s.trim() === '' ? NaN : Number(s))

const tick = { fontSize: 11, fill: '#8b86a8' }

/* ------------------------------------------------------------------ */
function AnnuityCalc({ touch }: { touch: () => void }) {
  const [rate, setRate] = useState('6')
  const [rateType, setRateType] = useState<'eff' | 'nom'>('eff')
  const [years, setYears] = useState('10')
  const [pay, setPay] = useState('1000')
  const [freq, setFreq] = useState('12')
  const [due, setDue] = useState(false)
  const set = (fn: (v: string) => void) => (v: string) => { touch(); fn(v) }

  const r = num(rate) / 100, y = num(years), p = num(pay), m = Math.round(num(freq))
  const valid = [r, y, p, m].every(Number.isFinite) && y > 0 && m >= 1 && r > -1
  const out = useMemo(() => {
    if (!valid) return null
    const iEff = rateType === 'eff' ? r : Math.pow(1 + r / m, m) - 1
    return { iEff, res: annuity({ i: iEff, years: y, payment: p, freq: m, due }) }
  }, [valid, r, y, p, m, due, rateType])

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="card space-y-3 lg:col-span-2">
        <h3 className="font-display text-lg font-bold">Input</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Suku bunga (%)"><Num value={rate} onChange={set(setRate)} /></Field>
          <Field label="Jenis bunga">
            <select className="input" value={rateType} onChange={(e) => { touch(); setRateType(e.target.value as 'eff' | 'nom') }}>
              <option value="eff">Efektif tahunan</option>
              <option value="nom">Nominal (konversi per frekuensi)</option>
            </select>
          </Field>
          <Field label="Jangka waktu (tahun)"><Num value={years} onChange={set(setYears)} min={0} /></Field>
          <Field label="Pembayaran per kali"><Num value={pay} onChange={set(setPay)} /></Field>
          <Field label="Frekuensi per tahun">
            <select className="input" value={freq} onChange={(e) => { touch(); setFreq(e.target.value) }}>
              {[[1, 'Tahunan (1)'], [2, 'Semesteran (2)'], [4, 'Triwulanan (4)'], [12, 'Bulanan (12)'], [52, 'Mingguan (52)']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Waktu pembayaran">
            <select className="input" value={due ? 'due' : 'imm'} onChange={(e) => { touch(); setDue(e.target.value === 'due') }}>
              <option value="imm">Akhir periode (immediate)</option>
              <option value="due">Awal periode (due)</option>
            </select>
          </Field>
        </div>
      </div>
      <div className="space-y-4 lg:col-span-3">
        {!out ? (
          <EmptyState title="Input belum lengkap" text="Isi semua kolom dengan angka yang valid (jangka waktu > 0)." />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Result label="Present Value" value={fmt(out.res.pv)} />
              <Result label="Future Value" value={fmt(out.res.fv)} tone="success" />
            </div>
            <div className="card text-sm">
              <h3 className="mb-2 font-display text-base font-bold">Langkah perhitungan</h3>
              <ol className="math list-decimal space-y-1.5 pl-5">
                {rateType === 'nom' && <li>i efektif tahunan = (1 + {fmt(r, 4)}/{m})^{m} − 1 = {fmt(out.iEff, 6)}</li>}
                <li>Bunga per periode bayar: j = (1+i)^(1/m) − 1 = {out.res.j.toFixed(8)}</li>
                <li>Jumlah pembayaran: n = {fmt(y, 2)} × {m} = {out.res.periods}{Math.abs(y * m - out.res.periods) > 1e-9 ? ' (dibulatkan)' : ''}</li>
                <li>{due ? 'ä⌝n = (1+j)·a⌝n' : 'a⌝n = (1−v^n)/j'} → faktor PV = {fmt(aAngle(out.res.periods, out.res.j) * (due ? 1 + out.res.j : 1), 6)}</li>
                <li>PV = {fmt(p)} × faktor = <b>{fmt(out.res.pv)}</b></li>
                <li>FV = {fmt(p)} × {fmt(sAngle(out.res.periods, out.res.j) * (due ? 1 + out.res.j : 1), 6)} = <b>{fmt(out.res.fv)}</b></li>
              </ol>
              <div className="mt-3 flex flex-wrap gap-2"><Tag>Total dibayar {fmt(p * out.res.periods)}</Tag><Tag tone="accent">Bunga yang diperoleh (FV − total) {fmt(out.res.fv - p * out.res.periods)}</Tag></div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
function LoanCalc({ touch }: { touch: () => void }) {
  const [loan, setLoan] = useState('100000')
  const [rate, setRate] = useState('12')
  const [rateType, setRateType] = useState<'nom' | 'eff'>('nom')
  const [years, setYears] = useState('5')
  const [freq, setFreq] = useState('12')
  const [tBal, setTBal] = useState('')
  const [all, setAll] = useState(false)
  const set = (fn: (v: string) => void) => (v: string) => { touch(); fn(v) }

  const L = num(loan), r = num(rate) / 100, y = num(years), m = Math.round(num(freq))
  const n = Math.round(y * m)
  const valid = [L, r, y, m].every(Number.isFinite) && L > 0 && y > 0 && m >= 1 && n >= 1 && n <= 600 && r > -1
  const out = useMemo(() => {
    if (!valid) return null
    const j = rateType === 'nom' ? r / m : periodRate(r, m)
    return { j, ...amortize(L, j, n) }
  }, [valid, L, r, m, n, rateType])

  const t = Math.min(n, Math.max(0, Math.round(num(tBal === '' ? String(Math.floor(n / 2)) : tBal))))

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card space-y-3 lg:col-span-2">
          <h3 className="font-display text-lg font-bold">Input</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Besar pinjaman"><Num value={loan} onChange={set(setLoan)} min={0} /></Field>
            <Field label="Suku bunga (% / tahun)"><Num value={rate} onChange={set(setRate)} /></Field>
            <Field label="Jenis bunga">
              <select className="input" value={rateType} onChange={(e) => { touch(); setRateType(e.target.value as 'nom' | 'eff') }}>
                <option value="nom">Nominal (j = i/m)</option>
                <option value="eff">Efektif tahunan</option>
              </select>
            </Field>
            <Field label="Tenor (tahun)"><Num value={years} onChange={set(setYears)} min={0} /></Field>
            <Field label="Frekuensi cicilan">
              <select className="input" value={freq} onChange={(e) => { touch(); setFreq(e.target.value) }}>
                {[[1, 'Tahunan'], [2, 'Semesteran'], [4, 'Triwulanan'], [12, 'Bulanan']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Saldo setelah pembayaran ke-" hint={`Maks. ${n || '–'}`}><Num value={tBal === '' ? String(Math.floor((n || 0) / 2)) : tBal} onChange={set(setTBal)} min={0} step="1" /></Field>
          </div>
        </div>
        <div className="space-y-4 lg:col-span-3">
          {!out ? (
            <EmptyState title="Input belum valid" text="Pastikan pinjaman > 0, tenor > 0, dan jumlah cicilan antara 1 dan 600." />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Result label="Cicilan per periode (R)" value={fmt(out.payment)} />
                <Result label="Total bunga" value={fmt(out.totalInterest)} tone="accent" />
                <Result label="Total pembayaran" value={fmt(out.totalPaid)} />
                <Result label={`Outstanding balance setelah pembayaran ke-${t}`} value={fmt(t === 0 ? L : out.schedule[t - 1].closing)} tone="success" />
              </div>
              <div className="card text-sm">
                <div className="math space-y-1">
                  <div>j = {out.j.toFixed(8)} per periode, n = {n}</div>
                  <div>R = L / a⌝n = {fmt(L)} / {fmt(aAngle(n, out.j), 6)} = <b>{fmt(out.payment)}</b></div>
                  <div>B_{t} prospektif = R·a⌝({n}−{t}) = {fmt(balanceProspective(out.payment, n, t, out.j))}</div>
                  <div>B_{t} retrospektif = L(1+j)^{t} − R·s⌝{t} = {fmt(balanceRetrospective(L, out.payment, t, out.j))}</div>
                </div>
                <p className="muted mt-2 text-xs">Kedua metode menghasilkan nilai yang sama (selisih hanya galat pembulatan).</p>
              </div>
            </>
          )}
        </div>
      </div>

      {out && (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="card">
              <h3 className="mb-2 font-display text-base font-bold">Bunga vs pokok per periode</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={out.schedule} margin={{ left: -10, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="t" tick={tick} />
                    <YAxis tick={tick} tickFormatter={(v) => fmt(Number(v), 0)} />
                    <Tooltip formatter={(v) => fmt(Number(v))} labelFormatter={(l) => `Pembayaran ke-${l}`} />
                    <Area type="monotone" dataKey="interest" name="Bunga" stackId="1" stroke="#FFB255" fill="#FFCA80" />
                    <Area type="monotone" dataKey="principal" name="Pokok" stackId="1" stroke="#7566C8" fill="#A99BEF" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card">
              <h3 className="mb-2 font-display text-base font-bold">Outstanding loan balance</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={[{ t: 0, closing: L }, ...out.schedule.map((x) => ({ t: x.t, closing: x.closing }))]} margin={{ left: -10, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="t" tick={tick} />
                    <YAxis tick={tick} tickFormatter={(v) => fmt(Number(v), 0)} />
                    <Tooltip formatter={(v) => fmt(Number(v))} labelFormatter={(l) => `Setelah pembayaran ke-${l}`} />
                    <Area type="monotone" dataKey="closing" name="Saldo" stroke="#5fb585" fill="#8CC9A5" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Amortization schedule</h3>
              {out.schedule.length > 12 && <button type="button" className="btn-soft !py-1.5 !text-xs" onClick={() => setAll((v) => !v)}>{all ? 'Ringkas (12 baris)' : `Tampilkan semua (${out.schedule.length})`}</button>}
            </div>
            <div className="max-h-96 overflow-auto rounded-xl border border-primary/10 dark:border-white/10">
              <table className="math w-full min-w-[560px] text-right text-sm">
                <thead className="sticky top-0 bg-primary/10 text-xs uppercase tracking-wide backdrop-blur dark:bg-[#2b2745]">
                  <tr>{['t', 'Saldo awal', 'Cicilan', 'Bunga', 'Pokok', 'Saldo akhir'].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {(all ? out.schedule : out.schedule.slice(0, 12)).map((r) => (
                    <tr key={r.t} className={`border-t border-primary/5 ${r.t === t ? 'bg-accent/25' : ''}`}>
                      <td className="px-3 py-1.5 text-center font-semibold">{r.t}</td>
                      <td className="px-3 py-1.5">{fmt(r.opening)}</td>
                      <td className="px-3 py-1.5">{fmt(r.payment)}</td>
                      <td className="px-3 py-1.5">{fmt(r.interest)}</td>
                      <td className="px-3 py-1.5">{fmt(r.principal)}</td>
                      <td className="px-3 py-1.5">{fmt(r.closing)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
function BondCalc({ touch }: { touch: () => void }) {
  const [par, setPar] = useState('1000')
  const [red, setRed] = useState('')
  const [cpn, setCpn] = useState('6')
  const [yld, setYld] = useState('8')
  const [yType, setYType] = useState<'nominal' | 'effective'>('nominal')
  const [years, setYears] = useState('10')
  const [freq, setFreq] = useState('2')
  const set = (fn: (v: string) => void) => (v: string) => { touch(); fn(v) }

  const F = num(par), c = num(cpn) / 100, y = num(yld) / 100, T = num(years), m = Math.round(num(freq))
  const C = red.trim() === '' ? F : num(red)
  const valid = [F, c, y, T, m, C].every(Number.isFinite) && F > 0 && C > 0 && T > 0 && m >= 1 && y > -1 && Math.round(T * m) >= 1
  const out = useMemo(() => (valid ? bondPrice({ par: F, redemption: C, couponRate: c, yield_: y, yieldType: yType, years: T, freq: m }) : null), [valid, F, C, c, y, yType, T, m])
  const curve = useMemo(() => {
    if (!valid) return []
    return Array.from({ length: 29 }, (_, k) => {
      const yy = 0.01 + k * 0.005
      return { y: +(yy * 100).toFixed(1), price: bondPrice({ par: F, redemption: C, couponRate: c, yield_: yy, yieldType: yType, years: T, freq: m }).price }
    })
  }, [valid, F, C, c, yType, T, m])

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="card space-y-3 lg:col-span-2">
        <h3 className="font-display text-lg font-bold">Input</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Par value (F)"><Num value={par} onChange={set(setPar)} min={0} /></Field>
          <Field label="Nilai tebus (C)" hint="Kosongkan = sama dengan par"><Num value={red} onChange={set(setRed)} min={0} /></Field>
          <Field label="Coupon rate (% / tahun)"><Num value={cpn} onChange={set(setCpn)} /></Field>
          <Field label="Yield (%)"><Num value={yld} onChange={set(setYld)} /></Field>
          <Field label="Jenis yield">
            <select className="input" value={yType} onChange={(e) => { touch(); setYType(e.target.value as 'nominal' | 'effective') }}>
              <option value="nominal">Nominal (j = i/m)</option>
              <option value="effective">Efektif tahunan</option>
            </select>
          </Field>
          <Field label="Maturity (tahun)"><Num value={years} onChange={set(setYears)} min={0} /></Field>
          <Field label="Frekuensi kupon / tahun">
            <select className="input" value={freq} onChange={(e) => { touch(); setFreq(e.target.value) }}>
              {[[1, 'Tahunan'], [2, 'Semesteran'], [4, 'Triwulanan'], [12, 'Bulanan']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        </div>
      </div>
      <div className="space-y-4 lg:col-span-3">
        {!out ? (
          <EmptyState title="Input belum valid" text="Isi par value, coupon, yield, maturity, dan frekuensi dengan angka valid." />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Result label="Harga obligasi" value={fmt(out.price)} />
              <Result label="Klasifikasi" tone={out.classification === 'par' ? 'primary' : out.classification === 'discount' ? 'accent' : 'success'} value={out.classification === 'par' ? 'At par' : out.classification === 'discount' ? 'Discount' : 'Premium'} />
            </div>
            <div className="card text-sm">
              <h3 className="mb-2 font-display text-base font-bold">Langkah perhitungan</h3>
              <ol className="math list-decimal space-y-1.5 pl-5">
                <li>Kupon per periode = F × r/m = {fmt(F)} × {fmt(c, 4)}/{m} = {fmt(out.coupon)}</li>
                <li>n = {fmt(T, 2)} × {m} = {out.n}</li>
                <li>j = {yType === 'nominal' ? `i^(m)/m = ${fmt(y, 4)}/${m}` : `(1+i)^(1/m) − 1 dengan i = ${fmt(y, 4)}`} = {out.j.toFixed(8)}</li>
                <li>P = {fmt(out.coupon)}·a⌝{out.n} + {fmt(C)}·v^{out.n} = <b>{fmt(out.price)}</b></li>
                <li>P {out.price < C - 1e-9 ? '<' : out.price > C + 1e-9 ? '>' : '='} C ({fmt(C)}) → {out.classification}</li>
              </ol>
            </div>
            <div className="card">
              <h3 className="mb-2 font-display text-base font-bold">Harga vs yield</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={curve} margin={{ left: -10, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="y" tick={tick} unit="%" />
                    <YAxis tick={tick} tickFormatter={(v) => fmt(Number(v), 0)} domain={['auto', 'auto']} />
                    <Tooltip formatter={(v) => fmt(Number(v))} labelFormatter={(l) => `Yield ${l}%`} />
                    <Line type="monotone" dataKey="price" name="Harga" stroke="#7566C8" strokeWidth={2.5} dot={false} />
                    {curve.length > 0 && y * 100 >= 1 && y * 100 <= 15 && <ReferenceDot x={Math.round(y * 200) / 2} y={undefined as unknown as number} r={0} />}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="muted text-xs">Harga turun saat yield naik. Kurva melengkung (convex), inilah dasar konsep convexity.</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
function DurationCalc({ touch }: { touch: () => void }) {
  const [cfText, setCfText] = useState('100, 100, 1100')
  const [rate, setRate] = useState('20')
  const [dShift, setDShift] = useState('1')
  const set = (fn: (v: string) => void) => (v: string) => { touch(); fn(v) }

  const cfs = cfText.split(/[\s,;]+/).filter(Boolean).map(Number)
  const i = num(rate) / 100
  const shift = num(dShift) / 100
  const valid = cfs.length > 0 && cfs.length <= 200 && cfs.every(Number.isFinite) && Number.isFinite(i) && i > -1 && cfs.some((x) => x > 0)
  const d = useMemo(() => (valid ? duration(cfs, i) : null), [valid, cfText, i]) // eslint-disable-line react-hooks/exhaustive-deps
  const exact = d && Number.isFinite(shift) ? duration(cfs, i + shift).price / d.price - 1 : NaN

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="card space-y-3 lg:col-span-2">
        <h3 className="font-display text-lg font-bold">Input</h3>
        <Field label="Arus kas pada t = 1, 2, 3, …" hint="Pisahkan dengan koma / spasi. Gunakan 0 untuk periode tanpa arus kas.">
          <textarea className="input min-h-[92px] font-mono" value={cfText} onChange={(e) => { touch(); setCfText(e.target.value) }} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Discount rate / yield (%)"><Num value={rate} onChange={set(setRate)} /></Field>
          <Field label="Perubahan yield Δi (%)"><Num value={dShift} onChange={set(setDShift)} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          {[['Kupon 3 tahun', '100, 100, 1100'], ['Zero coupon 5 th', '0, 0, 0, 0, 1000'], ['Kupon 5 tahun', '50, 50, 50, 50, 1050']].map(([l, v]) => (
            <button key={l} type="button" className="chip" onClick={() => { touch(); setCfText(v) }}>{l}</button>
          ))}
        </div>
      </div>
      <div className="space-y-4 lg:col-span-3">
        {!d ? (
          <EmptyState title="Arus kas belum valid" text="Masukkan angka dipisah koma, minimal satu arus kas positif, dan discount rate > −100%." />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Result label="Macaulay Duration" value={`${fmt(d.macaulay, 4)} periode`} />
              <Result label="Modified Duration" value={fmt(d.modified, 4)} tone="success" />
              <Result label="Macaulay Convexity" value={fmt(d.convexityMac, 4)} tone="accent" />
              <Result label="Modified Convexity" value={fmt(d.convexityMod, 4)} tone="accent" />
            </div>
            <div className="card">
              <div className="muted mb-2 text-xs">Harga / PV arus kas: <b className="math text-ink dark:text-white">{fmt(d.price, 4)}</b></div>
              <div className="overflow-x-auto rounded-xl border border-primary/10 dark:border-white/10">
                <table className="math w-full min-w-[420px] text-right text-sm">
                  <thead className="bg-primary/10 text-xs uppercase dark:bg-[#2b2745]">
                    <tr>{['t', 'C_t', 'PV = C_t·v^t', 'Bobot', 't·PV'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {cfs.map((c, k) => {
                      const pv = c * Math.pow(1 / (1 + i), k + 1)
                      return (
                        <tr key={k} className="border-t border-primary/5">
                          <td className="px-3 py-1.5 text-center">{k + 1}</td>
                          <td className="px-3 py-1.5">{fmt(c)}</td>
                          <td className="px-3 py-1.5">{fmt(pv, 4)}</td>
                          <td className="px-3 py-1.5">{fmt(pv / d.price, 4)}</td>
                          <td className="px-3 py-1.5">{fmt(pv * (k + 1), 4)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="muted mt-2 text-xs">D_mac = Σ t·C_t·v^t / P · D_mod = D_mac/(1+i) · C_mac = Σ t²·C_t·v^t / P · C_mod = P″(i)/P (konveksitas standar, rumus tambahan di luar rangkuman).</p>
            </div>
            {Number.isFinite(shift) && (
              <div className="card text-sm">
                <h3 className="mb-2 font-display text-base font-bold">Perkiraan perubahan harga untuk Δi = {fmt(shift * 100, 2)}%</h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="rounded-xl bg-primary/10 p-3"><div className="muted text-[11px] font-semibold uppercase">Duration saja</div><div className="math font-bold">{fmt(-d.modified * shift * 100, 4)}%</div></div>
                  <div className="rounded-xl bg-accent/25 p-3"><div className="muted text-[11px] font-semibold uppercase">Duration + convexity</div><div className="math font-bold">{fmt((-d.modified * shift + 0.5 * d.convexityMod * shift * shift) * 100, 4)}%</div></div>
                  <div className="rounded-xl bg-success/25 p-3"><div className="muted text-[11px] font-semibold uppercase">Perubahan eksak</div><div className="math font-bold">{fmt(exact * 100, 4)}%</div></div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
export default function CalculatorPage({ initial }: { initial?: Nav['params'] }) {
  const { useCalc } = useProgress()
  const [tab, setTab] = useState<Tab>((initial?.tab as Tab) ?? 'annuity')
  const touched = useRef<Set<Tab>>(new Set())
  const touch = (t: Tab) => () => {
    if (!touched.current.has(t)) {
      touched.current.add(t)
      useCalc()
    }
  }

  return (
    <div>
      <PageHeader icon={<Calculator size={22} />} title="Interactive Calculator" subtitle="Hasil diperbarui otomatis saat input berubah. Semua rumus sesuai materi." />
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={`chip !px-4 !py-2 !text-sm ${tab === t.id ? 'chip-active' : ''}`} onClick={() => setTab(t.id)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>
      <div key={tab} className="animate-fadeUp">
        {tab === 'annuity' && <AnnuityCalc touch={touch('annuity')} />}
        {tab === 'loan' && <LoanCalc touch={touch('loan')} />}
        {tab === 'bond' && <BondCalc touch={touch('bond')} />}
        {tab === 'duration' && <DurationCalc touch={touch('duration')} />}
        {tab === 'timeline' && <Timeline touch={touch('timeline')} />}
      </div>
    </div>
  )
}
