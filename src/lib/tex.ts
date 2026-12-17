/**
 * LaTeX untuk setiap rumus pada JSON (kunci = id rumus: c{bab}f{urutan}).
 * Hanya tampilan: makna rumus sama persis dengan teks asli di JSON.
 * Rumus baru boleh membawa field "tex" sendiri di JSON.
 */
const A = (sub: string) => `a_{\\overline{${sub}}|}`
const S = (sub: string) => `s_{\\overline{${sub}}|}`

export const FORMULA_TEX: Record<string, string> = {
  // Bab 1 — Anuitas Umum
  c0f0: `${A('n')} = \\dfrac{1-v^{n}}{i}`,
  c0f1: `${S('n')} = \\dfrac{(1+i)^{n}-1}{i}`,
  c0f2: `\\ddot{a}_{\\overline{n}|} = (1+i)\\,${A('n')} = \\dfrac{1-v^{n}}{d}`,
  c0f3: `\\ddot{s}_{\\overline{n}|} = (1+i)\\,${S('n')}`,
  c0f4: `1+j = (1+i)^{k}`,
  c0f5: `${A('n')}^{(m)} = \\dfrac{1-v^{n}}{i^{(m)}} \\qquad ${S('n')}^{(m)} = \\dfrac{(1+i)^{n}-1}{i^{(m)}}`,
  c0f6: `${A('\\infty')} = \\dfrac{1}{i}`,
  c0f7: `\\ddot{a}_{\\overline{\\infty}|} = \\dfrac{1}{d}`,
  c0f8: `\\bar{a}_{\\overline{n}|} = \\dfrac{1-v^{n}}{\\delta}`,
  c0f9: `\\bar{s}_{\\overline{n}|} = \\dfrac{(1+i)^{n}-1}{\\delta}`,
  c0f10: `\\delta = \\ln(1+i)`,
  c0f11: `PV = P\\,${A('n')} + Q\\,\\dfrac{${A('n')} - n\\,v^{n}}{i}`,
  c0f12: `(Ia)_{\\overline{n}|} = \\dfrac{\\ddot{a}_{\\overline{n}|} - n\\,v^{n}}{i}`,
  c0f13: `(Da)_{\\overline{n}|} = \\dfrac{n - ${A('n')}}{i}`,
  c0f14: `PV = \\dfrac{P}{i} + \\dfrac{Q}{i^{2}}`,
  c0f15: `PV = B\\,\\dfrac{1-\\left(\\dfrac{1+g}{1+i}\\right)^{n}}{i-g}`,
  c0f16: `PV = \\dfrac{n\\,B}{1+i}`,
  // Bab 2 — Pengembalian Pinjaman
  c1f0: `L = R\\,${A('n')}`,
  c1f1: `R = \\dfrac{L}{${A('n')}}`,
  c1f2: `B_t = L(1+i)^{t} - R\\,${S('t')}`,
  c1f3: `B_t = R\\,${A('n-t')}`,
  c1f4: `I_t = i\\,B_{t-1}`,
  c1f5: `P_t = R_t - I_t`,
  c1f6: `B_t = B_{t-1}(1+i) - R_t = B_{t-1} - P_t`,
  c1f7: `P_{t+k} = P_t\\,(1+i)^{k}`,
  c1f8: `SFD = \\dfrac{L}{${S('n')}} \\quad \\text{(pada bunga rekening sinking fund } j\\text{)}`,
  c1f9: `\\text{Total} = iL + \\dfrac{L}{${S('n')}} \\quad \\text{(pada bunga } j\\text{)}`,
  c1f10: `B_t = B_{t-1}(1+i_t) - R_t`,
  // Bab 3 — Obligasi
  c2f0: `P = F r\\,a_{\\overline{n}|j} + C\\,v^{n}`,
  c2f1: `\\text{Kupon} = F\\,r`,
  c2f2: `n = \\text{tenor (tahun)} \\times \\text{frekuensi kupon per tahun}`,
  c2f3: `j = \\dfrac{i^{(m)}}{m}`,
  c2f4: `j = (1+i)^{1/m} - 1`,
  c2f5: `P = \\dfrac{C}{(1+j)^{n}}`,
  c2f6: `\\text{At par: } P = C \\qquad \\text{discount: } P < C \\qquad \\text{premium: } P > C`,
  c2f7: `P = F + F\\,(r-j)\\,a_{\\overline{n}|j}`,
  c2f8: `B_t = B_{t-1}(1+j) - \\text{Kupon}_t`,
  c2f9: `P_0\\,(1+j)^{t}`,
  c2f10: `F\\,r\\,t`,
  c2f11: `\\text{Market Price} = P_0\\,(1+j)^{t} - F\\,r\\,t`,
  // Bab 4 — ALM, Durasi, Convexity
  c3f0: `P(i) = \\sum C_t\\,(1+i)^{-t}`,
  c3f1: `D_{\\mathrm{mac}} = \\dfrac{\\sum t\\,C_t\\,v^{t}}{P(i)}`,
  c3f2: `D_{\\mathrm{mod}} = -\\dfrac{1}{P(i)}\\,\\dfrac{dP}{di}`,
  c3f3: `D_{\\mathrm{mac}} = D_{\\mathrm{mod}}\\,(1+i)`,
  c3f4: `D_{\\mathrm{mac}} = N \\text{ tahun} \\qquad D_{\\mathrm{mod}} = \\dfrac{N}{1+i}`,
  c3f5: `C_{\\mathrm{mac}} = \\dfrac{\\sum t^{2}\\,C_t\\,v^{t}}{P(i)}`,
  c3f6: `\\dfrac{\\Delta P}{P} \\approx -D_{\\mathrm{mod}}\\,\\Delta i`,
  c3f7: `\\dfrac{\\Delta P}{P} \\approx -D_{\\mathrm{mod}}\\,\\Delta i + \\dfrac{1}{2}\\,C_{\\mathrm{mod}}\\,(\\Delta i)^{2}`,
}

