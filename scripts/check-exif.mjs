import { readdirSync } from 'node:fs'
import sharp from 'sharp'

const dir = 'dist/assets'
const files = readdirSync(dir).filter((f) => f.endsWith('.webp'))
if (files.length === 0) {
  console.error('dist/assets 找不到 webp，請先 npm run build')
  process.exit(1)
}
const bad = []
for (const f of files) {
  const m = await sharp(`${dir}/${f}`).metadata()
  if (m.exif) bad.push(f)
}
if (bad.length) {
  console.error(`以下圖片含 EXIF：\n${bad.join('\n')}`)
  process.exit(1)
}
console.log(`OK：${files.length} 張 webp 皆無 EXIF`)
