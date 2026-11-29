import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { orientationToTilt } from '../lib/tilt'
import { useDeviceTilt } from './useDeviceTilt'

const tiltEvent = (beta: number, gamma: number) =>
  Object.assign(new Event('deviceorientation'), { beta, gamma })

const asTouchDevice = () => vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)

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

  it('沒有授權 API（舊 Android）：收到事件就有 tilt，沒有按鈕', () => {
    asTouchDevice()
    vi.stubGlobal('DeviceOrientationEvent', class {})
    const { result } = renderHook(() => useDeviceTilt(true))
    expect(result.current.ask).toBeUndefined()
    act(() => void window.dispatchEvent(tiltEvent(40, 10)))
    expect(result.current.tilt.current).toEqual({ x: 0.4, y: 0 })
  })

  it('有授權 API 的觸控裝置：還沒資料時有按鈕，一收到事件按鈕就消失（新版 Android Chrome）', () => {
    asTouchDevice()
    vi.stubGlobal('DeviceOrientationEvent', Object.assign(class {}, { requestPermission: vi.fn() }))
    const { result } = renderHook(() => useDeviceTilt(true))
    expect(result.current.ask).toBeTypeOf('function')
    act(() => void window.dispatchEvent(tiltEvent(40, 10)))
    expect(result.current.ask).toBeUndefined()
    expect(result.current.tilt.current).toEqual({ x: 0.4, y: 0 })
  })

  it('iOS：按 ask 會呼叫 requestPermission，不論同意與否按鈕都會消失', async () => {
    asTouchDevice()
    const requestPermission = vi.fn().mockResolvedValue('denied')
    vi.stubGlobal('DeviceOrientationEvent', Object.assign(class {}, { requestPermission }))
    const { result } = renderHook(() => useDeviceTilt(true))
    await act(() => result.current.ask!())
    expect(requestPermission).toHaveBeenCalledOnce()
    expect(result.current.ask).toBeUndefined()
  })

  it('桌面（不是觸控）：有授權 API 也不顯示按鈕', () => {
    vi.stubGlobal('DeviceOrientationEvent', Object.assign(class {}, { requestPermission: vi.fn() }))
    const { result } = renderHook(() => useDeviceTilt(true))
    expect(result.current.ask).toBeUndefined()
  })

  it('停用（reduced）時不聽事件、沒有按鈕', () => {
    asTouchDevice()
    vi.stubGlobal('DeviceOrientationEvent', Object.assign(class {}, { requestPermission: vi.fn() }))
    const { result } = renderHook(() => useDeviceTilt(false))
    expect(result.current.ask).toBeUndefined()
    act(() => void window.dispatchEvent(tiltEvent(40, 10)))
    expect(result.current.tilt.current).toBeNull()
  })
})
