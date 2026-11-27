export type Photo = {
  name: string
  picture: { sources: Record<string, string>; img: { src: string; w: number; h: number } }
}

const PHOTO_RE = /\.(jpe?g|png|webp)$/i

export const isPhotoFile = (name: string): boolean => PHOTO_RE.test(name)

export const paginate = <T>(items: T[], page: number, size = 20): T[] =>
  items.slice(0, (page + 1) * size)

const modules = import.meta.glob('/assets/*.{jpg,JPG,jpeg,JPEG,png,PNG,webp,WEBP}', {
  eager: true,
  query: { w: '480;960;1600', format: 'webp', as: 'picture' },
  import: 'default',
}) as Record<string, Photo['picture']>

const baseName = (path: string) => path.split('/').pop()!

export const loadPhotos = (): Photo[] =>
  Object.entries(modules)
    .map(([path, picture]) => ({ name: baseName(path), picture }))
    .filter((p) => isPhotoFile(p.name))
    .sort((a, b) => a.name.localeCompare(b.name))

export const photoNames = (): string[] => Object.keys(modules).map(baseName).filter(isPhotoFile)

// 從 srcset 取指定寬度的 URL，找不到就用 fallback img
export const srcAtWidth = (p: Photo, w: number): string =>
  p.picture.sources.webp
    ?.split(',')
    .map((s) => s.trim())
    .find((s) => s.endsWith(` ${w}w`))
    ?.split(' ')[0] ?? p.picture.img.src
