import type { Cat } from '../lib/content'
import './sections.css'

export function MeetUs({ cats }: { cats: Cat[] }) {
  return (
    <section className="section meet" aria-label="認識我們">
      <h2 className="section-title">認識我們</h2>
      <div className="meet-cards">
        {cats.map((c) => (
          <div key={c.id} className="flip" tabIndex={0}>
            <div className="flip-inner">
              <div className="flip-face flip-front" style={{ ['--cat' as string]: c.color }}>
                <span className="cat-badge" aria-hidden="true">
                  {c.name.charAt(0)}
                </span>
                <h3>{c.name}</h3>
              </div>
              <div className="flip-face flip-back">
                <h3>{c.name}</h3>
                <p>{c.look}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
