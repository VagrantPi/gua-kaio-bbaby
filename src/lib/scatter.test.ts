import { describe, expect, it } from 'vitest'
import { scatter } from './scatter'

describe('scatter', () => {
  it('每張都完整落在桌面內，角度在 ±12 度', () => {
    const sizes = [
      { w: 120, h: 150 },
      { w: 120, h: 90 },
      { w: 120, h: 200 },
    ]
    for (const rand of [() => 0, () => 0.999, Math.random]) {
      const spots = scatter(sizes, 360, 500, rand)
      expect(spots).toHaveLength(3)
      spots.forEach((s, i) => {
        expect(s.x).toBeGreaterThanOrEqual(0)
        expect(s.y).toBeGreaterThanOrEqual(0)
        expect(s.x + sizes[i].w).toBeLessThanOrEqual(360)
        expect(s.y + sizes[i].h).toBeLessThanOrEqual(500)
        expect(Math.abs(s.rotation)).toBeLessThanOrEqual(12)
      })
    }
  })

  it('照片比桌面大時貼在左上角，不會變負數', () => {
    expect(scatter([{ w: 500, h: 600 }], 360, 500, () => 0.5)).toEqual([{ x: 0, y: 0, rotation: 0 }])
  })
})
