import { useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { useMotionTier } from '../hooks/useMotionTier'
import { paginate, type Photo } from '../lib/photos'
import { Lightbox } from '../components/Lightbox'
import { burstConfetti } from '../effects/Confetti'
import './sections.css'

const BATCH = 20

export function PhotoWall({ photos }: { photos: Photo[] }) {
  const tier = useMotionTier()
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<Photo | null>(null)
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

  const openPhoto = (p: Photo, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    if (tier !== 'reduced') burstConfetti(r.left + r.width / 2, r.top + r.height / 2)
    setOpen(p)
  }

  return (
    <section className="section photo-wall" aria-label="照片牆">
      <h2 className="section-title">照片牆</h2>
      <div className={`wall wall--${tier}`} ref={wallRef}>
        {shown.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className="wall-item"
            data-photo={p.name}
            aria-label={`放大第 ${i + 1} 張照片`}
            onClick={(e) => openPhoto(p, e.currentTarget)}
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
      {hasMore && <div ref={sentinelRef} className="wall-sentinel" aria-hidden="true" />}
      {open && <Lightbox photo={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
