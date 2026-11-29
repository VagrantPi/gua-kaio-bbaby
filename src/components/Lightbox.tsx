import { useEffect, useRef, type CSSProperties } from 'react'
import { preload } from 'react-dom'
import { useGSAP } from '@gsap/react'
import { Draggable, Flip, gsap } from '../lib/gsap'
import { useMotionTier } from '../hooks/useMotionTier'
import { useDeviceTilt } from '../hooks/useDeviceTilt'
import { srcAtWidth, type Photo } from '../lib/photos'
import type { Tilt } from '../lib/tilt'
import './lightbox.css'

// 開啟者（照片牆縮圖按鈕）以 data-photo 標記，用來 Flip 起點與還原焦點
const findThumb = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-photo]')].find((el) => el.dataset.photo === name)

const SWIPE_PX = 80 // 左右拖超過這麼多就換照片
const DISMISS_PX = 120 // 往下拖超過這麼多就關閉
const DIM = 0.78 // 背景遮罩的不透明度，與 lightbox.css 一致
const clamp = (v: number) => Math.max(-1, Math.min(1, v))

type Props = { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void }

export function Lightbox({ photos, index, onIndex, onClose }: Props) {
  const photo = photos[index]
  const tier = useMotionTier()
  const motion = tier !== 'reduced'
  const many = photos.length > 1
  const { tilt } = useDeviceTilt(motion)
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const shownName = useRef(photo.name)
  shownName.current = photo.name
  const enterDir = useRef(0) // 上次換照片的方向，給進場動畫用
  const shownIndex = useRef(index)
  const dragging = useRef(false)
  const draggedAt = useRef(0)
  const { w, h } = photo.picture.img

  // 先載好前後兩張，滑過去時通常已經在快取裡
  if (many) {
    for (const d of [-1, 1]) preload(srcAtWidth(photos[(index + d + photos.length) % photos.length], 1600), { as: 'image' })
  }

  const go = (d: 1 | -1) => {
    if (!many) return
    enterDir.current = d
    onIndex((index + d + photos.length) % photos.length)
  }
  // Draggable 只建立一次，透過 ref 拿到最新的 go / onClose
  const latest = useRef({ go, onClose })
  latest.current = { go, onClose }

  // 焦點移入、鎖捲動；關閉時還原捲動，焦點回到目前這張的縮圖
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    html.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      html.style.overflow = prevOverflow
      ;(findThumb(shownName.current) ?? opener)?.focus()
    }
  }, [])

  // 開啟：從縮圖飛大；並讓大圖可以左右滑換照片、往下甩關閉
  useGSAP(
    () => {
      const root = rootRef.current
      const frame = frameRef.current
      if (!motion || !root || !frame) return
      const dim = (down: number) => (root.style.backgroundColor = `rgba(58, 42, 64, ${DIM * (1 - Math.min(down / 500, 0.8))})`)
      Draggable.create(frame, {
        type: 'x,y',
        lockAxis: true, // 先往哪個方向動就鎖哪個軸：左右是換照片，上下是關閉
        minimumMovement: 6,
        onPress: () => void (dragging.current = true),
        onDrag() {
          const down = Math.max(0, this.y)
          gsap.set(frame, { rotation: this.x * 0.04, scale: 1 - Math.min(down / 1200, 0.25) })
          dim(down)
        },
        onDragEnd: () => void (draggedAt.current = Date.now()),
        onRelease() {
          dragging.current = false
          if (this.y > DISMISS_PX) {
            gsap.to(frame, { y: innerHeight, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: () => latest.current.onClose() })
            gsap.to(root, { backgroundColor: 'rgba(58, 42, 64, 0)', duration: 0.3 })
            return
          }
          if (many && Math.abs(this.x) > SWIPE_PX) return latest.current.go(this.x < 0 ? 1 : -1) // 往左甩看下一張
          gsap.to(frame, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.45, ease: 'back.out(1.6)' })
          dim(0)
        },
      })

      // 飛大動畫要在 Draggable 建好之後才開始，否則會被它停在起點
      gsap.from(root, { backgroundColor: 'rgba(58, 42, 64, 0)', duration: 0.4 })
      const thumb = findThumb(photo.name)?.querySelector('img')
      if (thumb) {
        const vars = Flip.fit(frame, thumb, { scale: true, getVars: true }) as gsap.TweenVars
        gsap.from(frame, { ...vars, duration: 0.55, ease: 'power3.out' })
      }
    },
    { scope: rootRef, dependencies: [tier] },
  )

  // 換照片：新照片從另一側滑進來、從下方浮起
  useGSAP(
    () => {
      if (shownIndex.current === index) return
      shownIndex.current = index
      const frame = frameRef.current
      if (!motion || !frame) return
      const d = enterDir.current
      gsap.fromTo(
        frame,
        { x: d * 140, y: 0, rotation: d * 8, scale: 0.88, opacity: 0 },
        { x: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.4)' },
      )
      if (rootRef.current) rootRef.current.style.backgroundColor = ''
    },
    { dependencies: [index] },
  )

  // 閃亮卡片：手機跟著陀螺儀、桌面跟著滑鼠傾斜，光澤跟著角度移動；拖曳中回正
  useEffect(() => {
    const card = cardRef.current
    if (!motion || !card) return
    let pointer: Tilt | null = null
    const cur = { x: 0, y: 0 }
    let raf = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = card.getBoundingClientRect()
      pointer = { x: clamp((e.clientX - r.left) / r.width * 2 - 1), y: clamp((e.clientY - r.top) / r.height * 2 - 1) }
    }
    const loop = () => {
      const t = dragging.current ? null : (tilt.current ?? pointer)
      cur.x += ((t?.x ?? 0) - cur.x) * 0.15
      cur.y += ((t?.y ?? 0) - cur.y) * 0.15
      card.style.setProperty('--tx', cur.x.toFixed(3))
      card.style.setProperty('--ty', cur.y.toFixed(3))
      raf = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', onMove)
    loop()
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [motion, tilt])

  return (
    <div
      ref={rootRef}
      className={`lightbox lightbox--${tier}`}
      role="dialog"
      aria-modal="true"
      aria-label="照片大圖"
      tabIndex={-1}
      data-lenis-prevent
      // 拖完放開在背景上也會觸發 click，剛拖過就不算點背景
      onClick={(e) => e.target === e.currentTarget && Date.now() - draggedAt.current > 300 && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
        // Tab 只在對話框的按鈕間循環
        if (e.key === 'Tab') {
          e.preventDefault()
          const buttons = [...e.currentTarget.querySelectorAll('button')]
          const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
          buttons[(at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus()
        }
      }}
    >
      <div
        ref={frameRef}
        className={`lightbox-frame${many ? ' lightbox-frame--stack' : ''}`}
        // 寬度算式放 CSS：inline 的 width: min() 會讓 Flip 算出 scaleX = 1
        style={{ '--ratio': w / h } as CSSProperties}
      >
        <div ref={cardRef} className="lightbox-card">
          {/* key：換照片就換新的 img；沿用舊的會在新圖載入前一直顯示上一張 */}
          <img key={photo.name} className="lightbox-img" src={srcAtWidth(photo, 1600)} width={w} height={h} alt="" draggable={false} />
          <span className="lightbox-shine" aria-hidden="true" />
        </div>
      </div>
      {many && (
        <>
          <button type="button" className="lightbox-nav lightbox-nav--prev" onClick={() => go(-1)} aria-label="上一張">
            ‹
          </button>
          <button type="button" className="lightbox-nav lightbox-nav--next" onClick={() => go(1)} aria-label="下一張">
            ›
          </button>
        </>
      )}
      <button ref={closeRef} type="button" className="lightbox-close" onClick={onClose} aria-label="關閉大圖">
        ✕
      </button>
    </div>
  )
}
