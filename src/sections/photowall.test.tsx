import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PhotoWall } from './PhotoWall'
import { burstConfetti } from '../effects/Confetti'
import { loadPhotos, type Photo } from '../lib/photos'

const motion = vi.hoisted(() => ({ tier: 'full' }))
vi.mock('../hooks/useMotionTier', () => ({ useMotionTier: () => motion.tier }))

const photo = (i: number): Photo => ({
  name: `p${i}.jpg`,
  picture: {
    sources: { webp: `/p${i}-480.webp 480w, /p${i}-960.webp 960w, /p${i}-1600.webp 1600w` },
    img: { src: `/p${i}.jpg`, w: 4, h: 3 },
  },
})
const many = Array.from({ length: 25 }, (_, i) => photo(i))

// 換掉 setup 的空 IntersectionObserver，抓 callback 來手動觸發
let ioCallback: IntersectionObserverCallback | undefined
const OriginalIO = globalThis.IntersectionObserver
beforeEach(() => {
  ioCallback = undefined
  globalThis.IntersectionObserver = class {
    constructor(cb: IntersectionObserverCallback) {
      ioCallback = cb
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof IntersectionObserver
})
afterEach(() => {
  cleanup()
  motion.tier = 'full'
  globalThis.IntersectionObserver = OriginalIO
  vi.useRealTimers()
  document.querySelectorAll('.confetti').forEach((n) => n.remove())
})

const fireSentinel = () =>
  act(() => ioCallback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver))

describe('PhotoWall', () => {
  it('真實 assets：10 張照片、10 個 img，無說明文字', () => {
    const photos = loadPhotos()
    // 每張都要經 imagetools 轉成 picture（大寫 .JPG 曾漏掉，變成字串 URL）
    for (const p of photos) expect(p.picture.sources.webp).toContain('480w')
    expect(photos).toHaveLength(10)
    const { container } = render(<PhotoWall photos={photos} />)
    const imgs = container.querySelectorAll('.wall img')
    expect(imgs).toHaveLength(10)
    expect(container.querySelector('figcaption')).toBeNull()
    for (const img of imgs) {
      expect(img).toHaveAttribute('loading', 'lazy')
      expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)
      expect(Number(img.getAttribute('height'))).toBeGreaterThan(0)
    }
  })

  it('每批 20 張，sentinel 進入視窗才載入下一批', () => {
    const { container } = render(<PhotoWall photos={many} />)
    expect(container.querySelectorAll('.wall img')).toHaveLength(20)
    expect(container.querySelector('source')?.getAttribute('srcset')).toContain('480w')
    fireSentinel()
    expect(container.querySelectorAll('.wall img')).toHaveLength(25)
  })
})

