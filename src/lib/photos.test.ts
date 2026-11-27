import { describe, expect, it } from 'vitest'
import { isPhotoFile, paginate } from './photos'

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
