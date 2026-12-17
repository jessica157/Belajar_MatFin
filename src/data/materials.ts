import raw from './rangkuman_matematika_aktuaria.json'
import rawTerm from './struktur_jangka_waktu.json'
import rawEas from './pembahasan_eas.json'
import rawFin from './rangkuman_matematika_finansial.json'
import { FORMULA_TEX } from '../lib/tex'

/* ------------------------------------------------------------------ */
/* Tipe                                                                */
/* ------------------------------------------------------------------ */
export interface Sym {
  sym: string
  desc: string
  /** LaTeX simbol (opsional; jika kosong dikonversi otomatis dari sym) */
  tex?: string
}
export interface Formula {
  id: string
  ch: number
  idx: number
  nama: string
  /** teks asli dari JSON (tidak diubah) */
  raw: string
  /** LaTeX untuk tampilan (opsional untuk rumus baru) */
  tex: string | null
  /** tampilan yang lebih mudah dibaca (hanya substitusi simbol) */
  pretty: string
  use: string
  when: string
  syms: Sym[]
  group: string
  similar: string[]
}
export interface Example {
  soal: string
  penyelesaian: string[]
  jawaban: string
}
export interface Extra {
  title: string
  lines: string[]
}
export interface Subtopic {
  id: string
  title: string
  concepts: string[]
  formulaIds: string[]
  examples: Example[]
  /** konten di luar JSON, selalu diberi label "Tambahan" di UI */
  extra?: Extra
}
export interface Chapter {
  id: number
  no: number
  title: string
  short: string
  emoji: string
  subs: Subtopic[]
  formulas: Formula[]
  tips: string[]
  /** semua kalimat konsep dari JSON */
  concepts: string[]
  /** id sumber (lihat sources.ts) */
  sourceIds: string[]
  link?: { label: string; url: string }
  /** submateri yang punya tombol Timeline arus kas */
  timelineSubs: string[]
}

/* ------------------------------------------------------------------ */
/* Tampilan rumus: hanya substitusi simbol, makna tidak berubah        */
/* ------------------------------------------------------------------ */
export function pretty(s: string): string {
  return s
    .replace(/\(Ia\)-angle-/g, '(Ia)⌝')
    .replace(/\(Da\)-angle-/g, '(Da)⌝')
    .replace(/a-double-dot-/g, 'ä⌝')
    .replace(/s-double-dot-/g, 's̈⌝')
    .replace(/a-bar-/g, 'ā⌝')
    .replace(/s-bar-/g, 's̄⌝')
    .replace(/a-angle-/g, 'a⌝')
    .replace(/s-angle-/g, 's⌝')
    .replace(/infinity/g, '∞')
    .replace(/delta/g, 'δ')
    .replace(/\*/g, '·')
}

/* ------------------------------------------------------------------ */
/* Simbol umum                                                         */
/* ------------------------------------------------------------------ */
const S = (sym: string, desc: string, tex?: string): Sym => ({ sym, desc, tex })
const i_ = S('i', 'Tingkat bunga efektif per periode')
const j_ = S('j', 'Tingkat bunga efektif yang telah disesuaikan dengan periode pembayaran')
const v_ = S('v', 'Faktor diskonto, $v=\\dfrac{1}{1+i}$')
const d_ = S('d', 'Tingkat diskonto efektif, $d=\\dfrac{i}{1+i}$')
const delta_ = S('δ', 'Gaya bunga kontinu, $\\delta=\\ln(1+i)$')
const n_ = S('n', 'Jumlah periode pembayaran')
const m_ = S('m', 'Frekuensi pembayaran dalam satu periode konversi bunga')
const an_ = S('a⌝n', 'Nilai kini anuitas akhir per 1 pembayaran: $\\dfrac{1-(1+i)^{-n}}{i}$')
const sn_ = S('s⌝n', 'Nilai akumulasi anuitas akhir per 1 pembayaran: $\\dfrac{(1+i)^{n}-1}{i}$')
const adue_ = S('ä⌝n', 'Nilai kini anuitas awal: $(1+i)\\,a_{\\overline{n}|}$')
const sdue_ = S('s̈⌝n', 'Nilai akumulasi anuitas awal: $(1+i)\\,s_{\\overline{n}|}$')
const P1 = S('P', 'Pembayaran pertama pada anuitas aritmatika')
const Q_ = S('Q', 'Selisih tetap antar pembayaran (kenaikan jika +, penurunan jika −)')
const L_ = S('L', 'Besar pinjaman awal')
const R_ = S('R', 'Cicilan (pembayaran) per periode')
const Bt_ = S('B_t', 'Outstanding loan balance (saldo pinjaman) setelah pembayaran ke-t')
const t_ = S('t', 'Waktu / nomor pembayaran')
const F_ = S('F', 'Nilai par (face value) obligasi')
const C_ = S('C', 'Nilai tebus (redemption value) obligasi')
const r_ = S('r', 'Tingkat kupon per periode kupon (kupon = $F\\cdot r$)')
const Pb_ = S('P', 'Harga obligasi')
const Ct_ = S('C_t', 'Arus kas pada waktu t')