describe('拍立得照片堆', () => {
  it('切換亂丟／排整齊，亂丟時照片變成可拖的拍立得', () => {
    const { container } = render(<PhotoWall photos={many.slice(0, 3)} />)
    const toggle = screen.getByRole('button', { name: '亂丟' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(toggle)
    expect(container.querySelector('.wall')).toHaveClass('wall--pile')
    expect(screen.getByRole('button', { name: '排整齊' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: '排整齊' }))
    expect(container.querySelector('.wall')).not.toHaveClass('wall--pile')
  })

  it('亂丟時點照片仍開大圖', () => {
    render(<PhotoWall photos={many.slice(0, 3)} />)
    fireEvent.click(screen.getByRole('button', { name: '亂丟' }))
    fireEvent.click(screen.getAllByRole('button', { name: /放大第/ })[0])
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('亂丟時不再自動載入下一批', () => {
    const { container } = render(<PhotoWall photos={many} />)
    fireEvent.click(screen.getByRole('button', { name: '亂丟' }))
    expect(container.querySelector('.wall-sentinel')).toBeNull()
  })

  it('reduced 動態等級沒有切換鈕', () => {
    motion.tier = 'reduced'
    render(<PhotoWall photos={many.slice(0, 3)} />)
    expect(screen.queryByRole('button', { name: '亂丟' })).toBeNull()
  })
})

describe('Lightbox', () => {
  it('點照片開啟對話框、焦點移入，Esc 關閉並還原焦點', () => {
    render(<PhotoWall photos={many.slice(0, 3)} />)
    const thumb = screen.getAllByRole('button', { name: /放大第/ })[1]
    thumb.focus()
    fireEvent.click(thumb)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog.querySelector('img')).toHaveAttribute('src', '/p1-1600.webp')
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    expect(document.documentElement.style.overflow).toBe('hidden')
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(thumb)
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('點背景關閉，點圖片不關閉', () => {
    render(<PhotoWall photos={many.slice(0, 1)} />)
    fireEvent.click(screen.getByRole('button', { name: /放大第/ }))
    fireEvent.click(screen.getByRole('dialog').querySelector('img')!)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('dialog'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Lightbox 切換照片', () => {
  const shownSrc = () => screen.getByRole('dialog').querySelector('.lightbox-img')!.getAttribute('src')

  it('左右方向鍵與按鈕切換照片，頭尾循環', () => {
    render(<PhotoWall photos={many.slice(0, 3)} />)
    fireEvent.click(screen.getAllByRole('button', { name: /放大第/ })[1])
    const dialog = screen.getByRole('dialog')
    fireEvent.keyDown(dialog, { key: 'ArrowRight' })
    expect(shownSrc()).toBe('/p2-1600.webp')
    fireEvent.keyDown(dialog, { key: 'ArrowRight' })
    expect(shownSrc()).toBe('/p0-1600.webp')
    fireEvent.click(screen.getByRole('button', { name: '上一張' }))
    expect(shownSrc()).toBe('/p2-1600.webp')
    fireEvent.click(screen.getByRole('button', { name: '下一張' }))
    expect(shownSrc()).toBe('/p0-1600.webp')
  })

  it('換照片時換一個新的 img，不會在新圖載入前顯示上一張', () => {
    render(<PhotoWall photos={many.slice(0, 3)} />)
    fireEvent.click(screen.getAllByRole('button', { name: /放大第/ })[0])
    const before = screen.getByRole('dialog').querySelector('.lightbox-img')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' })
    expect(screen.getByRole('dialog').querySelector('.lightbox-img')).not.toBe(before)
  })

  it('預先載入前後兩張大圖', () => {
    render(<PhotoWall photos={many.slice(0, 3)} />)
    fireEvent.click(screen.getAllByRole('button', { name: /放大第/ })[0])
    for (const src of ['/p1-1600.webp', '/p2-1600.webp']) {
      expect(document.head.querySelector(`link[rel="preload"][href="${src}"]`)).not.toBeNull()
    }
  })

  it('只有一張照片時沒有上一張／下一張', () => {
    render(<PhotoWall photos={many.slice(0, 1)} />)
    fireEvent.click(screen.getByRole('button', { name: /放大第/ }))
    expect(screen.queryByRole('button', { name: '下一張' })).toBeNull()
    expect(screen.queryByRole('button', { name: '上一張' })).toBeNull()
  })

  it('Tab 只在對話框的按鈕間循環', () => {
    render(<PhotoWall photos={many.slice(0, 3)} />)
    fireEvent.click(screen.getAllByRole('button', { name: /放大第/ })[0])
    const dialog = screen.getByRole('dialog')
    const seen = new Set<string>()
    for (let i = 0; i < 4; i++) {
      fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
      expect(dialog).toContainElement(document.activeElement as HTMLElement)
      seen.add(document.activeElement!.getAttribute('aria-label')!)
    }
    expect(seen).toEqual(new Set(['上一張', '下一張', '關閉大圖']))
  })

  it('換過照片後關閉，焦點回到目前那張的縮圖', () => {
    render(<PhotoWall photos={many.slice(0, 3)} />)
    const thumbs = screen.getAllByRole('button', { name: /放大第/ })
    fireEvent.click(thumbs[0])
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' })
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(document.activeElement).toBe(thumbs[1])
  })
})

describe('burstConfetti', () => {
  it('加入約 30 顆粒子，1.5 秒後移除', () => {
    vi.useFakeTimers()
    burstConfetti(100, 100)
    const bits = document.body.querySelectorAll('.confetti > *')
    expect(bits.length).toBeGreaterThanOrEqual(25)
    expect(bits.length).toBeLessThanOrEqual(35)
    vi.advanceTimersByTime(1600)
    expect(document.body.querySelector('.confetti')).toBeNull()
  })

  it('prefers-reduced-motion 時不噴', () => {
    const original = window.matchMedia
    window.matchMedia = (q: string) => ({ ...original(q), matches: q.includes('reduce') })
    burstConfetti(100, 100)
    window.matchMedia = original
    expect(document.body.querySelector('.confetti')).toBeNull()
  })
})
