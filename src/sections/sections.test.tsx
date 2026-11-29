import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { gsap } from '../lib/gsap'
import { MeetUs } from './MeetUs'
import { Diary } from './Diary'
import { Milestones } from './Milestones'
import * as Confetti from '../effects/Confetti'

vi.mock('../hooks/useMotionTier', () => ({ useMotionTier: () => 'full' }))

const cats = [
  { id: 'guagua' as const, name: '呱呱', look: '賓士貓', color: '#333' },
  { id: 'gaogao' as const, name: '糕糕', look: '白色英國短毛貓', color: '#eee' },
]

afterEach(cleanup)

describe('sections', () => {
  it('MeetUs 只顯示名字與外觀', () => {
    const { container } = render(<MeetUs cats={cats} />)
    for (const t of ['呱呱', '賓士貓', '糕糕', '白色英國短毛貓']) expect(container).toHaveTextContent(t)
    for (const t of ['生日', '體重', '個性']) expect(container).not.toHaveTextContent(t)
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      expect.stringContaining('呱呱'),
      expect.stringContaining('糕糕'),
    ])
  })

  it('在徽章上按住滑動算摸摸，會計數且不翻面', () => {
    localStorage.clear()
    const { container } = render(<MeetUs cats={cats} />)
    const btn = container.querySelector('button.flip')!
    const badge = container.querySelector('.cat-badge')!
    fireEvent.pointerDown(badge, { clientX: 0, clientY: 0 })
    for (const x of [60, 120, 180]) fireEvent.pointerMove(badge, { clientX: x, clientY: 0 })
    fireEvent.pointerUp(badge, { clientX: 150, clientY: 0 })
    fireEvent.click(btn)
    expect(container).toHaveTextContent('呱呱被摸了 2 下')
    expect(btn).toHaveAttribute('aria-pressed', 'false')
  })

  it('按住後滑出徽章範圍仍繼續算摸（桌面滑鼠）', () => {
    localStorage.clear()
    const { container } = render(<MeetUs cats={cats} />)
    const badge = container.querySelector('.cat-badge')!
    fireEvent.pointerDown(badge, { clientX: 0, clientY: 0, buttons: 1, pointerType: 'mouse' })
    fireEvent.pointerMove(badge, { clientX: 40, clientY: 0, buttons: 1, pointerType: 'mouse' })
    fireEvent.pointerOut(badge, { clientX: 70, clientY: 0, buttons: 1, pointerType: 'mouse', relatedTarget: document.body })
    fireEvent.pointerMove(badge, { clientX: 180, clientY: 0, buttons: 1, pointerType: 'mouse' })
    fireEvent.pointerUp(badge, { clientX: 180, clientY: 0, pointerType: 'mouse' })
    expect(container).toHaveTextContent('呱呱被摸了 2 下')
  })

  it('桌面不用按住，滑鼠在徽章上來回移動也算摸', () => {
    localStorage.clear()
    const { container } = render(<MeetUs cats={cats} />)
    const btn = container.querySelector('button.flip')!
    const badge = container.querySelector('.cat-badge')!
    for (const x of [0, 100, 0, 100, 0]) fireEvent.pointerMove(badge, { clientX: x, clientY: 0, buttons: 0, pointerType: 'mouse' })
    fireEvent.pointerOut(badge, { clientX: 0, clientY: 0, buttons: 0, pointerType: 'mouse', relatedTarget: document.body })
    expect(container).toHaveTextContent('呱呱被摸了 2 下')
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true') // 懸停摸完再點，還是正常翻面
  })

  it('懸停時滑鼠只是經過一下，不算摸', () => {
    localStorage.clear()
    const { container } = render(<MeetUs cats={cats} />)
    const badge = container.querySelector('.cat-badge')!
    for (const x of [0, 120]) fireEvent.pointerMove(badge, { clientX: x, clientY: 0, buttons: 0, pointerType: 'mouse' })
    expect(container).not.toHaveTextContent('被摸了')
  })

  it('在徽章上按了不動就放開，仍算點擊翻面', () => {
    const { container } = render(<MeetUs cats={cats} />)
    const btn = container.querySelector('button.flip')!
    const badge = container.querySelector('.cat-badge')!
    fireEvent.pointerDown(badge, { clientX: 0, clientY: 0 })
    fireEvent.pointerUp(badge, { clientX: 2, clientY: 0 })
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  it('Diary 空狀態', () => {
    render(<Diary entries={[]} photos={[]} cats={cats} />)
    expect(screen.getByText(/還沒有日記/)).toBeInTheDocument()
    expect(screen.getByText(/src\/content\/diary\.json/)).toBeInTheDocument()
  })

  it('Milestones 空狀態', () => {
    render(<Milestones items={[]} cats={cats} />)
    expect(screen.getByText(/還沒有里程碑/)).toBeInTheDocument()
    expect(screen.getByText(/src\/content\/milestones\.json/)).toBeInTheDocument()
  })

  it('Diary 顯示貓名與內容，新到舊排序', () => {
    const { container } = render(
      <Diary
        entries={[
          { date: '2026-01-01', catIds: ['guagua'], text: '舊的' },
          { date: '2026-11-28', catIds: ['gaogao'], text: '測試' },
        ]}
        photos={[]}
        cats={cats}
      />,
    )
    expect(screen.getByText('糕糕')).toBeInTheDocument()
    expect(screen.getByText('測試')).toBeInTheDocument()
    const texts = [...container.querySelectorAll('.diary-text')].map((e) => e.textContent)
    expect(texts).toEqual(['測試', '舊的'])
  })

  it('Milestones 顯示項目', () => {
    render(<Milestones items={[{ date: '2026-02-02', catId: 'guagua', title: '第一次', emoji: '🎉' }]} cats={cats} />)
    expect(screen.getByText('第一次')).toBeInTheDocument()
    expect(screen.getByText('呱呱')).toBeInTheDocument()
  })

  it('點擊卡片切換翻面（觸控可用）', () => {
    const { container } = render(<MeetUs cats={cats} />)
    const btn = container.querySelector('button.flip')!
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
    expect(btn).toHaveClass('is-flipped')
    fireEvent.click(btn)
    expect(btn).not.toHaveClass('is-flipped')
  })

  it('空的區塊不會去動別區的 .reveal', () => {
    const from = vi.spyOn(gsap, 'from')
    render(
      <>
        <Diary entries={[{ date: '2026-11-28', catIds: ['gaogao'], text: '測試' }]} photos={[]} cats={cats} />
        <Milestones items={[]} cats={cats} />
      </>,
    )
    expect(from).toHaveBeenCalledTimes(1)
    from.mockRestore()
  })

  it('點日記照片會噴彩帶', () => {
    const burst = vi.spyOn(Confetti, 'burstConfetti').mockImplementation(() => {})
    const photo = { name: 'a.jpg', picture: { sources: {}, img: { src: '/a.jpg', w: 4, h: 3 } } }
    const { container } = render(
      <Diary entries={[{ date: '2026-11-28', catIds: ['gaogao'], text: '測試', photo: 'a.jpg' }]} photos={[photo]} cats={cats} />,
    )
    const img = container.querySelector('.timeline-item img')!
    expect(img).toHaveAttribute('width', '4')
    expect(img).toHaveAttribute('height', '3')
    fireEvent.click(img)
    expect(burst).toHaveBeenCalledTimes(1)
    burst.mockRestore()
  })
})
