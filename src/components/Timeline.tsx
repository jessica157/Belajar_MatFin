import { useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { aAngle, bondPrice, fmt } from '../lib/finance'
import { Tex } from './Tex'
import { EmptyState, Tag } from './ui'

type Preset = 'immediate' | 'due' | 'arith' | 'geo' | 'bond' | 'custom'

const PRESETS: Array<{ id: Preset; label: string; hint: string }> = [
  { id: 'immediate', label: 'Anuitas akhir', hint: 'Pembayaran tetap di akhir periode (t = 1…n)' },
  { id: 'due', label: 'Anuitas awal', hint: 'Pembayaran tetap di awal periode (t = 0…n−1)' },
  { id: 'arith', label: 'Aritmatika', hint: 'P, P+Q, P+2Q, … di akhir periode' },
  { id: 'geo', label: 'Geometri', hint: 'B, B(1+g), B(1+g)², … di akhir periode' },
  { id: 'bond', label: 'Obligasi', hint: 'Kupon tiap periode + nilai tebus di akhir' },
  { id: 'custom', label: 'Kustom', hint: 'Isi sendiri arus kas tiap waktu' },
]

interface CF {
  t: number
  amount: number
}

const num = (s: string, d = 0) => {
  const v = Number(s)
  return s.trim() !== '' && Number.isFinite(v) ? v : d
}

export default function Timeline({ touch }: { touch: () => void }) {
  const [preset, setPreset] = useState<Preset>('immediate')
  const [rate, setRate] = useState('6')
  const [n, setN] = useState('8')
  const [p1, setP1] = useState('100') // P / B / kupon dasar
  const [q, setQ] = useState('20') // Q (aritmatika)
  const [g, setG] = useState('3') // g (geometri), %
  const [face, setFace] = useState('1000')
  const [cpn, setCpn] = useState('5') // kupon per periode, %
  const [edits, setEdits] = useState<Record<number, number>>({}) // override per t
  const [customText, setCustomText] = useState('0:-500, 1:100, 2:100, 3:100, 4:100, 5:400')
  const [s, setS] = useState(0) // titik penilaian
  const [sel, setSel] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)

  const i = num(rate) / 100
  const N = Math.max(1, Math.min(60, Math.round(num(n, 1))))
  const valid = i > -1 && Number.isFinite(i)

  /** Arus kas dasar dari preset (sebelum diedit manual). */
  const base: CF[] = useMemo(() => {
    const P = num(p1), Q = num(q), gg = num(g) / 100
    const out: CF[] = []
    switch (preset) {
      case 'immediate':
        for (let t = 1; t <= N; t++) out.push({ t, amount: P })
        break
      case 'due':
        for (let t = 0; t < N; t++) out.push({ t, amount: P })
        break
      case 'arith':
        for (let t = 1; t <= N; t++) out.push({ t, amount: P + (t - 1) * Q })
        break
      case 'geo':
        for (let t = 1; t <= N; t++) out.push({ t, amount: P * Math.pow(1 + gg, t - 1) })
        break
      case 'bond': {
        const F = num(face)
        for (let t = 1; t <= N; t++) out.push({ t, amount: (F * num(cpn)) / 100 + (t === N ? F : 0) })
        break
      }
      case 'custom':
        customText.split(/[,;\n]+/).forEach((tok) => {
          const [a, b] = tok.split(':')
          const t = Math.round(Number(a)), amount = Number(b)
          if (a !== undefined && b !== undefined && Number.isFinite(t) && Number.isFinite(amount) && t >= 0 && t <= 60) out.push({ t, amount })
        })
        break
    }
    return out.sort((x, y) => x.t - y.t)
  }, [preset, N, p1, q, g, face, cpn, customText])

  const flows: CF[] = useMemo(() => base.map((c) => ({ t: c.t, amount: edits[c.t] ?? c.amount })), [base, edits])
  const edited = Object.keys(edits).length > 0
  const maxT = Math.max(N, ...flows.map((c) => c.t))
  const sPos = Math.min(Math.max(s, 0), maxT)

  const rows = flows.map((c) => {
    const factor = Math.pow(1 + i, sPos - c.t)
    return { ...c, factor, value: c.amount * factor }
  })
  const total = rows.reduce((a, r) => a + r.value, 0)
  const pv0 = flows.reduce((a, c) => a + c.amount * Math.pow(1 + i, -c.t), 0)

  /** Nilai menurut rumus penutup (hanya jika arus kas belum diedit manual). */
  const closed = useMemo(() => {
    if (edited || !valid) return null
    const P = num(p1), Q = num(q), gg = num(g) / 100
    switch (preset) {
      case 'immediate': return { label: 'P·a⌝n', tex: `P\\,a_{\\overline{n}|}`, v: P * aAngle(N, i) }
      case 'due': return { label: 'P·ä⌝n', tex: `P\\,\\ddot{a}_{\\overline{n}|}`, v: P * aAngle(N, i) * (1 + i) }
      case 'arith': {
        const a = aAngle(N, i), vn = Math.pow(1 + i, -N)
        return { label: 'P·a⌝n + Q·(a⌝n − n·vⁿ)/i', tex: `P\\,a_{\\overline{n}|} + Q\\,\\dfrac{a_{\\overline{n}|}-n\\,v^{n}}{i}`, v: i === 0 ? NaN : P * a + (Q * (a - N * vn)) / i }
      }
      case 'geo':
        if (Math.abs(i - gg) < 1e-12) return { label: 'n·B/(1+i)', tex: `\\dfrac{nB}{1+i}`, v: (N * P) / (1 + i) }
        return { label: 'B·[1 − ((1+g)/(1+i))ⁿ]/(i − g)', tex: `B\\,\\dfrac{1-\\left(\\frac{1+g}{1+i}\\right)^{n}}{i-g}`, v: (P * (1 - Math.pow((1 + gg) / (1 + i), N))) / (i - gg) }
      case 'bond': {
        const F = num(face)
        const price = bondPrice({ par: F, couponRate: (num(cpn) / 100), yield_: i, yieldType: 'nominal', years: N, freq: 1 }).price
        return { label: 'F·r·a⌝n + C·vⁿ', tex: `F r\\,a_{\\overline{n}|j} + C\\,v^{n}`, v: price }
      }
      default: return null
    }
  }, [preset, edited, valid, p1, q, g, face, cpn, N, i])

  /* ---------------- geometri SVG ---------------- */
  const stepX = Math.max(46, Math.min(80, 760 / (maxT + 1)))
  const padL = 36, padR = 30
  const W = padL + padR + stepX * maxT
  const H = 260
  const axisY = 140
  const maxAbs = Math.max(1e-9, ...rows.map((r) => Math.max(Math.abs(r.amount), Math.abs(r.value))))
  const scale = 95 / maxAbs
  const xOf = (t: number) => padL + t * stepX
  const tickEvery = maxT > 30 ? 5 : maxT > 16 ? 2 : 1

  const setFromClientX = (clientX: number) => {
    const el = svgRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = ((clientX - r.left) / r.width) * W
    const t = Math.round((x - padL) / stepX)
    setS(Math.min(maxT, Math.max(0, t)))
  }

  const changePreset = (p: Preset) => {
    touch()
    setPreset(p)
    setEdits({})
    setSel(null)
  }
  const setEdit = (t: number, v: string) => {
    touch()
    const val = Number(v)
    setEdits((e) => ({ ...e, [t]: Number.isFinite(val) ? val : 0 }))
  }

  const f = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    touch()
    setter(e.target.value)
    setEdits({})
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className={`chip ${preset === p.id ? 'chip-active' : ''}`} onClick={() => changePreset(p.id)} title={p.hint}>
            {p.label}
          </button>
        ))}
      </div>
      <p className="muted -mt-2 text-xs">{PRESETS.find((p) => p.id === preset)!.hint}</p>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Input */}
        <div className="card space-y-3 lg:col-span-2">
          <h3 className="font-display text-lg font-bold">Parameter</h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="label">Bunga i per periode (%)</span><input className="input" type="number" step="any" value={rate} onChange={f(setRate)} /></label>
            {preset !== 'custom' && <label className="block"><span className="label">Jumlah periode n</span><input className="input" type="number" min={1} max={60} step={1} value={n} onChange={f(setN)} /></label>}
            {(preset === 'immediate' || preset === 'due') && <label className="block"><span className="label">Pembayaran</span><input className="input" type="number" step="any" value={p1} onChange={f(setP1)} /></label>}
            {preset === 'arith' && (
              <>
                <label className="block"><span className="label">P (pembayaran pertama)</span><input className="input" type="number" step="any" value={p1} onChange={f(setP1)} /></label>
                <label className="block"><span className="label">Q (selisih)</span><input className="input" type="number" step="any" value={q} onChange={f(setQ)} /></label>
              </>
            )}
            {preset === 'geo' && (
              <>
                <label className="block"><span className="label">B (pembayaran pertama)</span><input className="input" type="number" step="any" value={p1} onChange={f(setP1)} /></label>
                <label className="block"><span className="label">g, pertumbuhan (%)</span><input className="input" type="number" step="any" value={g} onChange={f(setG)} /></label>
              </>
            )}
            {preset === 'bond' && (
              <>
                <label className="block"><span className="label">Par = nilai tebus</span><input className="input" type="number" step="any" value={face} onChange={f(setFace)} /></label>
                <label className="block"><span className="label">Kupon per periode (%)</span><input className="input" type="number" step="any" value={cpn} onChange={f(setCpn)} /></label>
              </>
            )}
          </div>
          {preset === 'custom' && (
            <label className="block">
              <span className="label">Arus kas (waktu:jumlah, pisah koma)</span>
              <textarea className="input min-h-[84px] font-mono" value={customText} onChange={(e) => { touch(); setCustomText(e.target.value); setEdits({}) }} />
              <span className="muted mt-1 block text-[11px]">Contoh “0:-500, 1:100” = keluar 500 di t=0, terima 100 di t=1.</span>
            </label>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="label !mb-0">Titik penilaian (t = {sPos})</span>
              <span className="muted text-xs">{sPos === 0 ? 'Present value' : sPos === maxT ? 'Future value' : 'Nilai di waktu tengah'}</span>
            </div>
            <input type="range" min={0} max={maxT} step={1} value={sPos} onChange={(e) => { touch(); setS(Number(e.target.value)) }} className="w-full accent-primary" aria-label="Titik penilaian" />
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn-soft !py-1.5 !text-xs" onClick={() => setS(0)}>PV (t=0)</button>
              <button type="button" className="btn-soft !py-1.5 !text-xs" onClick={() => setS(maxT)}>FV (t={maxT})</button>
              {edited && <button type="button" className="btn-ghost !py-1.5 !text-xs" onClick={() => setEdits({})}><RotateCcw size={13} /> Reset edit</button>}
            </div>
          </div>
        </div>

        {/* Hasil */}
        <div className="space-y-4 lg:col-span-3">
          {!valid || flows.length === 0 ? (
            <EmptyState title="Arus kas belum valid" text="Periksa bunga dan parameter, atau isi arus kas kustom dengan format waktu:jumlah." />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-primary/10 p-4">
                  <div className="muted text-[11px] font-semibold uppercase tracking-wide">Nilai total di t = {sPos}</div>
                  <div className="math font-display text-2xl font-bold">{fmt(total)}</div>
                </div>
                <div className="rounded-2xl bg-success/25 p-4">
                  <div className="muted text-[11px] font-semibold uppercase tracking-wide">Present value (t = 0)</div>
                  <div className="math font-display text-2xl font-bold">{fmt(pv0)}</div>
                </div>
              </div>
              {closed && Number.isFinite(closed.v) && (
                <div className="card flex flex-wrap items-center gap-3 text-sm">
                  <Tag tone="success">Cek rumus</Tag>
                  <Tex tex={closed.tex} />
                  <span>= <b className="math">{fmt(closed.v)}</b></span>
                  <span className={Math.abs(closed.v - pv0) < 1e-6 * Math.max(1, Math.abs(pv0)) ? 'font-semibold text-[#4e9b6f]' : 'font-semibold text-red-500'}>
                    {Math.abs(closed.v - pv0) < 1e-6 * Math.max(1, Math.abs(pv0)) ? '✓ sama dengan jumlah PV tiap arus kas' : '≠ jumlah PV tiap arus kas'}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {valid && flows.length > 0 && (
        <>
          <div className="card">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold">Timeline arus kas</h3>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm bg-primary" /> Arus kas</span>
                <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm bg-accent" /> Nilainya di t = {sPos}</span>
              </div>
            </div>
            <p className="muted mb-2 text-xs">Klik atau geser di garis waktu untuk memindahkan titik penilaian. Klik sebuah batang untuk mengedit jumlahnya.</p>
            <div className="overflow-x-auto rounded-xl border border-primary/10 dark:border-white/10">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${W} ${H}`}
                width={W}
                height={H}
                className="block touch-pan-x select-none"
                style={{ minWidth: Math.min(W, 640), width: '100%', maxWidth: W * 1.4 }}
                role="img"
                aria-label="Timeline arus kas"
                onPointerDown={(e) => { dragging.current = true; ;(e.target as Element).setPointerCapture?.(e.pointerId); setFromClientX(e.clientX) }}
                onPointerMove={(e) => { if (dragging.current) setFromClientX(e.clientX) }}
                onPointerUp={() => { dragging.current = false }}
              >
                {/* sumbu */}
                <line x1={padL - 14} x2={W - padR + 14} y1={axisY} y2={axisY} className="stroke-ink/30 dark:stroke-white/30" strokeWidth={2} />
                {Array.from({ length: maxT + 1 }, (_, t) => t).map((t) => (
                  <g key={t}>
                    <line x1={xOf(t)} x2={xOf(t)} y1={axisY - 4} y2={axisY + 4} className="stroke-ink/40 dark:stroke-white/40" />
                    {t % tickEvery === 0 && <text x={xOf(t)} y={axisY + 20} textAnchor="middle" className="fill-ink/60 text-[11px] dark:fill-white/60">{t}</text>}
                  </g>
                ))}
                {/* batang */}
                {rows.map((r) => {
                  const up = r.amount >= 0
                  const h = Math.abs(r.amount) * scale
                  const hv = Math.abs(r.value) * scale
                  const bw = Math.min(22, stepX * 0.34)
                  const x = xOf(r.t)
                  const upV = r.value >= 0
                  return (
                    <g key={r.t} className="cursor-pointer" onPointerDown={(e) => { e.stopPropagation(); setSel(r.t) }}>
                      {/* nilai di titik penilaian */}
                      <rect x={x} y={upV ? axisY - hv : axisY} width={bw} height={Math.max(hv, 1)} rx={3} className="fill-accent" opacity={0.95} />
                      {/* arus kas asli */}
                      <rect x={x - bw} y={up ? axisY - h : axisY} width={bw} height={Math.max(h, 1)} rx={3} className={sel === r.t ? 'fill-[#5b4cae]' : 'fill-primary'} />
                      <text x={x - bw / 2} y={up ? axisY - h - 5 : axisY + h + 13} textAnchor="middle" className="fill-ink text-[10px] font-semibold dark:fill-white">{fmt(r.amount, Math.abs(r.amount) >= 100 ? 0 : 1)}</text>
                    </g>
                  )
                })}
                {/* penanda titik penilaian */}
                <g>
                  <line x1={xOf(sPos)} x2={xOf(sPos)} y1={26} y2={axisY + 30} stroke="#e08a1e" strokeWidth={2} strokeDasharray="5 4" />
                  <path d={`M${xOf(sPos)} 26 l16 7 l-16 7z`} fill="#e08a1e" />
                  <circle cx={xOf(sPos)} cy={axisY} r={6} fill="#fff" stroke="#e08a1e" strokeWidth={3} />
                  <text x={xOf(sPos)} y={axisY + 46} textAnchor="middle" className="fill-[#b9801a] text-[11px] font-bold">t = {sPos}</text>
                </g>
              </svg>
            </div>
            {sel !== null && flows.some((c) => c.t === sel) && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-primary/5 p-3 text-sm dark:bg-white/5">
                <span>Edit arus kas di <b>t = {sel}</b>:</span>
                <input className="input !w-36" type="number" step="any" value={flows.find((c) => c.t === sel)!.amount} onChange={(e) => setEdit(sel, e.target.value)} aria-label={`Jumlah di t=${sel}`} />
                <button type="button" className="btn-ghost !py-1.5 !text-xs" onClick={() => setSel(null)}>Selesai</button>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="mb-2 font-display text-lg font-bold">Rincian nilai di t = {sPos}</h3>
            <div className="max-h-80 overflow-auto rounded-xl border border-primary/10 dark:border-white/10">
              <table className="math w-full min-w-[460px] text-right text-sm">
                <thead className="sticky top-0 bg-primary/10 text-xs uppercase tracking-wide dark:bg-[#2b2745]">
                  <tr>
                    <th className="px-3 py-2">t</th>
                    <th className="px-3 py-2">Arus kas</th>
                    <th className="px-3 py-2"><Tex tex={`(1+i)^{${sPos}-t}`} /></th>
                    <th className="px-3 py-2">Nilai di t = {sPos}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.t} className={`border-t border-primary/5 ${sel === r.t ? 'bg-accent/25' : ''}`} onClick={() => setSel(r.t)}>
                      <td className="px-3 py-1.5 text-center font-semibold">{r.t}</td>
                      <td className="px-3 py-1.5">{fmt(r.amount)}</td>
                      <td className="px-3 py-1.5">{r.factor.toFixed(6)}</td>
                      <td className="px-3 py-1.5">{fmt(r.value)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-primary/30 font-bold">
                    <td className="px-3 py-2 text-center" colSpan={3}>Total</td>
                    <td className="px-3 py-2">{fmt(total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="muted mt-2 text-xs">
              Arus kas sebelum titik penilaian diakumulasikan (faktor &gt; 1); yang sesudahnya didiskontokan (faktor &lt; 1). Nilai total di t = 0 adalah present value; di t = {maxT} adalah future value.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
