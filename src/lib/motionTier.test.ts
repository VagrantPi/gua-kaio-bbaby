import { describe, expect, it } from 'vitest'
import { getMotionTier } from './motionTier'

describe('getMotionTier', () => {
  it('reducedMotion 一律 reduced', () => {
    expect(getMotionTier({ reducedMotion: true, webgl: true, cores: 8, memoryGB: 8 })).toBe('reduced')
  })
  it('無 WebGL → lite', () => {
    expect(getMotionTier({ reducedMotion: false, webgl: false })).toBe('lite')
  })
  it('低核心數 → lite', () => {
    expect(getMotionTier({ reducedMotion: false, webgl: true, cores: 2 })).toBe('lite')
  })
  it('低記憶體 → lite', () => {
    expect(getMotionTier({ reducedMotion: false, webgl: true, memoryGB: 2 })).toBe('lite')
  })
  it('高規 → full', () => {
    expect(getMotionTier({ reducedMotion: false, webgl: true, cores: 8, memoryGB: 8 })).toBe('full')
  })
  it('未知核心與記憶體 → full', () => {
    expect(getMotionTier({ reducedMotion: false, webgl: true })).toBe('full')
  })
})
