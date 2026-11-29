export type Size = { w: number; h: number }
export type Spot = { x: number; y: number; rotation: number }

const MAX_TILT_DEG = 12

/** 把照片隨機散在 areaW × areaH 的桌面上，每張完整落在桌面內 */
export function scatter(sizes: Size[], areaW: number, areaH: number, rand: () => number = Math.random): Spot[] {
  return sizes.map(({ w, h }) => {
    const roomX = Math.max(0, areaW - w)
    const roomY = Math.max(0, areaH - h)
    return {
      x: Math.round(rand() * roomX),
      y: Math.round(rand() * roomY),
      rotation: roomX || roomY ? Math.round((rand() * 2 - 1) * MAX_TILT_DEG) : 0,
    }
  })
}
