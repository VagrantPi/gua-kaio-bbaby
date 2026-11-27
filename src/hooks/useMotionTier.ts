import { useState } from 'react'
import { getMotionTier, type MotionTier } from '../lib/motionTier'

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function detect(): MotionTier {
  return getMotionTier({
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    webgl: hasWebGL(),
    cores: navigator.hardwareConcurrency,
    memoryGB: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
  })
}

// 只在掛載時偵測一次（不監聽 reduced-motion 變化）
export function useMotionTier(): MotionTier {
  const [tier] = useState(detect)
  return tier
}
