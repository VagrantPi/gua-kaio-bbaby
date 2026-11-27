import { renderHook } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { __resetMotionTierCache, useMotionTier } from './useMotionTier'

beforeEach(() => {
  __resetMotionTierCache()
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
})

it('多次呼叫只探測一次 WebGL，並釋放探測用 context', () => {
  const lose = vi.fn()
  const getContext = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({ getExtension: () => ({ loseContext: lose }) } as never)
  const a = renderHook(() => useMotionTier()).result.current
  const b = renderHook(() => useMotionTier()).result.current
  expect(a).toBe(b)
  expect(getContext).toHaveBeenCalledTimes(1)
  expect(lose).toHaveBeenCalledTimes(1)
  getContext.mockRestore()
})
