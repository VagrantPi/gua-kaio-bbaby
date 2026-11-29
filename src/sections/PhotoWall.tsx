import { useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { Draggable, Flip, gsap, ScrollTrigger } from '../lib/gsap'
import { useMotionTier } from '../hooks/useMotionTier'
import { paginate, type Photo } from '../lib/photos'
import { Lightbox } from '../components/Lightbox'
import { burstConfetti } from '../effects/Confetti'
import { scatter } from '../lib/scatter'
import './sections.css'

const BATCH = 20

export function PhotoWall({ photos }: { photos: Photo[] }) {
  const tier = useMotionTier()
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const [pile, setPile] = useState(false)
  const flipFrom = useRef<Flip.FlipState | null>(null)
  const wallRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const shown = paginate(photos, page, BATCH)
  const hasMore = shown.length < photos.length

  // sentinel 進入視窗就載下一批；載完後重新 observe，仍在視窗內會再觸發
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore) return
    const io = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setPage((p) => p + 1),
      { rootMargin: '400px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, shown.length])

  // 只對最新一批建立飛入（隨機方向、輕微旋轉）
  useGSAP(
    () => {
      if (tier === 'reduced' || !wallRef.current) return
      const fresh = gsap.utils.toArray<HTMLElement>('.wall-item', wallRef.current).slice(page * BATCH)
      for (const el of fresh) {
        const side = Math.random() < 0.5 ? -1 : 1
        gsap.from(el, {
          x: side * gsap.utils.random(60, 160),
          y: gsap.utils.random(60, 140),
          rotation: gsap.utils.random(-10, 10),
          scale: 0.85,
          opacity: 0,
          duration: 0.8,
          ease: 'back.out(1.5)',
          scrollTrigger: { trigger: el, start: 'top 95%', once: true },
        })
      }
      ScrollTrigger.refresh()
    },
    { scope: wallRef, dependencies: [page, tier] },
  )

  // 切換前先記下每張的位置，渲染完再從那裡飛過去
  const togglePile = () => {
    const items = gsap.utils.toArray<HTMLElement>('.wall-item', wallRef.current)
    // 還沒捲到、飛入動畫沒播的照片直接跳到定位，免得卡在透明狀態
    for (const t of gsap.getTweensOf(items)) {
      t.progress(1) // 先跳到結尾再砍：ScrollTrigger.kill() 會連動畫一起砍掉
      t.scrollTrigger?.kill()
      t.kill()
    }
    flipFrom.current = Flip.getState(items)
    setPile((v) => !v)
  }

  useGSAP(
    () => {
      const wall = wallRef.current
      const from = flipFrom.current
      if (!wall || !from) return
      flipFrom.current = null
      const items = gsap.utils.toArray<HTMLElement>('.wall-item', wall)
      if (pile) {
        const sizes = items.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }))
        const spots = scatter(sizes, wall.clientWidth, wall.clientHeight)
        items.forEach((el, i) => gsap.set(el, spots[i]))
        // 按鈕預設被 Draggable 當成「可點元素」而不給拖，要關掉；沒拖動的點一下仍會觸發 onClick
        Draggable.create(items, { type: 'x,y', bounds: wall, inertia: true, minimumMovement: 6, clickableTest: () => false })
      } else {
        for (const el of items) {
          Draggable.get(el)?.kill()
          gsap.set(el, { clearProps: 'all' })
          el.style.transition = 'none' // 關掉 CSS 過渡，才讀得到歪斜的終值，不是過渡中的角度
          // 回到 CSS 原本的歪斜角度；Flip 會把它當成終點，飛回來時就是歪的
          const tilt = getComputedStyle(el).rotate
          gsap.set(el, { rotation: tilt === 'none' ? 0 : tilt })
        }
      }
      Flip.from(from, { duration: 0.7, ease: 'back.out(1.2)', stagger: 0.03 })
    },
    { scope: wallRef, dependencies: [pile] },
  )

  const openPhoto = (i: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    if (tier !== 'reduced') burstConfetti(r.left + r.width / 2, r.top + r.height / 2)
    setOpen(i)
  }

  return (
    <section className="section photo-wall" aria-label="照片牆">
      <h2 className="section-title">照片牆</h2>
      {tier !== 'reduced' && (
        <div className="wall-tools">
          <button type="button" className="wall-toggle" aria-pressed={pile} onClick={togglePile}>
            {pile ? '排整齊' : '亂丟'}
          </button>
        </div>
      )}
      <div className={`wall wall--${tier}${pile ? ' wall--pile' : ''}`} ref={wallRef}>
        {shown.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className="wall-item"
            data-photo={p.name}
            aria-label={`放大第 ${i + 1} 張照片`}
            onClick={(e) => openPhoto(i, e.currentTarget)}
          >
            <picture>
              <source
                type="image/webp"
                srcSet={p.picture.sources.webp}
                sizes="(max-width: 700px) calc(50vw - 24px), (max-width: 1100px) calc(33vw - 24px), 340px"
              />
              <img src={p.picture.img.src} width={p.picture.img.w} height={p.picture.img.h} alt="" loading="lazy" />
            </picture>
          </button>
        ))}
      </div>
      {hasMore && !pile && <div ref={sentinelRef} className="wall-sentinel" aria-hidden="true" />}
      {open !== null && <Lightbox photos={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  )
}
