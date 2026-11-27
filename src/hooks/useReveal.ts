import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { useMotionTier } from './useMotionTier'

// 子元素 .reveal 逐筆滑入；reduced 不用 ScrollTrigger，由 CSS 淡入
export function useReveal<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null)
  const tier = useMotionTier()
  useGSAP(
    () => {
      if (tier === 'reduced' || !ref.current) return
      const items = gsap.utils.toArray<HTMLElement>('.reveal', ref.current)
      for (const el of items)
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.7,
          ease: 'back.out(1.4)',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      ScrollTrigger.refresh()
    },
    { scope: ref, dependencies: [tier, ...deps] },
  )
  return { ref, tier }
}