/* ------------------------------------------------------------------ */
/* Meta per rumus (urutan = urutan di JSON)                            */
/* ------------------------------------------------------------------ */
interface Meta {
  use: string
  when: string
  syms: Sym[]
  group: string
}

const META: Meta[][] = [
  // Bab 1 — Anuitas Umum (17 rumus)
  [
    { use: 'menghitung present value anuitas akhir (annuity-immediate)', when: 'Pembayaran dilakukan di akhir tiap periode dan periode bayar sama dengan periode bunga.', syms: [an_, v_, i_, n_], group: 'timing-pv' },
    { use: 'menghitung future value (nilai akumulasi) anuitas akhir', when: 'Ingin nilai akumulasi tepat saat pembayaran terakhir, dengan pembayaran di akhir periode.', syms: [sn_, i_, n_], group: 'timing-fv' },
    { use: 'menghitung present value anuitas awal (annuity-due)', when: 'Pembayaran dilakukan di awal tiap periode.', syms: [adue_, an_, i_, v_, d_, n_], group: 'timing-pv' },
    { use: 'menghitung future value anuitas awal', when: 'Pembayaran di awal periode dan ingin nilai akumulasi satu periode setelah pembayaran terakhir.', syms: [sdue_, sn_, i_], group: 'timing-fv' },
    { use: 'mengonversi bunga ketika pembayaran dilakukan setiap k tahun', when: 'Periode pembayaran lebih panjang dari periode bunga (mis. tiap 5 tahun dengan bunga tahunan).', syms: [j_, i_, S('k', 'Panjang interval pembayaran dalam periode bunga')], group: 'general' },
    { use: 'menghitung anuitas umum dengan m pembayaran per periode konversi bunga', when: 'Pembayaran lebih sering daripada periode bunga (mis. bulanan dengan bunga tahunan).', syms: [S('a⌝n^(m)', 'Nilai kini anuitas dengan m pembayaran per periode'), S('s⌝n^(m)', 'Nilai akumulasi anuitas dengan m pembayaran per periode'), S('i^(m)', 'Bunga nominal tahunan yang dikonversi m kali per periode'), v_, n_, m_, i_], group: 'general' },
    { use: 'menghitung present value perpetuitas akhir', when: 'Pembayaran di akhir periode berlangsung tanpa batas waktu.', syms: [S('a⌝∞', 'Nilai kini perpetuitas akhir'), i_], group: 'perp' },
    { use: 'menghitung present value perpetuitas awal', when: 'Pembayaran di awal periode berlangsung tanpa batas waktu.', syms: [S('ä⌝∞', 'Nilai kini perpetuitas awal'), d_], group: 'perp' },
    { use: 'menghitung present value anuitas kontinu', when: 'Pembayaran mengalir kontinu sepanjang waktu.', syms: [S('ā⌝n', 'Nilai kini anuitas kontinu'), v_, delta_, n_], group: 'cont' },
    { use: 'menghitung future value anuitas kontinu', when: 'Pembayaran mengalir kontinu dan ingin nilai akumulasinya.', syms: [S('s̄⌝n', 'Nilai akumulasi anuitas kontinu'), i_, delta_, n_], group: 'cont' },
    { use: 'menghitung gaya bunga kontinu dari bunga efektif', when: 'Dibutuhkan δ untuk anuitas kontinu dari bunga efektif yang diketahui.', syms: [delta_, i_], group: 'cont' },
    { use: 'menghitung present value anuitas aritmatika umum dengan pembayaran P, P+Q, …, P+(n−1)Q', when: 'Pembayaran berubah dengan selisih nominal tetap Q tiap periode.', syms: [P1, Q_, n_, an_, v_, i_], group: 'arith' },
    { use: 'menghitung present value anuitas aritmatika meningkat standar (1, 2, …, n)', when: 'Pembayaran 1, 2, 3, …, n di akhir periode.', syms: [S('(Ia)⌝n', 'Nilai kini anuitas meningkat standar'), adue_, v_, n_, i_], group: 'arith' },
    { use: 'menghitung present value anuitas aritmatika menurun standar (n, n−1, …, 1)', when: 'Pembayaran n, n−1, …, 1 di akhir periode.', syms: [S('(Da)⌝n', 'Nilai kini anuitas menurun standar'), n_, an_, i_], group: 'arith' },
    { use: 'menghitung present value perpetuitas meningkat akhir', when: 'Perpetuitas dengan pembayaran awal P dan kenaikan Q tiap periode.', syms: [S('PV', 'Present value'), P1, Q_, i_], group: 'perp' },
    { use: 'menghitung present value anuitas geometri ketika i tidak sama dengan g', when: 'Pembayaran tumbuh dengan rasio tetap (1+g) dan i ≠ g.', syms: [S('B', 'Pembayaran pertama'), S('g', 'Laju pertumbuhan pembayaran per periode'), i_, n_, S('PV', 'Present value')], group: 'geo' },
    { use: 'menghitung present value anuitas geometri khusus i = g', when: 'Pembayaran tumbuh dengan g yang tepat sama dengan i.', syms: [S('B', 'Pembayaran pertama'), n_, i_, S('PV', 'Present value')], group: 'geo' },
  ],
  // Bab 2 — Pengembalian Pinjaman (11 rumus)
  [
    { use: 'menghubungkan besar pinjaman dengan cicilan tetap', when: 'Pinjaman dilunasi dengan cicilan tetap di akhir periode; pinjaman = PV cicilan.', syms: [L_, R_, an_], group: 'loan' },
    { use: 'menghitung cicilan tetap', when: 'Diketahui pinjaman, bunga, dan tenor; ingin besar cicilan.', syms: [R_, L_, an_], group: 'loan' },
    { use: 'menghitung saldo pinjaman dengan metode retrospektif', when: 'Mudah jika yang diketahui adalah pinjaman awal dan cicilan yang sudah dibayar.', syms: [Bt_, L_, i_, t_, R_, S('s⌝t', 'Nilai akumulasi anuitas akhir selama t periode')], group: 'balance' },
    { use: 'menghitung saldo pinjaman dengan metode prospektif', when: 'Mudah jika yang diketahui adalah cicilan dan sisa periode.', syms: [Bt_, R_, S('a⌝(n−t)', 'Nilai kini anuitas untuk $n-t$ periode tersisa')], group: 'balance' },
    { use: 'menghitung bagian bunga pada pembayaran ke-t', when: 'Menyusun amortization schedule atau memisahkan cicilan menjadi bunga dan pokok.', syms: [S('I_t', 'Bagian bunga pada pembayaran ke-t'), i_, S('B_(t−1)', 'Saldo pinjaman sebelum pembayaran ke-t')], group: 'split' },
    { use: 'menghitung bagian pokok pada pembayaran ke-t', when: 'Menyusun amortization schedule setelah bunga diketahui.', syms: [S('P_t', 'Bagian pokok pada pembayaran ke-t'), S('R_t', 'Cicilan ke-t'), S('I_t', 'Bagian bunga pada pembayaran ke-t')], group: 'split' },
    { use: 'menghitung saldo pinjaman secara rekursif', when: 'Membuat tabel amortisasi periode demi periode, termasuk cicilan yang tidak seragam.', syms: [Bt_, S('B_(t−1)', 'Saldo sebelumnya'), i_, S('R_t', 'Cicilan ke-t'), S('P_t', 'Bagian pokok ke-t')], group: 'balance' },
    { use: 'mencari bagian pokok pada pembayaran lain jika pokok di satu periode diketahui', when: 'Pinjaman level payment: pokok tumbuh dengan faktor (1+i) tiap periode.', syms: [S('P_(t+k)', 'Pokok pada pembayaran ke-(t+k)'), S('P_t', 'Pokok pada pembayaran ke-t'), i_, S('k', 'Selisih jumlah periode')], group: 'split' },
    { use: 'menghitung setoran sinking fund per periode', when: 'Pokok dilunasi sekaligus di akhir tenor lewat dana terpisah.', syms: [S('SFD', 'Sinking fund deposit per periode'), L_, S('s⌝n', 'Anuitas akhir pada bunga rekening sinking fund $j$'), S('j', 'Bunga rekening sinking fund (boleh beda dari i)')], group: 'sf' },
    { use: 'menghitung total pembayaran per periode pada sinking fund', when: 'Total beban debitur = bunga ke kreditur + setoran sinking fund.', syms: [S('Total', 'Total pengeluaran per periode'), i_, L_, S('s⌝n', 'Anuitas akhir pada bunga $j$'), S('j', 'Bunga rekening sinking fund')], group: 'sf' },
    { use: 'menghitung saldo pinjaman ketika bunga berubah tiap periode', when: 'Suku bunga berbeda tiap periode (i_t).', syms: [Bt_, S('B_(t−1)', 'Saldo sebelumnya'), S('i_t', 'Bunga pada periode ke-t'), S('R_t', 'Cicilan ke-t')], group: 'balance' },
  ],
  // Bab 3 — Obligasi (12 rumus)
  [
    { use: 'menghitung harga obligasi kupon tetap', when: 'Obligasi dengan kupon periodik dan nilai tebus C pada jatuh tempo.', syms: [Pb_, F_, r_, C_, S('a⌝n', 'Anuitas akhir pada yield per periode $j$'), j_, v_, n_], group: 'price' },
    { use: 'menghitung kupon per periode', when: 'Kupon tahunan dibagi frekuensi pembayaran sudah dinyatakan dalam r per periode.', syms: [F_, r_], group: 'terms' },
    { use: 'menghitung jumlah periode kupon', when: 'Tenor dalam tahun dan kupon dibayar lebih dari sekali setahun.', syms: [n_], group: 'terms' },
    { use: 'mengonversi bunga nominal ke bunga per periode', when: 'Yield diberikan sebagai bunga nominal tahunan dengan konversi m kali.', syms: [j_, S('i^(m)', 'Bunga nominal tahunan dikonversi m kali'), m_], group: 'rate' },
    { use: 'mengonversi bunga efektif tahunan ke bunga per periode kupon', when: 'Yield diberikan sebagai bunga efektif tahunan, kupon lebih sering dari setahun sekali.', syms: [j_, i_, m_], group: 'rate' },
    { use: 'menghitung harga zero coupon bond', when: 'Obligasi tanpa kupon; hanya ada pembayaran nilai tebus pada jatuh tempo.', syms: [Pb_, C_, j_, n_], group: 'price' },
    { use: 'mengklasifikasikan obligasi sebagai par, discount, atau premium', when: 'Membandingkan harga dengan nilai tebus.', syms: [Pb_, C_], group: 'class' },
    { use: 'menghitung harga obligasi ketika nilai tebus sama dengan par', when: 'C = F; berguna untuk melihat selisih kupon (r) terhadap yield (j).', syms: [Pb_, F_, r_, j_, S('a⌝n', 'Anuitas akhir pada $j$')], group: 'class' },
    { use: 'menghitung nilai buku obligasi periode demi periode', when: 'Membuat tabel amortisasi premium atau discount.', syms: [S('B_t', 'Nilai buku setelah kupon ke-t'), S('B_(t−1)', 'Nilai buku sebelumnya'), j_, S('Kupon_t', 'Kupon pada periode t')], group: 'book' },
    { use: 'menghitung price-plus-accrued', when: 'Obligasi diperdagangkan di antara dua tanggal kupon.', syms: [S('P0', 'Harga pada tanggal kupon sebelumnya'), j_, S('t', 'Fraksi periode kupon yang telah berjalan')], group: 'accrued' },
    { use: 'menghitung accrued interest', when: 'Bunga berjalan sejak tanggal kupon terakhir.', syms: [F_, r_, S('t', 'Fraksi periode kupon yang telah berjalan')], group: 'accrued' },
    { use: 'menghitung market price di antara tanggal kupon', when: 'Harga pasar = price-plus-accrued dikurangi accrued interest.', syms: [S('Market Price', 'Harga pasar (flat price)'), S('P0', 'Harga pada tanggal kupon sebelumnya'), j_, F_, r_, S('t', 'Fraksi periode kupon')], group: 'accrued' },
  ],
  // Bab 4 — ALM, Durasi, Convexity (8 rumus)
  [
    { use: 'menghitung harga atau nilai kini arus kas', when: 'Dasar semua perhitungan durasi dan convexity.', syms: [S('P(i)', 'Harga / nilai kini arus kas pada bunga i'), Ct_, i_, t_], group: 'dur' },
    { use: 'menghitung Macaulay duration', when: 'Ingin rata-rata tertimbang waktu penerimaan arus kas.', syms: [S('D_mac', 'Macaulay duration (satuan waktu)'), t_, Ct_, v_, S('P(i)', 'Harga / nilai kini')], group: 'dur' },
    { use: 'menghitung modified duration', when: 'Ingin sensitivitas relatif harga terhadap perubahan yield.', syms: [S('D_mod', 'Modified duration'), S('P(i)', 'Harga / nilai kini'), S('dP/di', 'Turunan harga terhadap yield')], group: 'dur' },
    { use: 'mengubah antara Macaulay dan modified duration', when: 'Salah satu duration diketahui, yang lain dicari.', syms: [S('D_mac', 'Macaulay duration'), S('D_mod', 'Modified duration'), i_], group: 'dur' },
    { use: 'menghitung duration zero coupon bond', when: 'Obligasi tanpa kupon dengan jatuh tempo N tahun.', syms: [S('N', 'Jatuh tempo (tahun)'), S('D_mac', 'Macaulay duration'), S('D_mod', 'Modified duration'), i_], group: 'dur' },
    { use: 'menghitung Macaulay convexity', when: 'Ingin kelengkungan hubungan harga–yield dalam bobot t².', syms: [S('C_mac', 'Macaulay convexity (satuan waktu²)'), t_, Ct_, v_, S('P(i)', 'Harga / nilai kini')], group: 'conv' },
    { use: 'memperkirakan perubahan harga relatif dengan modified duration saja', when: 'Perubahan yield kecil dan hanya diminta pendekatan tingkat pertama.', syms: [S('ΔP/P', 'Perubahan harga relatif'), S('D_mod', 'Modified duration'), S('Δi', 'Perubahan yield')], group: 'approx' },
    { use: 'memperkirakan perubahan harga relatif dengan duration dan convexity', when: 'Perubahan yield cukup besar sehingga koreksi kelengkungan diperlukan.', syms: [S('ΔP/P', 'Perubahan harga relatif'), S('D_mod', 'Modified duration'), S('C_mod', 'Modified convexity'), S('Δi', 'Perubahan yield')], group: 'approx' },
  ],
]

