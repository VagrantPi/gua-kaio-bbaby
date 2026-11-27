import { describe, expect, it } from 'vitest'
import { isPhotoFile, paginate, srcAtWidth, type Photo } from './photos'

describe('isPhotoFile', () => {
  it('接受大小寫副檔名', () => {
    for (const n of ['A.JPG', 'b.jpeg', 'c.PNG', 'd.webp']) expect(isPhotoFile(n)).toBe(true)
    expect(isPhotoFile('e.txt')).toBe(false)
  })
})

describe('paginate', () => {
  const items = [...Array(45).keys()]
  it('累積回傳每批 20 張', () => {
    expect(paginate(items, 0).length).toBe(20)
    expect(paginate(items, 1).length).toBe(40)
    expect(paginate(items, 2).length).toBe(45)
    expect(paginate(items, 9).length).toBe(45)
  })
})

describe('srcAtWidth', () => {
  const photo = (webp?: string): Photo => ({
    name: 'x.jpg',
    picture: { sources: webp ? { webp } : ({} as Record<string, string>), img: { src: '/fallback.jpg', w: 1, h: 1 } },
  })
  it('從 srcset 取 960w，沒有就回 fallback', () => {
    expect(srcAtWidth(photo('/a-480.webp 480w, /a-960.webp 960w, /a-1600.webp 1600w'), 960)).toBe('/a-960.webp')
    expect(srcAtWidth(photo('/a-480.webp 480w'), 960)).toBe('/fallback.jpg')
    expect(srcAtWidth(photo(), 960)).toBe('/fallback.jpg')
  })
})
