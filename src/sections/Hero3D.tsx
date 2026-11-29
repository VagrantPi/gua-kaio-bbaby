import { Suspense, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, Image, RoundedBox } from '@react-three/drei'
import { MathUtils, type Group } from 'three'
import { srcAtWidth, type Photo } from '../lib/photos'
import type { Tilt } from '../lib/tilt'
import { attractOffset, pushImpulse } from '../lib/wand'

type Vec2 = [number, number]
// 逗貓棒狀態：DOM 事件寫 NDC（-1..1），Scene 每幀換算成群組座標給小物讀
type Wand = { ndc: Vec2 | null; tap: { ndc: Vec2; id: number } | null }
type WandLocal = { target: Vec2 | null; hit: { at: Vec2; id: number } | null }

// 同 theme.css token（three 讀不到 CSS 變數）
const PINK = '#FF8FB1'
const MINT = '#7FD8BE'
const CREAM = '#FFE38A'
const SKY = '#8EC5FF'
const LAVENDER = '#C3A6FF'

type Bit = { kind: 'yarn' | 'fish'; color: string; pos: [number, number, number]; s: number }

const BITS: Bit[] = [
  { kind: 'yarn', color: PINK, pos: [-3.1, 1.3, -0.6], s: 0.9 },
  { kind: 'fish', color: SKY, pos: [3.0, 1.5, -0.4], s: 1 },
  { kind: 'yarn', color: MINT, pos: [3.2, -1.4, 0.2], s: 0.8 },
  { kind: 'fish', color: LAVENDER, pos: [-3.0, -1.6, 0.3], s: 0.9 },
  { kind: 'yarn', color: CREAM, pos: [0.2, -2.3, 0.6], s: 0.6 },
  { kind: 'fish', color: CREAM, pos: [-1.6, 2.2, -1.2], s: 0.7 },
  { kind: 'yarn', color: LAVENDER, pos: [1.8, 2.3, -1.4], s: 0.6 },
  { kind: 'fish', color: PINK, pos: [1.3, -2.4, -0.8], s: 0.75 },
]

function Trinket({ kind, color, pos, s, wand }: Bit & { wand: RefObject<WandLocal> }) {
  const ref = useRef<Group>(null)
  const outer = useRef<Group>(null)
  const impulse = useRef<Vec2>([0, 0])
  const lastHit = useRef(0)
  useFrame((_, dt) => {
    if (!ref.current || !outer.current) return
    if (kind === 'yarn') ref.current.rotation.x += dt * 0.4
    ref.current.rotation.y += dt * 0.6
    // 逗貓棒：被游標吸過去；被點到就彈開，彈力每幀衰減後回到原位
    const home: Vec2 = [pos[0], pos[1]]
    const { target, hit } = wand.current
    const imp = impulse.current
    if (hit && hit.id !== lastHit.current) {
      lastHit.current = hit.id
      const [px, py] = pushImpulse(home, hit.at)
      imp[0] += px
      imp[1] += py
    }
    imp[0] *= 0.9
    imp[1] *= 0.9
    const [ax, ay] = attractOffset(home, target)
    const o = outer.current.position
    o.x = MathUtils.lerp(o.x, pos[0] + ax + imp[0], 0.12)
    o.y = MathUtils.lerp(o.y, pos[1] + ay + imp[1], 0.12)
  })
  const mat = <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} />
  return (
    <group ref={outer} position={pos}>
      <Float speed={2.2} rotationIntensity={0.8} floatIntensity={1.4} scale={s}>
        <group ref={ref}>
          {kind === 'yarn' ? (
            <mesh>
              <torusKnotGeometry args={[0.28, 0.09, 120, 16]} />
              {mat}
            </mesh>
          ) : (
            // 小魚乾：扁平 capsule 身體 + 三角尾巴
            <group rotation={[0, 0, 0.3]}>
              <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.45]}>
                <capsuleGeometry args={[0.17, 0.42, 8, 16]} />
                {mat}
              </mesh>
              <mesh position={[-0.42, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.4]}>
                <coneGeometry args={[0.16, 0.22, 3]} />
                {mat}
              </mesh>
            </group>
          )}
        </group>
      </Float>
    </group>
  )
}

const CARD_H = 2.45
// 兩張卡片前後要拉開夠遠，轉動時才不會互相穿插（破圖）
const CARD_GAP_Z = 0.9
const cardW = (p: Photo) => (CARD_H * p.picture.img.w) / p.picture.img.h

function Card({ photo, pos, tilt }: { photo: Photo; pos: [number, number, number]; tilt: number }) {
  const w = cardW(photo)
  return (
    <Float speed={1.6} rotationIntensity={0.2} floatIntensity={0.9} position={pos} rotation={[0, -tilt * 2, tilt]}>
      <RoundedBox args={[w + 0.18, CARD_H + 0.18, 0.06]} radius={0.03} smoothness={4} position={[0, 0, -0.04]}>
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} roughness={0.6} />
      </RoundedBox>
      <Image url={srcAtWidth(photo, 960)} scale={[w, CARD_H]} radius={0.08} transparent />
    </Float>
  )
}

