import { useEffect, useRef, type CSSProperties } from 'react'
import { useGSAP } from '@gsap/react'
import { Flip, gsap } from '../lib/gsap'
import { useMotionTier } from '../hooks/useMotionTier'
import { srcAtWidth, type Photo } from '../lib/photos'
import './lightbox.css'

// 開啟者（照片牆縮圖按鈕）以 data-photo 標記，用來 Flip 起點與還原焦點
const findThumb = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-photo]')].find((el) => el.dataset.photo === name)

export function Lightbox({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const tier = useMotionTier()
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const { w, h } = photo.picture.img

  // 焦點移入、鎖捲動；卸載時還原焦點與捲動
  useEffect(() => {
    const opener = findThumb(photo.name) ?? (document.activeElement as HTMLElement | null)
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    html.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      html.style.overflow = prevOverflow
      opener?.focus()
    }
  }, [photo.name])

  useGSAP(
    () => {
      if (tier === 'reduced') return
      gsap.from(rootRef.current, { backgroundColor: 'rgba(58, 42, 64, 0)', duration: 0.4 })
      const thumb = findThumb(photo.name)?.querySelector('img')
      if (!thumb || !frameRef.current) return
      const vars = Flip.fit(frameRef.current, thumb, { scale: true, getVars: true }) as gsap.TweenVars
      gsap.from(frameRef.current, { ...vars, duration: 0.55, ease: 'power3.out' })
    },
    { scope: rootRef, dependencies: [photo.name, tier] },
  )

  return (
    <div
      ref={rootRef}
      className={`lightbox lightbox--${tier}`}
      role="dialog"
      aria-modal="true"
      aria-label="照片大圖"
      tabIndex={-1}
      data-lenis-prevent
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
        // 對話框內只有一個可聚焦元素：Tab 留在關閉鈕
        if (e.key === 'Tab') {
          e.preventDefault()
          closeRef.current?.focus()
        }
      }}
    >
      <div
        ref={frameRef}
        className="lightbox-frame"
        // 寬度算式放 CSS：inline 的 width: min() 會讓 Flip 算出 scaleX = 1
        style={{ '--ratio': w / h } as CSSProperties}
      >
        <img className="lightbox-img" src={srcAtWidth(photo, 1600)} width={w} height={h} alt="" />
      </div>
      <button ref={closeRef} type="button" className="lightbox-close" onClick={onClose} aria-label="關閉大圖">
        ✕
      </button>
    </div>
  )
}
