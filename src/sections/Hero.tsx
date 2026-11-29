import { Component, lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, SplitText } from '../lib/gsap'
import { TiltDebug } from '../components/TiltDebug'
import { useDeviceTilt } from '../hooks/useDeviceTilt'
import { createTapCounter, MEOW_EVENT } from '../lib/easterEgg'
import { useMotionTier } from '../hooks/useMotionTier'
import type { Cat } from '../lib/content'
import type { Photo } from '../lib/photos'
import { Hero2D } from './Hero2D'
import './hero.css'

const Hero3D = lazy(() => import('./Hero3D'))

const SHOW_TILT_DEBUG = new URLSearchParams(location.search).has('tilt-debug')

const HERO_PHOTOS =['1000012824.jpg', '1000012838.jpg'] // 呱呱、糕糕

function pickHeroPhotos(photos: Photo[]): Photo[] {
  const picked = HERO_PHOTOS.map((n) => photos.find((p) => p.name === n))
  return picked.every(Boolean) ? (picked as Photo[]) : photos.slice(0, 2)
}

// 3D 載入失敗或 WebGL 建立失敗時什麼都不畫，底下的 2D 版會一直留著，不讓整頁白屏
class Catch3D extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function Hero({ cats, photos }: { cats: Cat[]; photos: Photo[] }) {
  const tier = useMotionTier()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const heroPhotos = pickHeroPhotos(photos)
  const [a, b] = cats
  const [ready3d, setReady3d] = useState(false)
  const titleTaps = useRef(createTapCounter())
  // 隱藏彩蛋：標題 2 秒內連點 5 下
  const onTitleTap = () => {
    if (titleTaps.current(performance.now())) window.dispatchEvent(new Event(MEOW_EVENT))
  }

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

  const motion = tier !== 'reduced'
  const { tilt, status } = useDeviceTilt(motion)
  const flat = <Hero2D photos={heroPhotos} tier={tier} tilt={motion ? tilt : undefined} />

  return (
    <section className={`hero hero--${tier}`} aria-label="開場">
      {/* 3D 的照片貼圖載好之前先顯示 2D 版，避免手機上空白好幾秒 */}
      {(tier !== 'full' || !ready3d) && flat}
      {tier === 'full' && (
        <Catch3D>
          <Suspense fallback={null}>
            <Hero3D photos={heroPhotos} onReady={setReady3d} tilt={tilt} />
          </Suspense>
        </Catch3D>
      )}
      <div className="hero-overlay">
        <h1 className="hero-title" ref={titleRef} onClick={onTitleTap}>
          {a?.name ?? '呱呱'} &amp; {b?.name ?? '糕糕'}的日常
        </h1>
      </div>
      {SHOW_TILT_DEBUG && <TiltDebug tier={tier} tilt={tilt} status={status} />}
      <div className="hero-scroll" aria-hidden="true">
        往下看看 ↓
      </div>
    </section>
  )
}