/* ------------------------------------------------------------------ */
/* Subtopik (sesuai kerangka bab pada permintaan)                      */
/* ------------------------------------------------------------------ */
interface SubDef {
  title: string
  concepts: number[]
  formulas: number[]
  examples: number[]
  extra?: Extra
}

const SUBS: SubDef[][] = [
  [
    { title: 'Anuitas umum', concepts: [0, 1], formulas: [0, 1, 2, 3, 4], examples: [0] },
    {
      title: 'Pembayaran lebih sering dibanding periode bunga',
      concepts: [1],
      formulas: [5],
      examples: [],
      extra: {
        title: 'Contoh tambahan',
        lines: [
          'Pembayaran $1 setiap bulan selama 10 tahun, bunga efektif tahunan 6%.',
          'Ubah dulu bunga ke per bulan: j = (1.06)^(1/12) − 1, dan n = 10 × 12 = 120.',
          'PV = a⌝120 pada j. Coba di Kalkulator → Anuitas (frekuensi 12).',
        ],
      },
    },
    { title: 'Perpetuitas', concepts: [2], formulas: [6, 7, 14], examples: [] },
    { title: 'Anuitas kontinu', concepts: [3], formulas: [8, 9, 10], examples: [] },
    { title: 'Anuitas meningkat', concepts: [4], formulas: [11, 12, 14], examples: [1] },
    { title: 'Anuitas menurun', concepts: [4], formulas: [13], examples: [] },
    { title: 'Anuitas geometri', concepts: [4], formulas: [15, 16], examples: [2] },
  ],
  [
    { title: 'Amortized loan', concepts: [0, 1], formulas: [0, 1], examples: [] },
    { title: 'Amortization schedule', concepts: [2], formulas: [4, 5, 6, 7], examples: [] },
    { title: 'Outstanding loan balance', concepts: [3], formulas: [2, 3, 6], examples: [0] },
    { title: 'Retrospective dan prospective method', concepts: [3], formulas: [2, 3], examples: [] },
    { title: 'Sinking fund', concepts: [4], formulas: [8, 9], examples: [1] },
    {
      title: 'Pinjaman dengan metode pembayaran lainnya',
      concepts: [],
      formulas: [10],
      examples: [],
      extra: {
        title: 'Catatan tambahan',
        lines: [
          'Jika bunga atau cicilan berubah tiap periode, gunakan rekursi saldo periode demi periode.',
          'Metode ini tetap valid untuk cicilan tidak seragam karena hanya memakai B_t = B_(t−1)(1+i_t) − R_t.',
        ],
      },
    },
  ],
  [
    {
      title: 'Istilah-istilah dalam obligasi',
      concepts: [0],
      formulas: [1, 2],
      examples: [],
      extra: {
        title: 'Glosarium singkat (dari tips ujian + tambahan)',
        lines: [
          'F = nilai par (face value), C = nilai tebus (redemption value), r = tingkat kupon, Fr = kupon per periode, j = yield per periode kupon.',
          'Tambahan: yield to maturity = tingkat bunga yang membuat nilai kini seluruh arus kas sama dengan harga.',
        ],
      },
    },
    { title: 'Zero coupon bond', concepts: [1], formulas: [5], examples: [] },
    { title: 'Coupon bond', concepts: [0, 2], formulas: [0, 3, 4], examples: [] },
    { title: 'Formula harga obligasi', concepts: [2], formulas: [0, 7], examples: [0, 1] },
    { title: 'Par, discount, dan premium bond', concepts: [3], formulas: [6, 7], examples: [] },
    { title: 'Amortisasi obligasi', concepts: [4], formulas: [8], examples: [] },
    { title: 'Accrued interest dan market price', concepts: [5], formulas: [9, 10, 11], examples: [] },
  ],
  [
    { title: 'Asset-Liability Matching', concepts: [0], formulas: [0], examples: [] },
    {
      title: 'Exact matching',
      concepts: [1],
      formulas: [],
      examples: [],
      extra: {
        title: 'Ilustrasi tambahan',
        lines: [
          'Liabilitas $1,000 jatuh tempo di tahun 2 → beli aset yang membayar tepat $1,000 di tahun 2 (mis. zero coupon bond 2 tahun).',
          'Arus kas aset sama dengan arus kas liabilitas di setiap waktu, sehingga risiko suku bunga hilang, tetapi sulit dicari instrumennya.',
        ],
      },
    },
    {
      title: 'Immunization',
      concepts: [2],
      formulas: [6, 7],
      examples: [],
      extra: {
        title: 'Kondisi Redington (tambahan di luar rangkuman)',
        lines: [
          '1) Nilai kini aset = nilai kini liabilitas.',
          '2) Durasi aset = durasi liabilitas.',
          '3) Convexity aset ≥ convexity liabilitas (agar surplus tidak turun untuk perubahan bunga kecil).',
        ],
      },
    },
    { title: 'Macaulay duration', concepts: [3, 4], formulas: [0, 1, 4], examples: [0] },
    { title: 'Modified duration', concepts: [5], formulas: [2, 3, 4], examples: [1] },
    { title: 'Macaulay convexity', concepts: [6], formulas: [5], examples: [] },
    {
      title: 'Modified convexity',
      concepts: [6],
      formulas: [7],
      examples: [],
      extra: {
        title: 'Definisi modified convexity (tambahan di luar rangkuman)',
        lines: [
          'C_mod = P″(i)/P(i) = [Σ t(t+1)·C_t·v^(t+2)] / P(i).',
          'Hubungan: C_mod = v²·(C_mac + D_mac). Kalkulator Duration memakai definisi ini.',
        ],
      },
    },
  ],
]

