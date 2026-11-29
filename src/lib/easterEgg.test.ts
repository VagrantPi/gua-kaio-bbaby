import { describe, expect, it } from 'vitest'
import { createSequence, createTapCounter } from './easterEgg'

describe('createTapCounter', () => {
  it('2 秒內連點 5 下才觸發', () => {
    const tap = createTapCounter()
    expect([0, 300, 600, 900, 1200].map(tap)).toEqual([false, false, false, false, true])
  })
  it('第 5 下超過 2 秒不觸發', () => {
    const tap = createTapCounter()
    expect([0, 500, 1000, 1500, 2100].map(tap).at(-1)).toBe(false)
  })
  it('觸發後重新計算', () => {
    const tap = createTapCounter()
    ;[0, 1, 2, 3, 4].forEach(tap)
    expect(tap(5)).toBe(false)
  })
})

describe('createSequence', () => {
  it('依序打 meow 觸發，中間打錯可以重來，大小寫都算', () => {
    const a = createSequence()
    expect(['m', 'e', 'o', 'w'].map(a).at(-1)).toBe(true)
    const b = createSequence()
    expect(['m', 'e', 'x', 'm', 'e', 'o', 'w'].map(b).at(-1)).toBe(true)
    const c = createSequence()
    expect(['M', 'E', 'O', 'W'].map(c).at(-1)).toBe(true)
    const d = createSequence()
    expect(['m', 'm', 'e', 'o', 'w'].map(d).at(-1)).toBe(true)
  })
})
