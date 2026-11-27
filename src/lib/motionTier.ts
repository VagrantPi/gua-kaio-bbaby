export type MotionTier = 'full' | 'lite' | 'reduced'

export function getMotionTier(env: {
  reducedMotion: boolean
  webgl: boolean
  cores?: number
  memoryGB?: number
}): MotionTier {
  if (env.reducedMotion) return 'reduced'
  if (!env.webgl) return 'lite'
  if ((env.cores !== undefined && env.cores <= 4) || (env.memoryGB !== undefined && env.memoryGB <= 4)) {
    return 'lite'
  }
  return 'full'
}
