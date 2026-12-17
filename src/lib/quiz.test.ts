import { buildSet, buildExam, formulaQuiz, generate } from './quiz'
import { ALL_FORMULAS, CHAPTER_IDS } from '../data/materials'

let bad = 0
const total = { n: 0 }
function check(q: ReturnType<typeof generate>, tag: string) {
  total.n++
  const uniq = new Set(q.options)
  if (q.options.length !== 4) { bad++; console.log('FAIL opsi != 4', tag, q.question) }
  if (uniq.size !== q.options.length) { bad++; console.log('FAIL opsi duplikat', tag, q.options) }
  if (q.correct < 0 || q.correct > 3) { bad++; console.log('FAIL index', tag) }
  if (q.options.some((o) => /NaN|Infinity|undefined/.test(o)) || /NaN|undefined/.test(q.question + q.explanation + q.steps.join(' '))) { bad++; console.log('FAIL NaN', tag, q.question, q.options) }
  if (!q.explanation || !q.steps) { bad++; console.log('FAIL kosong', tag) }
}

// Jalankan banyak kali karena parameter diacak
for (let run = 0; run < 200; run++) {
  for (const c of CHAPTER_IDS) {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      buildSet({ chapters: [c], difficulty: d, count: 10 }).forEach((q) => check(q, `c${c}${d}`))
    }
  }
  buildExam(20).forEach((q) => check(q, 'exam'))
}
for (const f of ALL_FORMULAS) for (let k = 0; k < 20; k++) check(formulaQuiz(f.id), f.id)

// Cakupan tingkat kesulitan per bab
for (const c of CHAPTER_IDS) for (const d of ['easy', 'medium', 'hard'] as const) {
  const n = buildSet({ chapters: [c], difficulty: d, count: 1 }).length
  if (!n) { bad++; console.log('FAIL tidak ada soal', c, d) }
}
console.log(`${total.n} soal diperiksa, ${bad} masalah`)
if (bad) process.exit(1)
