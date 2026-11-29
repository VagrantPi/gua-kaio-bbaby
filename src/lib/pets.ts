// 每隻貓被摸幾下，只存在這台裝置的瀏覽器
export const PET_STEP_PX = 70 // 按住滑動累積這麼多距離算摸 1 下

const memory = new Map<string, number>() // localStorage 被擋（無痕、隱私設定）時的備援

const key = (catId: string) => `pets:${catId}`

export function readPets(catId: string): number {
  try {
    const n = Number(localStorage.getItem(key(catId)))
    if (Number.isFinite(n) && n > 0) return Math.max(n, memory.get(catId) ?? 0)
  } catch {
    // 讀不到就用記憶體裡的
  }
  return memory.get(catId) ?? 0
}

export function addPet(catId: string): number {
  const next = readPets(catId) + 1
  memory.set(catId, next)
  try {
    localStorage.setItem(key(catId), String(next))
  } catch {
    // 存不了也沒關係，這次頁面還是會累加
  }
  return next
}
