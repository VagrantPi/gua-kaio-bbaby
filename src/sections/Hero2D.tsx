import { useEffect, useRef, type RefObject } from 'react'
import type { MotionTier } from '../lib/motionTier'
import type { Photo } from '../lib/photos'
import type { Tilt } from '../lib/tilt'

// 毛線球與小魚乾的 CSS 版小物（裝飾用）
const BITS = [
  { kind: 'yarn', color: 'var(--pink)', x: '8%', y: '22%', s: 46 },
  { kind: 'fish', color: 'var(--sky)', x: '84%', y: '18%', s: 54 },
  { kind: 'yarn', color: 'var(--mint)', x: '88%', y: '70%', s: 40 },
  { kind: 'fish', color: 'var(--lavender)', x: '6%', y: '76%', s: 48 },
  { kind: 'yarn', color: 'var(--cream)', x: '50%', y: '88%', s: 34 },
  { kind: 'yarn', color: 'var(--lavender)', x: '70%', y: '8%', s: 28 },
]

type Props = { photos: Photo[]; tier: MotionTier; tilt?: RefObject<Tilt | null> }

export function Hero2D({ photos, tier, tilt }: Props) {
  const cardsRef = useRef<HTMLDivElement>(null)

  // 手機陀螺儀：照片卡跟著傾斜（平滑跟隨，避免感測器抖動）
  useEffect(() => {
    if (!tilt) return
    let id = 0
    let x = 0
    let y = 0
    const loop = () => {
      const t = tilt.current
      const el = cardsRef.current
      if (t && el) {
        x += (t.x - x) * 0.25
        y += (t.y - y) * 0.25
        el.style.transform = `translate3d(${x * 16}px, ${y * 16}px, 0) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`
      }
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [tilt])

  return (
    <div className={`hero2d ${tier === 'reduced' ? '' : 'hero2d--float'}`}>
      {BITS.map((b, i) => (
        <span
          key={i}
          className={`hero-bit hero-bit--${b.kind}`}
          aria-hidden="true"
          style={{ left: b.x, top: b.y, width: b.s, height: b.s, background: b.color, animationDelay: `${i * -0.7}s` }}
        />
      ))}
      <div className="hero2d-cards" ref={cardsRef}>
        {photos.map((p, i) => (
          <picture key={p.name} className={`hero-card hero-card--${i}`}>
            <source type="image/webp" srcSet={p.picture.sources.webp} sizes="(max-width: 600px) 42vw, 300px" />
            <img src={p.picture.img.src} width={p.picture.img.w} height={p.picture.img.h} alt="貓咪照片" />
          </picture>
        ))}
      </div>
    </div>
  )
}
