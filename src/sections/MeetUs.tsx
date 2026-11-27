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
          <h3 key={c.id} className="flip-wrap">
            <button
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
                  <span className="flip-name">{c.name}</span>
                  <span className="flip-tip" aria-hidden="true">點我翻面</span>
                </span>
                <span className="flip-face flip-back">
                  <span className="flip-name" aria-hidden="true">{c.name}</span>
                  <span className="flip-look">{c.look}</span>
                </span>
              </span>
            </button>
          </h3>
        ))}
      </div>
    </section>
  )
}
