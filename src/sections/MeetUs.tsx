import { useState } from 'react'
import type { Cat } from '../lib/content'
import './sections.css'

export function MeetUs({ cats }: { cats: Cat[] }) {
  const [flipped, setFlipped] = useState<string[]>([])
  const toggle = (id: string) => setFlipped((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
  return (
    <section className="section meet" aria-label="認識我們">
      <h2 className="section-title">認識我們</h2>
      <div className="meet-cards">
        {cats.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`flip${flipped.includes(c.id) ? ' is-flipped' : ''}`}
            aria-pressed={flipped.includes(c.id)}
            onClick={() => toggle(c.id)}
          >
            <span className="flip-inner">
              <span className="flip-face flip-front" style={{ ['--cat' as string]: c.color }}>
                <span className="cat-badge" aria-hidden="true">
                  {c.name.charAt(0)}
                </span>
                <strong className="flip-name">{c.name}</strong>
              </span>
              <span className="flip-face flip-back">
                <strong className="flip-name">{c.name}</strong>
                <span>{c.look}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
