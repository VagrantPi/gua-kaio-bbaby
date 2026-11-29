import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useMotionTier } from '../hooks/useMotionTier'
import { createSequence, MEOW_EVENT } from '../lib/easterEgg'
import './easterEgg.css'

const SHOW_MS = 3500
const REDUCED_MS = 1500
const PAWS = 18
const PAW_COLORS = ['#FF8FB1', '#7FD8BE', '#FFE38A', '#8EC5FF', '#C3A6FF']

// 掌印的位置、延遲在模組載入時決定一次，避免每次重繪亂跳
const paws = Array.from({ length: PAWS }, (_, i) => ({
  left: `${(i * 97) % 100}%`,
  delay: `${((i * 37) % 100) / 100}s`,
  dur: `${1.6 + ((i * 53) % 10) / 10}s`,
  color: PAW_COLORS[i % PAW_COLORS.length],
  rot: `${((i * 71) % 60) - 30}deg`,
}))

/** 隱藏彩蛋：收到 meow 事件或鍵盤打 meow 時，下一陣貓掌雨、一隻小貓走過去 */
export function EasterEgg() {
  const tier = useMotionTier()
  const [run, setRun] = useState(0) // 0 = 沒在播；每播一次 +1 讓動畫重新開始
  const busy = useRef(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const play = () => {
      if (busy.current) return // 播放中不重複觸發
      busy.current = true
      setRun((n) => n + 1)
      timer = setTimeout(
        () => {
          busy.current = false
          setRun(0)
        },
        tier === 'reduced' ? REDUCED_MS : SHOW_MS,
      )
    }
    const typed = createSequence()
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el?.closest?.('input, textarea, select, [contenteditable]')) return
      if (e.key.length === 1 && typed(e.key)) play()
    }
    window.addEventListener(MEOW_EVENT, play)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(MEOW_EVENT, play)
      window.removeEventListener('keydown', onKey)
      clearTimeout(timer)
      busy.current = false
    }
  }, [tier])

  if (!run) return null
  const toast = (
    <div className="egg-toast" role="status">
      喵！
    </div>
  )
  if (tier === 'reduced') return toast

  return (
    <div className="egg" key={run}>
      <div className="egg-rain" aria-hidden="true">
        {paws.map((p, i) => (
          <svg
            key={i}
            className="egg-paw"
            viewBox="0 0 40 40"
            style={{ left: p.left, animationDelay: p.delay, animationDuration: p.dur, color: p.color, ['--rot' as string]: p.rot } as CSSProperties}
          >
            <g fill="currentColor">
              <ellipse cx="20" cy="26" rx="10" ry="8.5" />
              <circle cx="8.5" cy="15" r="4.5" />
              <circle cx="16" cy="8.5" r="4.5" />
              <circle cx="24" cy="8.5" r="4.5" />
              <circle cx="31.5" cy="15" r="4.5" />
            </g>
          </svg>
        ))}
      </div>
      {/* CSS 畫的黑白小貓從畫面底部走過 */}
      <div className="egg-cat" aria-hidden="true">
        <span className="egg-cat-tail" />
        <span className="egg-cat-body" />
        <span className="egg-cat-head">
          <span className="egg-cat-eye" />
          <span className="egg-cat-eye" />
        </span>
        <span className="egg-cat-leg" />
        <span className="egg-cat-leg" />
      </div>
      {toast}
    </div>
  )
}
