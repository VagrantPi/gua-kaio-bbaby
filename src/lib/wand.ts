// 逗貓棒：小物被游標吸過去、被點擊彈開（座標都在開場 3D 群組的平面上）
type Vec2 = [number, number]

export function attractOffset(home: Vec2, target: Vec2 | null, strength = 0.35, maxDist = 1.2): Vec2 {
  if (!target) return [0, 0]
  const dx = (target[0] - home[0]) * strength
  const dy = (target[1] - home[1]) * strength
  const d = Math.hypot(dx, dy)
  if (d <= maxDist) return [dx, dy]
  return [(dx / d) * maxDist, (dy / d) * maxDist]
}

export function pushImpulse(home: Vec2, hit: Vec2, power = 2.5): Vec2 {
  const dx = home[0] - hit[0]
  const dy = home[1] - hit[1]
  const d = Math.hypot(dx, dy)
  if (d < 1e-6) return [0, power] // 正中央就往上彈
  const k = power / (1 + d)
  return [(dx / d) * k, (dy / d) * k]
}
