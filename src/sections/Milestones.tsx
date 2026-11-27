import { EmptyState } from '../components/EmptyState'
import { useReveal } from '../hooks/useReveal'
import type { Cat, Milestone } from '../lib/content'
import './sections.css'

export function Milestones({ items, cats }: { items: Milestone[]; cats: Cat[] }) {
  const { ref, tier } = useReveal<HTMLUListElement>([items.length])
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date))
  const nameOf = (id: string) => cats.find((c) => c.id === id)?.name ?? id
  return (
    <section className="section milestones" aria-label="里程碑">
      <h2 className="section-title">里程碑</h2>
      {sorted.length === 0 ? (
        <EmptyState title="還沒有里程碑" hint="在 src/content/milestones.json 新增一筆，格式請看 src/content/README.md" />
      ) : (
        <ul className={`milestone-list timeline--${tier}`} ref={ref}>
          {sorted.map((m) => (
            <li key={`${m.date}-${m.title}`} className="milestone reveal">
              <span className="milestone-emoji" aria-hidden="true">{m.emoji}</span>
              <div>
                <strong>{m.title}</strong>
                <small>
                  <time dateTime={m.date}>{m.date}</time> · <span>{nameOf(m.catId)}</span>
                </small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
