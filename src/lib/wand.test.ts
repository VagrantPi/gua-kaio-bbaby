import { describe, expect, it } from 'vitest'
import { attractOffset, pushImpulse } from './wand'

const len = ([x, y]: [number, number]) => Math.hypot(x, y)

describe('attractOffset', () => {
  it('沒有游標就不偏移', () => {
    expect(attractOffset([1, 1], null)).toEqual([0, 0])
  })
  it('朝游標方向偏移，且有上限', () => {
    const near = attractOffset([0, 0], [1, 0])
    expect(near[0]).toBeGreaterThan(0)
    expect(near[1]).toBeCloseTo(0)
    const far = attractOffset([0, 0], [0, -100])
    expect(len(far)).toBeLessThanOrEqual(1.2 + 1e-9)
    expect(far[1]).toBeLessThan(0)
  })
})

describe('pushImpulse', () => {
  it('從點擊位置往外推，越遠推得越小', () => {
    const close = pushImpulse([1, 0], [0, 0])
    const far = pushImpulse([3, 0], [0, 0])
    expect(close[0]).toBeGreaterThan(0)
    expect(close[1]).toBeCloseTo(0)
    expect(len(far)).toBeLessThan(len(close))
  })
  it('點在小物正上方也不會變成 NaN', () => {
    const [x, y] = pushImpulse([0, 0], [0, 0])
    expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true)
  })
})
