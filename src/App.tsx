import cats from './content/cats.json'
import diary from './content/diary.json'
import milestones from './content/milestones.json'
import { validateContent } from './lib/content'
import { loadPhotos, photoNames } from './lib/photos'
import { Hero } from './sections/Hero'
import { MeetUs } from './sections/MeetUs'
import { Diary } from './sections/Diary'
import { Milestones } from './sections/Milestones'
import { PhotoWall } from './sections/PhotoWall'
import { MorphIcon } from './effects/MorphIcon'
import { EasterEgg } from './effects/EasterEgg'
import { useMotionTier } from './hooks/useMotionTier'
import { useLenis } from './hooks/useLenis'

const photos = loadPhotos()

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
  const tier = useMotionTier()
  useLenis(tier !== 'reduced')
  const result = validateContent({ cats, diary, milestones }, photoNames())
  if (!result.ok) return <ContentErrorBanner errors={result.errors} />
  return (
    <main>
      <Hero cats={result.cats} photos={photos} />
      <MeetUs cats={result.cats} />
      <MorphIcon />
      <PhotoWall photos={photos} />
      <MorphIcon />
      <Diary entries={result.diary} photos={photos} cats={result.cats} />
      <MorphIcon />
      <Milestones items={result.milestones} cats={result.cats} />
      <EasterEgg />
    </main>
  )
}
