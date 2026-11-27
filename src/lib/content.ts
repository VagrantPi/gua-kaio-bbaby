import { z } from 'zod'

const CAT_IDS = ['guagua', 'gaogao'] as const

const catSchema = z.object({
  id: z.enum(CAT_IDS),
  name: z.string().min(1),
  look: z.string().min(1),
  color: z.string().min(1),
})

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式須為 YYYY-MM-DD')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`)
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s)
  }, '不是有效的日期')

const catIdSchema = z.enum(CAT_IDS, { error: (i) => `找不到這隻貓：${String(i.input)}` })

const diarySchema = z.object({
  date: dateSchema,
  catIds: z.array(catIdSchema).min(1, '至少要有一隻貓'),
  photo: z.string().optional(),
  text: z.string({ error: '缺少 text 或格式不對' }).min(1, 'text 不可為空'),
})

const milestoneSchema = z.object({
  date: dateSchema,
  catId: catIdSchema,
  title: z.string().min(1),
  emoji: z.string().min(1),
})

export type Cat = z.infer<typeof catSchema>
export type DiaryEntry = z.infer<typeof diarySchema>
export type Milestone = z.infer<typeof milestoneSchema>

export type ContentResult =
  | { ok: true; cats: Cat[]; diary: DiaryEntry[]; milestones: Milestone[] }
  | { ok: false; errors: string[] }

function check<T>(name: string, schema: z.ZodType<T>, raw: unknown, errors: string[]): T[] {
  const r = z.array(schema).safeParse(raw)
  if (r.success) return r.data
  for (const i of r.error.issues) {
    const path = i.path.map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`)).join('')
    errors.push(`${name}${path.startsWith('.') ? path.slice(1) : path}: ${i.message}`)
  }
  return []
}

export function validateContent(
  raw: { cats: unknown; diary: unknown; milestones: unknown },
  photoNames: string[],
): ContentResult {
  const errors: string[] = []
  const cats = check('cats', catSchema, raw.cats, errors)
  const diary = check('diary', diarySchema, raw.diary, errors)
  const milestones = check('milestones', milestoneSchema, raw.milestones, errors)
  diary.forEach((e, i) => {
    if (e.photo && !photoNames.includes(e.photo))
      errors.push(`diary[${i}].photo: 找不到照片 ${e.photo}（assets/ 內沒有這個檔名）`)
  })
  return errors.length ? { ok: false, errors } : { ok: true, cats, diary, milestones }
}
