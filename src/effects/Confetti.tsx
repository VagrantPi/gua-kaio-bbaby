import { gsap } from '../lib/gsap'
import './effects.css'

const COLORS = ['#FF8FB1', '#7FD8BE', '#FFE38A', '#8EC5FF', '#C3A6FF']
const COUNT = 30
const LIFE_MS = 1500

// 在 (x, y)（viewport 座標）噴出愛心＋糖果色圓點；減少動態時不噴
export function burstConfetti(x: number, y: number): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = document.createElement('div')
  box.className = 'confetti'
  box.setAttribute('aria-hidden', 'true')
  const bits = Array.from({ length: COUNT }, (_, i) => {
    const el = document.createElement('span')
    const color = COLORS[i % COLORS.length]
    if (i % 3 === 0) {
      el.className = 'confetti-heart'
      el.textContent = '♥'
      el.style.color = color
    } else {
      el.className = 'confetti-dot'
      el.style.background = color
    }
    el.style.left = `${x}px`
    el.style.top = `${y}px`
    box.append(el)
    return el
  })
  document.body.append(box)
  const tween = gsap.to(bits, {
    physics2D: {
      velocity: () => gsap.utils.random(280, 620),
      angle: () => gsap.utils.random(-150, -30),
      gravity: 900,
    },
    rotation: () => gsap.utils.random(-360, 360),
    scale: () => gsap.utils.random(0.6, 1.3),
    opacity: 0,
    ease: 'power1.in',
    duration: LIFE_MS / 1000,
  })
  setTimeout(() => {
    tween.kill()
    box.remove()
  }, LIFE_MS)
}