/* ------------------------------------------------------------------ */
/* Simbol → LaTeX                                                      */
/* ------------------------------------------------------------------ */
const ACT_BASE: Record<string, string> = {
  a: 'a',
  s: 's',
  '\u00e4': '\\ddot{a}',
  's\u0308': '\\ddot{s}',
  '\u0101': '\\bar{a}',
  's\u0304': '\\bar{s}',
  '(Ia)': '(Ia)',
  '(Da)': '(Da)',
}

const SPECIAL: Record<string, string> = {
  'dP/di': '\\dfrac{dP}{di}',
  'ΔP/P': '\\dfrac{\\Delta P}{P}',
  'Δi': '\\Delta i',
  'δ': '\\delta',
  'Market Price': '\\text{Market Price}',
  Total: '\\text{Total}',
  PV: '\\mathrm{PV}',
  SFD: '\\mathrm{SFD}',
  P0: 'P_0',
  'i^(m)': 'i^{(m)}',
}

export function symTex(raw: string): string {
  const sym = raw.normalize('NFC')
  const m = sym.match(/^(\(Ia\)|\(Da\)|s\u0308|s\u0304|\u00e4|\u0101|a|s)⌝(.+)$/u)
  if (m) {
    let sub = m[2]
    let sup = ''
    const mm = sub.match(/^(.+?)\^\((.+)\)$/)
    if (mm) {
      sub = mm[1]
      sup = `^{(${mm[2]})}`
    }
    sub = sub.replace(/^\((.*)\)$/, '$1').replace('∞', '\\infty').replace(/−/g, '-')
    return `${ACT_BASE[m[1]]}_{\\overline{${sub}}|}${sup}`
  }
  if (SPECIAL[sym]) return SPECIAL[sym]
  let t = sym.replace(/−/g, '-')
  t = t.replace(/_\(([^)]*)\)/g, '_{$1}')
  t = t.replace(/_([A-Za-z]+)/g, (_, w: string) => `_{${w.length > 1 ? `\\mathrm{${w}}` : w}}`)
  if (/^Kupon_/.test(sym)) t = '\\text{Kupon}_{t}'
  return t
}
