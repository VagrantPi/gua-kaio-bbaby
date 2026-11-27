import cats from './content/cats.json'
import diary from './content/diary.json'
import milestones from './content/milestones.json'
import { validateContent } from './lib/content'

// Task 2 以 photoNames() 取代
const photoNames = Object.keys(import.meta.glob('/assets/*')).map((p) => p.split('/').pop()!)

export function ContentErrorBanner({ errors }: { errors: string[] }) {
  return (
    <div role="alert" style={{ background: '#FFD6E3', padding: '1rem 1.5rem', color: '#7a1f3d' }}>
      <strong>內容檔有錯誤，請修正後重新整理：</strong>
      <ul>
        {errors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  )
}

export default function App() {
  const result = validateContent({ cats, diary, milestones }, photoNames)
  if (!result.ok) return <ContentErrorBanner errors={result.errors} />
  return (
    <main>
      <h1>呱呱 &amp; 糕糕的日常</h1>
      {['開場', '照片牆', '日記', '里程碑'].map((s) => (
        <section key={s}>{s}</section>
      ))}
    </main>
  )
}
