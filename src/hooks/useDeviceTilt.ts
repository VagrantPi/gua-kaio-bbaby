import { useEffect, useRef, useState } from 'react'
import { orientationToTilt, type Tilt } from '../lib/tilt'

type RequestPermission = () => Promise<'granted' | 'denied'>

function permissionApi(): RequestPermission | undefined {
  if (typeof DeviceOrientationEvent === 'undefined') return undefined
  return (DeviceOrientationEvent as unknown as { requestPermission?: RequestPermission }).requestPermission
}

/**
 * 手機陀螺儀傾斜量（-1..1）。桌面沒有事件時 tilt.current 保持 null，呼叫端改用滑鼠。
 *
 * 一律先聽事件：Android 直接就有資料。iOS 13+ 要在使用者點擊時 requestPermission 才會送事件，
 * 所以 ask 只在「觸控裝置、有授權 API、還沒收到任何資料、還沒問過」時存在，要綁在按鈕點擊上。
 */
export function useDeviceTilt(enabled: boolean) {
  const tilt = useRef<Tilt | null>(null)
  const [receiving, setReceiving] = useState(false)
  const [asked, setAsked] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let base: number | undefined
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return
      // 基準角度慢慢跟上手機目前的拿法，換姿勢後會自己回正
      base = base === undefined ? e.beta : base + (e.beta - base) * 0.02
      tilt.current = orientationToTilt(e.beta, e.gamma, base)
      setReceiving(true)
    }
    window.addEventListener('deviceorientation', onOrientation)
    return () => {
      window.removeEventListener('deviceorientation', onOrientation)
      tilt.current = null
    }
  }, [enabled])

  const request = permissionApi()
  // 桌面 Safari / Chrome 也有 requestPermission，但沒有陀螺儀；只在觸控裝置問
  const touch = window.matchMedia('(pointer: coarse)').matches
  const ask =
    enabled && touch && request && !receiving && !asked
      ? () =>
          request()
            .catch(() => 'denied')
            .then(() => setAsked(true))
      : undefined

  return { tilt, ask }
}
