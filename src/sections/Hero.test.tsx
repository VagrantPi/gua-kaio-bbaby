import { render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Hero } from './Hero'
import { __resetMotionTierCache } from '../hooks/useMotionTier'
import type { Photo } from '../lib/photos'

const photo = (name: string): Photo => ({
  name,
  picture: { sources: { webp: `/${name}-960.webp 960w` }, img: { src: `/${name}`, w: 4, h: 3 } },
})
const photos = ['a.jpg', '1000012824.jpg', 'b.jpg', '1000012838.jpg'].map(photo)
const cats = [
  { id: 'guagua' as const, name: '呱呱', look: '賓士貓', color: '#000' },
  { id: 'gaogao' as const, name: '糕糕', look: '白色英國短毛貓', color: '#fff' },
]
const original = window.matchMedia
afterEach(() => {
  __resetMotionTierCache()
  window.matchMedia = original
})

describe('Hero', () => {
  it('reduced：2D、不漂浮、無 canvas，標題與指定兩張照片', () => {
    window.matchMedia = (q: string) => ({ ...original(q), matches: q.includes('reduce') })
    const { container } = render(<Hero cats={cats} photos={photos} />)
    expect(container.querySelector('.hero--reduced')).not.toBeNull()
    expect(container.querySelector('.hero2d--float')).toBeNull()
    expect(container.querySelector('canvas')).toBeNull()
    expect(container.querySelector('h1')?.textContent).toBe('呱呱 & 糕糕的日常')
    expect([...container.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([
      '/1000012824.jpg',
      '/1000012838.jpg',
    ])
  })

  it('無 WebGL（lite）：2D 漂浮版；缺指定照片時用前兩張', () => {
    const { container } = render(<Hero cats={cats} photos={[photo('x.jpg'), photo('y.jpg'), photo('z.jpg')]} />)
    expect(container.querySelector('.hero--lite .hero2d--float')).not.toBeNull()
    expect([...container.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual(['/x.jpg', '/y.jpg'])
  })
})
