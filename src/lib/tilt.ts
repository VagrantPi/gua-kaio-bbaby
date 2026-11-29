export type Tilt = { x: number; y: number }

const FULL_DEG = 25 // 傾斜這麼多度就算到底

const clamp = (v: number) => Math.max(-1, Math.min(1, v))

// ponytail: 以直拿手機為準，橫拿時 beta/gamma 軸對調沒處理；要支援再依 screen.orientation.angle 換軸
export function orientationToTilt(beta: number, gamma: number, baseBeta: number): Tilt {
  return { x: clamp(gamma / FULL_DEG), y: clamp((beta - baseBeta) / FULL_DEG) }
}
