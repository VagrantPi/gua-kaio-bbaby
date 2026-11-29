import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { orientationToTilt } from '../lib/tilt'
import { useDeviceTilt } from './useDeviceTilt'

const tiltEvent = (beta: number, gamma: number) =>
  Object.assign(new Event('deviceorientation'), { beta, gamma })

const asTouchDevice = () => vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)

const withPermissionApi = (result: 'granted' | 'denied' = 'granted') => {
  const requestPermission = vi.fn().mockResolvedValue(result)
  vi.stubGlobal('DeviceOrientationEvent', Object.assign(class {}, { requestPermission }))
  return requestPermission
}

describe('orientationToTilt', () => {
  it('以基準角度為中心，25 度到滿、超過就截斷', () => {
    expect(orientationToTilt(40, 0, 40)).toEqual({ x: 0, y: 0 })
    expect(orientationToTilt(52.5, 12.5, 40)).toEqual({ x: 0.5, y: 0.5 })
    expect(orientationToTilt(0, -90, 40)).toEqual({ x: -1, y: -1 })
  })
})

describe('useDeviceTilt', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('沒有授權 API（舊 Android）：收到事件就有 tilt', () => {
    asTouchDevice()
    vi.stubGlobal('DeviceOrientationEvent', class {})
    const { result } = renderHook(() => useDeviceTilt(true))
    act(() => void window.dispatchEvent(tiltEvent(40, 10)))
    expect(result.current.tilt.current).toEqual({ x: 0.4, y: 0 })
  })

  it('有授權 API 的觸控裝置：第一次點畫面自動問一次，之後不再問', async () => {
    asTouchDevice()
    const requestPermission = withPermissionApi('granted')
    const { result } = renderHook(() => useDeviceTilt(true))
    expect(requestPermission).not.toHaveBeenCalled()
    await act(async () => void window.dispatchEvent(new Event('touchend')))
    await act(async () => void window.dispatchEvent(new Event('click')))
    expect(requestPermission).toHaveBeenCalledOnce()
    expect(result.current.status.current.permission).toBe('granted')
  })

  it('已經收到陀螺儀資料就不用問', async () => {
    asTouchDevice()
    const requestPermission = withPermissionApi()
    renderHook(() => useDeviceTilt(true))
    act(() => void window.dispatchEvent(tiltEvent(40, 10)))
    await act(async () => void window.dispatchEvent(new Event('click')))
    expect(requestPermission).not.toHaveBeenCalled()
  })

  it('桌面（不是觸控）：點畫面不會問', async () => {
    const requestPermission = withPermissionApi()
    renderHook(() => useDeviceTilt(true))
    await act(async () => void window.dispatchEvent(new Event('click')))
    expect(requestPermission).not.toHaveBeenCalled()
  })

  it('停用（reduced）時不聽事件、也不問', async () => {
    asTouchDevice()
    const requestPermission = withPermissionApi()
    const { result } = renderHook(() => useDeviceTilt(false))
    act(() => void window.dispatchEvent(tiltEvent(40, 10)))
    await act(async () => void window.dispatchEvent(new Event('click')))
    expect(result.current.tilt.current).toBeNull()
    expect(requestPermission).not.toHaveBeenCalled()
  })
})