/* ------------------------------------------------------------------ */
/* Bangun struktur akhir                                               */
/* ------------------------------------------------------------------ */
const CH_META: Record<number, { short: string; emoji: string; sumber: string[] }> = {
  0: { short: 'Anuitas Umum', emoji: '📈', sumber: ['ppt-aktuaria'] },
  1: { short: 'Pinjaman', emoji: '🏦', sumber: ['ppt-aktuaria'] },
  2: { short: 'Obligasi', emoji: '🧾', sumber: ['ppt-aktuaria'] },
  3: { short: 'ALM & Durasi', emoji: '⚖️', sumber: ['ppt-aktuaria'] },
}

const SIMILAR_GROUPS: string[][] = [
  ['c0f0', 'c0f2'],
  ['c0f1', 'c0f3'],
  ['c0f6', 'c0f7', 'c0f14'],
  ['c0f0', 'c0f8'],
  ['c0f15', 'c0f16'],
  ['c0f11', 'c0f12', 'c0f13'],
  ['c1f2', 'c1f3', 'c1f6'],
  ['c1f4', 'c1f5', 'c1f7'],
  ['c1f1', 'c1f8', 'c1f9'],
  ['c2f0', 'c2f5', 'c2f7'],
  ['c2f3', 'c2f4'],
  ['c2f9', 'c2f10', 'c2f11'],
  ['c3f1', 'c3f2', 'c3f3', 'c3f4'],
  ['c3f5', 'c3f7'],
  ['c3f6', 'c3f7'],
]

