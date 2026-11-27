import { useState } from 'react'
import { getMotionTier, type MotionTier } from '../lib/motionTier'

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null
    // 探測完立刻釋放，避免占用 WebGL context 配額（會擠掉 hero 的 R3F context）
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

let cached: MotionTier | undefined

function detect(): MotionTier {
  return (cached ??= getMotionTier({
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    webgl: hasWebGL(),
    cores: navigator.hardwareConcurrency,
    memoryGB: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
  }))
}

/** 僅供測試：清除模組層快取 */
export function __resetMotionTierCache(): void {
  cached = undefined
}

// 整個頁面生命週期只偵測一次（不監聽 reduced-motion 變化）
export function useMotionTier(): MotionTier {
  const [tier] = useState(detect)
  return tier
}
