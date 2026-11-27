import { EmptyState } from '../components/EmptyState'
import { burstConfetti } from '../effects/Confetti'
import { useReveal } from '../hooks/useReveal'
import type { Cat, DiaryEntry } from '../lib/content'
import { srcAtWidth, type Photo } from '../lib/photos'
import './sections.css'

export function Diary({ entries, photos, cats }: { entries: DiaryEntry[]; photos: Photo[]; cats: Cat[] }) {
  const { ref, tier } = useReveal<HTMLOListElement>([entries.length])
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date))
  const nameOf = (id: string) => cats.find((c) => c.id === id)?.name ?? id
  return (
    <section className="section diary" aria-label="日記">
      <h2 className="section-title">日記</h2>
      {sorted.length === 0 ? (
        <EmptyState title="還沒有日記" hint="在 src/content/diary.json 新增一筆，格式請看 src/content/README.md" />
      ) : (
        <ol className={`timeline timeline--${tier}`} ref={ref}>
          {sorted.map((e, i) => {
            const photo = e.photo ? photos.find((p) => p.name === e.photo) : undefined
            return (
              <li key={`${e.date}-${i}`} className="timeline-item reveal">
                <time dateTime={e.date}>{e.date}</time>
                <span className="timeline-cats">
                  {e.catIds.map((id) => (
                    <b key={id}>{nameOf(id)}</b>
                  ))}
                </span>
                {photo && (
                  <img
                    src={srcAtWidth(photo, 480)}
                    width={photo.picture.img.w}
                    height={photo.picture.img.h}
                    alt=""
                    loading="lazy"
                    onClick={(ev) => {
                      if (tier === 'reduced') return
                      const r = ev.currentTarget.getBoundingClientRect()
                      burstConfetti(r.left + r.width / 2, r.top + r.height / 2)
                    }}
                  />
                )}
                <p className="diary-text">{e.text}</p>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