const similarMap = new Map<string, Set<string>>()
const link2 = (a: string, b: string) => {
  if (a === b) return
  if (!similarMap.has(a)) similarMap.set(a, new Set())
  if (!similarMap.has(b)) similarMap.set(b, new Set())
  similarMap.get(a)!.add(b)
  similarMap.get(b)!.add(a)
}
for (const g of SIMILAR_GROUPS) for (const a of g) for (const b of g) link2(a, b)

/* ------------------------------------------------------------------ */
/* Sumber data: JSON aktuaria (bab id 0–3) + JSON finansial (id 4–6).  */
/* ID bab bersifat tetap; urutan tampil diatur di CHAPTER_ORDER.       */
/* ------------------------------------------------------------------ */
interface RawRumus {
  nama: string
  formula: string
  tex?: string
  kegunaan?: string
  kapan?: string
  simbol?: Array<{ sym: string; desc: string; tex?: string }>
  kelompok?: string
  serupa?: string[]
}
interface RawSub {
  judul: string
  konsep?: number[]
  rumus?: number[]
  contoh?: number[]
  timeline?: boolean
}
interface RawMateri {
  bab: string
  singkat?: string
  emoji?: string
  sumber?: string[]
  tautan?: { label: string; url: string }
  konsep: string[]
  rumus: RawRumus[]
  contoh_soal: Example[]
  tips_ujian: string[]
  submateri?: RawSub[]
}
const ALL_MATERI: RawMateri[] = [...(raw.materi as unknown as RawMateri[]), ...(rawFin.materi as unknown as RawMateri[]), ...(rawTerm.materi as unknown as RawMateri[]), ...(rawEas.materi as unknown as RawMateri[])]

