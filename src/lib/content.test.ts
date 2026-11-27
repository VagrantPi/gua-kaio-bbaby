import { describe, expect, it } from 'vitest'
import cats from '../content/cats.json'
import diary from '../content/diary.json'
import milestones from '../content/milestones.json'
import { validateContent } from './content'

const run = (d: unknown, photos: string[] = []) =>
  validateContent({ cats, diary: d, milestones }, photos)
const errs = (r: ReturnType<typeof run>) => (r.ok ? [] : r.errors)

describe('validateContent', () => {
  it('真實 JSON 通過且日記為空', () => {
    const r = validateContent({ cats, diary, milestones }, [])
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.diary.length).toBe(0)
  })
  it('日期無效', () => {
    const e = errs(run([{ date: '2026-13-40', catIds: ['guagua'], text: 'x' }]))
    expect(e[0]).toContain('diary[0]')
    expect(e[0]).toContain('date')
  })
  it('不存在的貓', () => {
    const e = errs(run([{ date: '2026-01-01', catIds: ['mimi'], text: 'x' }]))
    expect(e.join()).toContain('mimi')
  })
  it('照片不存在', () => {
    const e = errs(run([{ date: '2026-01-01', catIds: ['guagua'], photo: 'nope.jpg', text: 'x' }], ['a.jpg']))
    expect(e.join()).toContain('nope.jpg')
  })
  it('缺 text', () => {
    const e = errs(run([{ date: '2026-01-01', catIds: ['guagua'] }]))
    expect(e[0]).toContain('diary[0]')
    expect(e[0]).toContain('text')
  })
})
