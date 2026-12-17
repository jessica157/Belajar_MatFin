import { BookMarked, ExternalLink } from 'lucide-react'
import type { Chapter } from '../data/materials'
import { SOURCES } from '../data/sources'

/** Daftar sumber materi sebuah bab. compact = satu baris ringkas. */
export function SourceBox({ chapter, compact = false }: { chapter: Chapter; compact?: boolean }) {
  const list = chapter.sourceIds.map((id) => SOURCES[id]).filter(Boolean)
  if (!list.length) return null
  const utama = list.filter((s) => s.kind === 'utama')
  const ref = list.filter((s) => s.kind === 'referensi')

  if (compact) {
    return (
      <p className="muted text-xs leading-relaxed">
        <BookMarked size={12} className="mr-1 inline -translate-y-px" />
        Sumber: {utama.map((s) => s.title).join('; ')}
        {ref.length > 0 && <> · Referensi pendamping: {ref.map((s) => s.title.split(',')[0]).join('; ')}</>}
      </p>
    )
  }

  return (
    <section className="card">
      <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
        <BookMarked size={18} className="text-primary dark:text-secondary" /> Sumber materi
      </h3>
      <div className="space-y-3 text-sm">
        {utama.map((s) => (
          <div key={s.id}>
            <div className="label !mb-0.5">Sumber utama</div>
            <div className="font-semibold">{s.title}</div>
            <p className="muted text-xs leading-relaxed">{s.detail}</p>
          </div>
        ))}
        {ref.length > 0 && (
          <div>
            <div className="label !mb-1">Referensi pendamping</div>
            <ul className="space-y-2">
              {ref.map((s) => (
                <li key={s.id}>
                  <div className="font-semibold">{s.title}</div>
                  <p className="muted text-xs leading-relaxed">{s.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        {chapter.link && (
          <a href={chapter.link.url} target="_blank" rel="noreferrer" className="btn-soft !py-1.5 !text-xs">
            <ExternalLink size={13} /> {chapter.link.label}
          </a>
        )}
      </div>
    </section>
  )
}