/** Urutan tampil: teori bunga dulu, lalu bab aktuaria. */
export const CHAPTER_ORDER = [4, 5, 6, 0, 1, 2, 7, 3, 8]

function buildChapter(ch: number): Chapter {
  const m = ALL_MATERI[ch]
  const formulas: Formula[] = m.rumus.map((r, idx) => {
    const meta = META[ch]?.[idx]
    const id = `c${ch}f${idx}`
    return {
      id,
      ch,
      idx,
      nama: r.nama,
      raw: r.formula,
      tex: r.tex ?? FORMULA_TEX[id] ?? null,
      pretty: pretty(r.formula),
      use: r.kegunaan ?? meta?.use ?? `mengerjakan soal tentang: ${r.nama}`,
      when: r.kapan ?? meta?.when ?? 'Lihat penjelasan materi pada bab ini.',
      syms: r.simbol?.map((x) => S(x.sym, x.desc, x.tex)) ?? meta?.syms ?? [],
      group: r.kelompok ?? meta?.group ?? `auto-${ch}`,
      similar: [],
    }
  })
  m.rumus.forEach((r, idx) => (r.serupa ?? []).forEach((o) => link2(`c${ch}f${idx}`, o)))

  // submateri: dari JSON (field "submateri") atau dari daftar SUBS di atas
  const defs: SubDef[] = m.submateri
    ? m.submateri.map((x) => ({ title: x.judul, concepts: x.konsep ?? [], formulas: x.rumus ?? [], examples: x.contoh ?? [] }))
    : SUBS[ch] ?? []
  const subs: Subtopic[] = defs.map((d, k) => ({
    id: `c${ch}s${k}`,
    title: d.title,
    concepts: d.concepts.map((x) => m.konsep[x]).filter(Boolean),
    formulaIds: d.formulas.map((x) => `c${ch}f${x}`),
    examples: d.examples.map((x) => m.contoh_soal[x] as Example).filter(Boolean),
    extra: d.extra,
  }))
  const timelineSubs = (m.submateri ?? []).map((x, k) => (x.timeline ? `c${ch}s${k}` : '')).filter(Boolean)
  if (ch === 0) timelineSubs.push('c0s0')

  // Materi baru di JSON yang belum dipetakan ke submateri → "Materi tambahan" otomatis
  const usedF = new Set(defs.flatMap((d) => d.formulas))
  const usedE = new Set(defs.flatMap((d) => d.examples))
  const newF = m.rumus.map((_, x) => x).filter((x) => !usedF.has(x))
  const newE = m.contoh_soal.map((_, x) => x).filter((x) => !usedE.has(x))
  if (newF.length || newE.length) {
    subs.push({
      id: `c${ch}s${subs.length}`,
      title: 'Materi tambahan',
      concepts: [],
      formulaIds: newF.map((x) => `c${ch}f${x}`),
      examples: newE.map((x) => m.contoh_soal[x] as Example),
    })
  }
  return {
    id: ch,
    no: 0,
    title: m.bab,
    short: m.singkat ?? CH_META[ch]?.short ?? m.bab,
    emoji: m.emoji ?? CH_META[ch]?.emoji ?? '📘',
    subs,
    formulas,
    tips: m.tips_ujian,
    concepts: m.konsep,
    sourceIds: m.sumber ?? CH_META[ch]?.sumber ?? [],
    link: m.tautan,
    timelineSubs,
  }
}