// 橫向螢幕左右並排（略微交疊），直向螢幕上下錯開；回傳位置與整體縮放
function layout(photos: Photo[], vw: number, vh: number) {
  const ws = photos.map(cardW)
  if (vw >= vh * 0.9) {
    const total = ws.reduce((a, b) => a + b, 0) - 0.1 * (ws.length - 1)
    const x0 = -total / 2 + (ws[0] ?? 0) / 2
    const pos: [number, number, number][] = ws.map((w, i) => [i === 0 ? x0 : total / 2 - w / 2, -0.4, i * CARD_GAP_Z])
    return { pos, fit: Math.min(1, vw / (total + 1.6), (vh * 0.62) / CARD_H) }
  }
  const pos: [number, number, number][] = ws.map((_, i) => [i === 0 ? -0.3 : 0.3, i === 0 ? 0.9 : -1.45, i * CARD_GAP_Z])
  const maxW = Math.max(0, ...ws)
  return { pos, fit: Math.min(1, (vw * 0.92) / (maxW + 0.6), (vh * 0.66) / (CARD_H * 2)) }
}

type HeroProps = { photos: Photo[]; onReady: (ready: boolean) => void; tilt: RefObject<Tilt | null> }
type SceneProps = HeroProps & { wand: RefObject<Wand> }

function Scene({ photos, onReady, tilt, wand }: SceneProps) {
  const group = useRef<Group>(null)
  const wandLocal = useRef<WandLocal>({ target: null, hit: null })
  const { viewport } = useThree()
  // Scene 只在貼圖都載入（Suspense 解除）後才掛上，此時通知外層把 2D 版撤掉
  useEffect(() => onReady(true), [onReady])
  const { pos, fit } = layout(photos, viewport.width, viewport.height)
  useFrame(({ pointer }) => {
    const g = group.current
    if (!g) return
    // 手機有陀螺儀就跟著傾斜，否則跟滑鼠
    const t = tilt.current
    // 陀螺儀跟快一點（手感要即時）；滑鼠維持柔和
    const follow = t ? 0.18 : 0.06
    const x = t ? t.x : pointer.x
    const y = t ? -t.y : pointer.y
    g.rotation.y = MathUtils.lerp(g.rotation.y, x * 0.25, follow)
    g.rotation.x = MathUtils.lerp(g.rotation.x, -y * 0.25, follow)
    g.position.x = MathUtils.lerp(g.position.x, x * 0.2, follow)
    g.position.y = MathUtils.lerp(g.position.y, y * 0.2, follow)
    // NDC → 群組平面座標（忽略群組的小角度旋轉）
    const toLocal = ([nx, ny]: Vec2): Vec2 => [
      ((nx * viewport.width) / 2 - g.position.x) / fit,
      ((ny * viewport.height) / 2 - g.position.y) / fit,
    ]
    const w = wand.current
    wandLocal.current.target = w.ndc && toLocal(w.ndc)
    if (w.tap && w.tap.id !== wandLocal.current.hit?.id) wandLocal.current.hit = { at: toLocal(w.tap.ndc), id: w.tap.id }
  })
  return (
    <group ref={group} scale={fit}>
      {photos.map((p, i) => (
        <Card key={p.name} photo={p} pos={pos[i]} tilt={i === 0 ? 0.1 : -0.08} />
      ))}
      {BITS.map((b, i) => (
        <Trinket key={i} {...b} wand={wandLocal} />
      ))}
    </group>
  )
}

export default function Hero3D({ photos, onReady, tilt }: HeroProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const wand = useRef<Wand>({ ndc: null, tap: null })
  const toNdc = (e: ReactPointerEvent): Vec2 => {
    const r = wrapRef.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)]
  }
  const [visible, setVisible] = useState(true)
  // 開場捲出視窗後停止渲染，省 GPU
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    io.observe(wrapRef.current!)
    return () => io.disconnect()
  }, [])
  return (
    <div
      className="hero3d"
      ref={wrapRef}
      // 只有滑鼠才有「懸停吸引」；觸控只有點一下彈開
      onPointerMove={(e) => (wand.current.ndc = e.pointerType === 'mouse' ? toNdc(e) : null)}
      onPointerLeave={() => (wand.current.ndc = null)}
      onPointerDown={(e) => (wand.current.tap = { ndc: toNdc(e), id: (wand.current.tap?.id ?? 0) + 1 })}
    >
      <Canvas frameloop={visible ? 'always' : 'never'} dpr={[1, 2]} camera={{ position: [0, 0, 6.5], fov: 45 }} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 4, 5]} intensity={1.6} />
        <directionalLight position={[-4, -2, 2]} intensity={0.5} color={LAVENDER} />
        <Suspense fallback={null}>
          <Scene photos={photos} onReady={onReady} tilt={tilt} wand={wand} />
        </Suspense>
      </Canvas>
    </div>
  )
}
