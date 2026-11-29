import { useRef, useState, type PointerEvent } from 'react'
import { floatHeart } from '../effects/Confetti'
import { useMotionTier } from '../hooks/useMotionTier'
import type { Cat } from '../lib/content'
import { addPet, PET_STEP_DRAG_PX, PET_STEP_HOVER_PX, readPets } from '../lib/pets'
import './sections.css'

const MOVE_IS_PET_PX = 8 // 按住後移動超過這個距離，就不算點擊翻面

// hover：桌面滑鼠沒按住、只是在徽章上來回移動
type Stroke = { x: number; y: number; dist: number; moved: boolean; hover: boolean }

export function MeetUs({ cats }: { cats: Cat[] }) {
  const tier = useMotionTier()
  const [flipped, setFlipped] = useState<string[]>([])
  const [pets, setPets] = useState<Record<string, number>>(() => Object.fromEntries(cats.map((c) => [c.id, readPets(c.id)])))
  const [petting, setPetting] = useState<string | null>(null)
  const stroke = useRef<Stroke | null>(null)
  const skipClick = useRef(false)

  const toggle = (id: string) => {
    if (skipClick.current) {
      skipClick.current = false
      return
    }
    setFlipped((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
  }

  const onDown = (e: PointerEvent) => {
    stroke.current = { x: e.clientX, y: e.clientY, dist: 0, moved: false, hover: false }
    skipClick.current = false
    // 按住後就算滑出徽章（摸的時候徽章還會晃）也繼續算，直到放開
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onMove = (id: string) => (e: PointerEvent) => {
    if (!stroke.current && e.pointerType === 'mouse' && e.buttons === 0) {
      stroke.current = { x: e.clientX, y: e.clientY, dist: 0, moved: false, hover: true }
    }
    const s = stroke.current
    if (!s) return
    s.dist += Math.hypot(e.clientX - s.x, e.clientY - s.y)
    s.x = e.clientX
    s.y = e.clientY
    if (!s.moved && s.dist > MOVE_IS_PET_PX) {
      s.moved = true
      setPetting(id)
    }
    const step = s.hover ? PET_STEP_HOVER_PX : PET_STEP_DRAG_PX
    while (s.dist >= step) {
      s.dist -= step
      setPets((p) => ({ ...p, [id]: addPet(id) }))
      if (tier !== 'reduced') floatHeart(e.clientX, e.clientY)
    }
  }

  const onUp = () => {
    const s = stroke.current
    if (s?.moved && !s.hover) skipClick.current = true // 按住摸完放開時不要順便翻面
    stroke.current = null
    setPetting(null)
  }

  // 只有懸停摸摸在離開徽章時結束；按住的那種由 pointer capture 撐到放開
  const onLeave = () => {
    if (stroke.current?.hover) onUp()
  }

  return (
    <section className="section meet" aria-label="認識我們">
      <h2 className="section-title">認識我們</h2>
      <div className="meet-cards">
        {cats.map((c) => (
          <h3 key={c.id} className="flip-wrap">
            <button
              type="button"
              className={`flip${flipped.includes(c.id) ? ' is-flipped' : ''}${petting === c.id ? ' is-petting' : ''}`}
              aria-pressed={flipped.includes(c.id)}
              onClick={() => toggle(c.id)}
            >
              <span className="flip-inner">
                <span className="flip-face flip-front" style={{ ['--cat' as string]: c.color }}>
                  <span
                    className="cat-badge"
                    aria-hidden="true"
                    onPointerDown={onDown}
                    onPointerMove={onMove(c.id)}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    onPointerLeave={onLeave}
                  >
                    {c.name.charAt(0)}
                  </span>
                  <span className="flip-name">{c.name}</span>
                  <span className="flip-tip" aria-live="polite">
                    {pets[c.id] ? `${c.name}被摸了 ${pets[c.id]} 下` : '滑滑頭摸摸我・點我翻面'}
                  </span>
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