const BUILT = ALL_MATERI.map((_, ch) => buildChapter(ch))
export const CHAPTERS: Chapter[] = CHAPTER_ORDER.filter((id) => BUILT[id]).map((id, k) => ({ ...BUILT[id], no: k + 1 }))
// bab di JSON yang belum masuk CHAPTER_ORDER (mis. bab baru ditambahkan nanti) tampil di akhir
BUILT.forEach((c) => {
  if (!CHAPTER_ORDER.includes(c.id)) CHAPTERS.push({ ...c, no: CHAPTERS.length + 1 })
})

// pasang relasi "rumus serupa" setelah semua rumus terbentuk
export const ALL_FORMULAS: Formula[] = CHAPTERS.flatMap((c) => c.formulas)
ALL_FORMULAS.forEach((f) => (f.similar = [...(similarMap.get(f.id) ?? [])]))
export const FORMULA_BY_ID = new Map(ALL_FORMULAS.map((f) => [f.id, f]))

const CH_BY_ID = new Map(CHAPTERS.map((c) => [c.id, c]))
/** Bab menurut id tetapnya (bukan posisi tampil). */
export const chapterOf = (id: number): Chapter => CH_BY_ID.get(id) ?? CHAPTERS[0]
/** Nomor bab yang ditampilkan ke pengguna. */
export const chapterNo = (id: number): number => chapterOf(id).no
export const CHAPTER_IDS: number[] = CHAPTERS.map((c) => c.id)

export const STRATEGI: string[] = raw.strategi_umum_mengerjakan_soal
export const KONVENSI = raw.konvensi_dan_notasi
export const META_SUMBER = raw.metadata

/** Catatan penjaga: jumlah meta harus sama dengan jumlah rumus di JSON. */
export function validateData(): string[] {
  const errs: string[] = []
  ALL_MATERI.forEach((m, ch) => {
    if (META[ch] && m.rumus.length < META[ch].length) errs.push(`Bab id ${ch}: ${m.rumus.length} rumus vs ${META[ch].length} meta`)
    m.rumus.forEach((r, i) => {
      if (!r.formula) errs.push(`c${ch}f${i}: formula kosong`)
    })
  })
  const covered = new Set(CHAPTERS.flatMap((c) => c.subs.flatMap((s) => s.formulaIds)))
  ALL_FORMULAS.forEach((f) => { if (!covered.has(f.id)) errs.push(`Rumus ${f.id} tidak ada di subtopik manapun`) })
  return errs
}
