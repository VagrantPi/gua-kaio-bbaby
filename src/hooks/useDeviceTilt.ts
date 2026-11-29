import { useEffect, useRef } from 'react'
import { orientationToTilt, type Tilt } from '../lib/tilt'

type RequestPermission = () => Promise<'granted' | 'denied'>

function permissionApi(): RequestPermission | undefined {
  if (typeof DeviceOrientationEvent === 'undefined') return undefined
  return (DeviceOrientationEvent as unknown as { requestPermission?: RequestPermission }).requestPermission
}

/** 給 ?tilt-debug 診斷面板看的狀態 */
export type TiltStatus = {
  api: boolean
  touch: boolean
  permission: 'not-asked' | 'granted' | 'denied' | 'error'
  events: number
  beta: number | null
  gamma: number | null
}

/**
 * 手機陀螺儀傾斜量（-1..1）。桌面沒有事件時 tilt.current 保持 null，呼叫端改用滑鼠。
 *
 * 一律先聽事件（舊 Android 直接就有資料）。有 requestPermission 的瀏覽器（iOS 13+、新版 Chrome）
 * 要在使用者手勢裡呼叫才會開始送事件，所以在觸控裝置上，使用者第一次點畫面任何地方時自動問一次。
 */
export function useDeviceTilt(enabled: boolean) {
  const tilt = useRef<Tilt | null>(null)
  const status = useRef<TiltStatus>({ api: false, touch: false, permission: 'not-asked', events: 0, beta: null, gamma: null })

  useEffect(() => {
    if (!enabled) return
    const s = status.current
    let base: number | undefined
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return
      // 基準角度很慢地（約 15 秒）跟上手機目前的拿法：前後傾斜看得到效果，換姿勢久了也會自己回正
      base = base === undefined ? e.beta : base + (e.beta - base) * 0.001
      tilt.current = orientationToTilt(e.beta, e.gamma, base)
      s.events++
      s.beta = e.beta
      s.gamma = e.gamma
    }
    window.addEventListener('deviceorientation', onOrientation)

    const request = permissionApi()
    // 桌面 Safari / Chrome 也有 requestPermission，但沒有陀螺儀；只在觸控裝置問
    s.touch = window.matchMedia('(pointer: coarse)').matches
    s.api = !!request
    const onFirstTap = () => {
      window.removeEventListener('touchend', onFirstTap)
      window.removeEventListener('click', onFirstTap)
      if (s.events > 0) return // 已經有資料就不用問
      request!()
        .then((r) => (s.permission = r))
        .catch(() => (s.permission = 'error'))
    }
    if (request && s.touch) {
      window.addEventListener('touchend', onFirstTap)
      window.addEventListener('click', onFirstTap)
    }

    return () => {
      window.removeEventListener('deviceorientation', onOrientation)
      window.removeEventListener('touchend', onFirstTap)
      window.removeEventListener('click', onFirstTap)
      tilt.current = null
    }
  }, [enabled])

  return { tilt, status }
}
