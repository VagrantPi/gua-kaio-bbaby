import { Component, lazy, Suspense, useRef, type ReactNode } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, SplitText } from '../lib/gsap'
import { useMotionTier } from '../hooks/useMotionTier'
import type { Cat } from '../lib/content'
import type { Photo } from '../lib/photos'
import { Hero2D } from './Hero2D'
import './hero.css'

const Hero3D = lazy(() => import('./Hero3D'))

const HERO_PHOTOS = ['1000012824.jpg', '1000012838.jpg'] // 呱呱、糕糕

function pickHeroPhotos(photos: Photo[]): Photo[] {
  const picked = HERO_PHOTOS.map((n) => photos.find((p) => p.name === n))
  return picked.every(Boolean) ? (picked as Photo[]) : photos.slice(0, 2)
}

// 3D 載入失敗或 WebGL 建立失敗時退回 2D，不讓整頁白屏
class Fallback2D extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function Hero({ cats, photos }: { cats: Cat[]; photos: Photo[] }) {
  const tier = useMotionTier()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const heroPhotos = pickHeroPhotos(photos)
  const [a, b] = cats

  useGSAP(
    () => {
      SplitText.create(titleRef.current, {
        type: 'chars',
        charsClass: 'hero-char',
        autoSplit: true,
        onSplit: (self) =>
          tier === 'reduced'
            ? undefined
            : gsap.from(self.chars, {
                yPercent: -160,
                scale: 0.2,
                rotation: () => gsap.utils.random(-40, 40),
                opacity: 0,
                duration: 1.1,
                ease: 'elastic.out(1, 0.45)',
                stagger: 0.07,
                delay: 0.15,
              }),
      })
    },
    { dependencies: [tier] },
  )

  const flat = <Hero2D photos={heroPhotos} tier={tier} />

  return (
    <section className={`hero hero--${tier}`} aria-label="開場">
      {tier === 'full' ? (
        <Fallback2D fallback={flat}>
          <Suspense fallback={flat}>
            <Hero3D photos={heroPhotos} />
          </Suspense>
        </Fallback2D>
      ) : (
        flat
      )}
      <div className="hero-overlay">
        <h1 className="hero-title" ref={titleRef}>
          {a?.name ?? '呱呱'} &amp; {b?.name ?? '糕糕'}的日常
        </h1>
      </div>
      <div className="hero-scroll" aria-hidden="true">
        往下看看 ↓
      </div>
    </section>
  )
}
