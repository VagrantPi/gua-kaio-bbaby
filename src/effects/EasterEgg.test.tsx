import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MEOW_EVENT } from '../lib/easterEgg'
import { EasterEgg } from './EasterEgg'

const tier = vi.hoisted(() => ({ value: 'full' }))
vi.mock('../hooks/useMotionTier', () => ({ useMotionTier: () => tier.value }))

const meow = () => act(() => void window.dispatchEvent(new Event(MEOW_EVENT)))
const type = (word: string, target: EventTarget = window) =>
  act(() => {
    for (const key of word) target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  })

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  tier.value = 'full'
})

describe('EasterEgg', () => {
  it('收到 meow 事件播放，播完自動消失；播放中不重複觸發', () => {
    vi.useFakeTimers()
    const { container } = render(<EasterEgg />)
    meow()
    expect(container.querySelectorAll('.egg')).toHaveLength(1)
    expect(container).toHaveTextContent('喵！')
    act(() => void vi.advanceTimersByTime(2000))
    meow()
    expect(container.querySelectorAll('.egg')).toHaveLength(1)
    act(() => void vi.advanceTimersByTime(2000))
    expect(container.querySelector('.egg')).toBeNull()
  })

  it('鍵盤打 meow 觸發，但在輸入框裡打不算', () => {
    const input = document.createElement('input')
    document.body.append(input)
    const { container } = render(<EasterEgg />)
    type('meow', input)
    expect(container.querySelector('.egg')).toBeNull()
    type('meow')
    expect(container.querySelector('.egg')).not.toBeNull()
    input.remove()
  })

  it('減少動態時只顯示「喵！」，沒有掌印和小貓', () => {
    tier.value = 'reduced'
    const { container } = render(<EasterEgg />)
    meow()
    expect(container).toHaveTextContent('喵！')
    expect(container.querySelector('.egg-paw, .egg-cat')).toBeNull()
  })
})
