import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { gsap } from '../lib/gsap'
import { MeetUs } from './MeetUs'
import { Diary } from './Diary'
import { Milestones } from './Milestones'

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
})
