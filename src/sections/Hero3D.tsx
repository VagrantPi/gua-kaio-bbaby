import { Suspense, useEffect, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, Image, RoundedBox } from '@react-three/drei'
import { MathUtils, type Group } from 'three'
import { srcAtWidth, type Photo } from '../lib/photos'
import type { Tilt } from '../lib/tilt'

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

function Trinket({ kind, color, pos, s }: Bit) {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    if (!ref.current) return
    if (kind === 'yarn') ref.current.rotation.x += dt * 0.4
    ref.current.rotation.y += dt * 0.6
  })
  const mat = <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} />
  return (
    <Float speed={2.2} rotationIntensity={0.8} floatIntensity={1.4} position={pos} scale={s}>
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

type SceneProps = { photos: Photo[]; onReady: (ready: boolean) => void; tilt: RefObject<Tilt | null> }

function Scene({ photos, onReady, tilt }: SceneProps) {
  const group = useRef<Group>(null)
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
  })
  return (
    <group ref={group} scale={fit}>
      {photos.map((p, i) => (
        <Card key={p.name} photo={p} pos={pos[i]} tilt={i === 0 ? 0.1 : -0.08} />
      ))}
      {BITS.map((b, i) => (
        <Trinket key={i} {...b} />
      ))}
    </group>
  )
}

export default function Hero3D({ photos, onReady, tilt }: SceneProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  // 開場捲出視窗後停止渲染，省 GPU
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    io.observe(wrapRef.current!)
    return () => io.disconnect()
  }, [])
  return (
    <div className="hero3d" ref={wrapRef}>
      <Canvas frameloop={visible ? 'always' : 'never'} dpr={[1, 2]} camera={{ position: [0, 0, 6.5], fov: 45 }} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 4, 5]} intensity={1.6} />
        <directionalLight position={[-4, -2, 2]} intensity={0.5} color={LAVENDER} />
        <Suspense fallback={null}>
          <Scene photos={photos} onReady={onReady} tilt={tilt} />
        </Suspense>
      </Canvas>
    </div>
  )
}
