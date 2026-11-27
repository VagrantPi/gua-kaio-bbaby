import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap } from '../lib/gsap'
import { useMotionTier } from '../hooks/useMotionTier'
import './effects.css'

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`

const PAW = [
  'M50 52C64 52 72 64 72 74C72 84 62 86 50 86C38 86 28 84 28 74C28 64 36 52 50 52Z',
  circle(26, 46, 8),
  circle(40, 30, 8.5),
  circle(60, 30, 8.5),
  circle(74, 46, 8),
].join('')
const HEART = 'M50 86C22 66 10 50 18 34C25 20 43 20 50 34C57 20 75 20 82 34C90 50 78 66 50 86Z'
const FISHBONE = [
  'M10 50L28 36L30 64Z', // 頭
  'M30 47H78V53H30Z', // 脊椎
  'M38 34h5v32h-5Z',
  'M50 36h5v28h-5Z',
  'M62 38h5v24h-5Z', // 魚刺
  'M78 50L94 36L89 50L94 64Z', // 尾巴
].join('')

// 區塊分隔：捲動時 貓掌 → 愛心 → 魚骨頭（scrub）；減少動態時停在貓掌
export function MorphIcon() {
  const ref = useRef<SVGSVGElement>(null)
  const tier = useMotionTier()
  useGSAP(
    () => {
      if (tier === 'reduced') return
      gsap
        .timeline({ scrollTrigger: { trigger: ref.current, start: 'top 90%', end: 'top 25%', scrub: 0.6 } })
        .to('path', { morphSVG: HEART, fill: '#FF8FB1', rotation: 12, transformOrigin: '50% 50%', ease: 'none' })
        .to('path', { morphSVG: FISHBONE, fill: '#8EC5FF', rotation: -6, ease: 'none' })
    },
    { scope: ref, dependencies: [tier] },
  )
  return (
    <div className="morph-divider" aria-hidden="true">
      <svg ref={ref} className="morph-icon" viewBox="0 0 100 100">
        <path d={PAW} fill="#C3A6FF" />
      </svg>
    </div>
  )
}
