import { useEffect, useState, type RefObject } from 'react'
import type { TiltStatus } from '../hooks/useDeviceTilt'
import type { MotionTier } from '../lib/motionTier'
import type { Tilt } from '../lib/tilt'

// 網址加 ?tilt-debug 才會出現，用來在真手機上看陀螺儀有沒有資料
export function TiltDebug({ tier, tilt, status }: { tier: MotionTier; tilt: RefObject<Tilt | null>; status: RefObject<TiltStatus> }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [])
  const s = status.current
  const t = tilt.current
  const f = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(2))
  return (
    <pre
      style={{
        position: 'fixed', left: 8, bottom: 8, zIndex: 99, margin: 0, padding: '6px 8px',
        background: 'rgba(0,0,0,.75)', color: '#fff', font: '12px/1.4 monospace', borderRadius: 6, pointerEvents: 'none',
      }}
    >
      {`tier: ${tier}
api: ${s.api}  touch: ${s.touch}
permission: ${s.permission}
events: ${s.events}
beta: ${f(s.beta)}  gamma: ${f(s.gamma)}
tilt: ${f(t?.x)}, ${f(t?.y)}`}
    </pre>
  )
}
