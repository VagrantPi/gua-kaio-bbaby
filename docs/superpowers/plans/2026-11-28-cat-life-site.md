# 呱呱與糕糕生活紀錄網站 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 本地可跑的單頁網站，用繽紛 3D 與 GSAP 特效展示呱呱、糕糕的照片、日記與里程碑。

**Architecture:** Vite + React 靜態單頁。內容來自 `src/content/*.json`（Zod 驗證）與專案根目錄 `assets/` 的照片（`import.meta.glob` + `vite-imagetools` 建置時縮圖並去 EXIF）。特效分三級（full / lite / reduced），由純函式 `getMotionTier` 依裝置能力決定。

**Tech Stack:** Vite、React 19、TypeScript、GSAP 3（ScrollTrigger、SplitText、MorphSVGPlugin、Physics2DPlugin、Flip，`@gsap/react`）、three + @react-three/fiber + @react-three/drei、lenis、vite-imagetools、zod、Vitest + @testing-library/react。

**Spec:** `docs/superpowers/specs/2026-11-28-cat-life-site-design.md`

## Global Constraints

- 只做本地：`npm run dev` / `npm run build && npm run preview`，不設定任何部署。
- **不捏造內容**：`cats.json` 只填名字與外觀；`diary.json`、`milestones.json` 為 `[]`；照片無說明文字、不標註屬於哪隻貓。
- 呱呱 = 賓士貓（黑白）；糕糕 = 白色英國短毛貓。
- 照片來源：專案根目錄 `assets/`；輸出 WebP，寬 480 / 960 / 1600；不得保留 EXIF。
- `index.html` 含 `<meta name="robots" content="noindex">`。
- `prefers-reduced-motion: reduce` → 無 3D、無彩紙、無飛入，只淡入。
- 照片牆每批 20 張。
- 配色 token：粉紅 `#FF8FB1`、薄荷 `#7FD8BE`、奶油黃 `#FFE38A`、天空藍 `#8EC5FF`、薰衣草 `#C3A6FF`、背景 `#FFF8F0`；字體 Google Fonts「Zen Maru Gothic」。
- UI 文字使用繁體中文；commit message 繁體中文。

## Review Focus

1. 使用者手改 `diary.json` 打錯（缺欄位、日期格式錯、`catIds` 寫了不存在的貓）→ 頁面顯示指出哪一筆、哪個欄位錯的提示，不是白屏。（Task 1）
2. 日記 `photo` 指向 `assets/` 中不存在的檔名 → 同上，提示訊息含該檔名。（Task 1）
3. 手機傳來的副檔名大寫（`.JPG`、`.JPEG`）→ 照片牆照樣顯示。（Task 2）
4. 舊手機 / WebGL 不可用 → 自動改 2D 開場，不報錯。（Task 3、4）
5. 輸出圖片殘留 GPS EXIF → 建置後檢查必須為無。（Task 2）

---

### Task 1: 專案骨架 + 內容 schema

**Files:**
- Create: `package.json`、`vite.config.ts`、`tsconfig.json`、`index.html`、`src/main.tsx`、`src/App.tsx`、`src/styles/theme.css`
- Create: `src/content/cats.json`、`src/content/diary.json`、`src/content/milestones.json`、`src/content/README.md`
- Create: `src/lib/content.ts`
- Test: `src/lib/content.test.ts`

**Interfaces:**
- Produces:
  - `type Cat = { id: 'guagua' | 'gaogao'; name: string; look: string; color: string }`
  - `type DiaryEntry = { date: string /* YYYY-MM-DD */; catIds: Cat['id'][]; photo?: string; text: string }`
  - `type Milestone = { date: string; catId: Cat['id']; title: string; emoji: string }`
  - `validateContent(raw: { cats: unknown; diary: unknown; milestones: unknown }, photoNames: string[]): { ok: true; cats: Cat[]; diary: DiaryEntry[]; milestones: Milestone[] } | { ok: false; errors: string[] }`
  - `ContentErrorBanner({ errors }: { errors: string[] })`（在 `App.tsx` 內或獨立檔皆可）

- [ ] **Step 1:** `git init`；`npm create vite@latest . -- --template react-ts`；安裝上方 Tech Stack 全部套件；`package.json` 加 `"test": "vitest run"`。`.gitignore` 加 `node_modules`、`dist`。
- [ ] **Step 2:** 寫 `cats.json`：`[{ "id":"guagua","name":"呱呱","look":"賓士貓","color":"#2B2B2B" }, { "id":"gaogao","name":"糕糕","look":"白色英國短毛貓","color":"#FFFFFF" }]`；`diary.json`、`milestones.json` 為 `[]`；`README.md` 各給一筆範例格式（標明為範例，不放進 JSON）。
- [ ] **Step 3: 寫失敗測試** `content.test.ts`：
  - `validateContent` 對上述真實 JSON → `ok === true`，`diary.length === 0`
  - diary `[{ date:'2026-13-40', catIds:['guagua'], text:'x' }]` → `ok === false`，`errors[0]` 含 `diary[0]` 與 `date`
  - diary `catIds:['mimi']` → errors 含 `mimi`
  - diary `photo:'nope.jpg'`，`photoNames=['a.jpg']` → errors 含 `nope.jpg`
  - diary 缺 `text` → errors 含 `diary[0]` 與 `text`
- [ ] **Step 4:** `npm test` → FAIL（函式不存在）。
- [ ] **Step 5:** 以 zod 實作 `validateContent`；日期用 regex + `Date` 有效性檢查；錯誤訊息格式 `diary[i].field: 說明`。`App.tsx` 在 `ok:false` 時渲染 `ContentErrorBanner`（粉紅底、列出每條錯誤），否則渲染各區塊佔位。
- [ ] **Step 6:** `npm test` → PASS；`npm run dev` 開得起來。
- [ ] **Step 7:** Commit `初始化專案與內容驗證`。

### Task 2: 照片管線 + 分批

**Files:**
- Create: `src/lib/photos.ts`、`scripts/check-exif.mjs`
- Modify: `vite.config.ts`（加 `imagetools()`）
- Test: `src/lib/photos.test.ts`

**Interfaces:**
- Produces:
  - `type Photo = { name: string; picture: { sources: Record<string, string>; img: { src: string; w: number; h: number } } }`
  - `loadPhotos(): Photo[]`（依檔名排序）
  - `photoNames(): string[]`（給 `validateContent`）
  - `paginate<T>(items: T[], page: number, size = 20): T[]`（回傳第 0..page 批累積結果）
  - `isPhotoFile(name: string): boolean`

- [ ] **Step 1: 寫失敗測試**：
  - `isPhotoFile('A.JPG') === true`、`'b.jpeg'`、`'c.PNG'`、`'d.webp'` 皆 true；`'e.txt'` false
  - `paginate([...Array(45).keys()], 0).length === 20`；`page 1 → 40`；`page 2 → 45`；`page 9 → 45`
- [ ] **Step 2:** `npm test` → FAIL。
- [ ] **Step 3:** 實作。`loadPhotos` 用 `import.meta.glob('/assets/*.{jpg,JPG,jpeg,JPEG,png,PNG,webp,WEBP}', { eager: true, query: { w: '480;960;1600', format: 'webp', as: 'picture' }, import: 'default' })`。`vite.config.ts` 的 `imagetools` 保持預設的去 metadata（確認未開啟 `withMetadata` / `removeMetadata:false`）。
- [ ] **Step 4:** `npm test` → PASS。
- [ ] **Step 5:** `scripts/check-exif.mjs`：用 sharp（imagetools 已帶）讀 `dist/assets/*.webp` 的 `metadata()`，任一含 `exif` 即 exit 1。`package.json` 加 `"check:exif": "node scripts/check-exif.mjs"`。
- [ ] **Step 6:** `npm run build && npm run check:exif` → exit 0。
- [ ] **Step 7:** Commit `照片縮圖、去 EXIF 與分批載入`。

### Task 3: 特效分級 + GSAP / Lenis 基礎

**Files:**
- Create: `src/lib/motionTier.ts`、`src/lib/gsap.ts`、`src/hooks/useMotionTier.ts`、`src/hooks/useLenis.ts`
- Test: `src/lib/motionTier.test.ts`

**Interfaces:**
- Produces:
  - `type MotionTier = 'full' | 'lite' | 'reduced'`
  - `getMotionTier(env: { reducedMotion: boolean; webgl: boolean; cores?: number; memoryGB?: number }): MotionTier`
  - `useMotionTier(): MotionTier`（讀 `matchMedia`、建 canvas 測 WebGL、`navigator.hardwareConcurrency`、`navigator.deviceMemory`）
  - `src/lib/gsap.ts` 匯出已 `registerPlugin` 的 `gsap`、`ScrollTrigger`、`SplitText`、`MorphSVGPlugin`、`Physics2DPlugin`、`Flip`
  - `useLenis(enabled: boolean): void`（啟用時接 `ScrollTrigger.update`，`gsap.ticker` 驅動）

- [ ] **Step 1: 寫失敗測試**：
  - `reducedMotion:true` → `'reduced'`（不論其他）
  - `webgl:false` → `'lite'`
  - `cores:2` → `'lite'`；`memoryGB:2` → `'lite'`
  - `webgl:true, cores:8, memoryGB:8` → `'full'`；`cores`、`memoryGB` 皆 undefined 且 webgl → `'full'`
- [ ] **Step 2:** `npm test` → FAIL。
- [ ] **Step 3:** 實作；門檻：`cores <= 4 || memoryGB <= 4` → lite。
- [ ] **Step 4:** `npm test` → PASS。
- [ ] **Step 5:** Commit `特效分級與 GSAP、Lenis 設定`。

### Task 4: 3D 開場 + 2D 備援

**Files:**
- Create: `src/sections/Hero.tsx`、`src/sections/Hero3D.tsx`、`src/sections/Hero2D.tsx`

**Interfaces:**
- Consumes: `useMotionTier`、`loadPhotos`、`Cat[]`、`gsap` / `SplitText`
- Produces: `Hero({ cats, photos }: { cats: Cat[]; photos: Photo[] })` — tier `full` 渲染 `Hero3D`（`React.lazy` 載入，避免 three 進主 bundle），否則 `Hero2D`。

- [ ] **Step 1:** `Hero3D`：R3F `<Canvas>`，兩張帶圓角的照片卡（drei `Image`，各用一張照片的 960 版）漂浮旋轉（drei `Float`），周圍 6–10 個程序生成小物（毛線球＝torus knot、小魚乾＝扁平 capsule），配色用 Global Constraints token；滑鼠指標視差。標題「呱呱 & 糕糕的日常」用 SplitText 逐字彈入。
- [ ] **Step 2:** `Hero2D`：同標題，兩張照片以 CSS 漂浮；tier `reduced` 時只淡入。
- [ ] **Step 3: 驗證**：`npm run dev`，瀏覽器看 full 版有 3D；在 devtools 開「Emulate prefers-reduced-motion」重整 → 看到 2D 版且無動畫；`npm run build` 後確認 `three` 在獨立 chunk（`dist/assets` 有另一個大 js）。
- [ ] **Step 4:** Commit `3D 開場與 2D 備援`。

### Task 5: 認識我們、日記、里程碑、空狀態

**Files:**
- Create: `src/sections/MeetUs.tsx`、`src/sections/Diary.tsx`、`src/sections/Milestones.tsx`、`src/components/EmptyState.tsx`
- Test: `src/sections/sections.test.tsx`

**Interfaces:**
- Consumes: `Cat`、`DiaryEntry`、`Milestone`、`Photo`
- Produces: `MeetUs({ cats })`、`Diary({ entries, photos, cats })`、`Milestones({ items, cats })`、`EmptyState({ title, hint }: { title: string; hint: string })`

- [ ] **Step 1: 寫失敗測試**（@testing-library/react）：
  - `MeetUs` 渲染出「呱呱」「賓士貓」「糕糕」「白色英國短毛貓」，且不出現生日、體重、個性等欄位文字
  - `Diary({ entries: [] })` 渲染 `EmptyState`，文字含「還沒有日記」與「src/content/diary.json」
  - `Milestones({ items: [] })` 文字含「還沒有里程碑」
  - `Diary` 給一筆 `{ date:'2026-11-28', catIds:['gaogao'], text:'測試' }` → 顯示「糕糕」與「測試」
- [ ] **Step 2:** `npm test` → FAIL。
- [ ] **Step 3:** 實作。MeetUs 兩張卡 hover 翻面（背面只放名字與外觀）；Diary 為時間軸，ScrollTrigger 逐筆滑入（tier reduced 只淡入）；EmptyState 用貓掌 SVG + 輕微彈跳。
- [ ] **Step 4:** `npm test` → PASS。
- [ ] **Step 5:** Commit `認識我們、日記、里程碑區塊`。

### Task 6: 照片牆、大圖、彩紙、形變圖示

**Files:**
- Create: `src/sections/PhotoWall.tsx`、`src/components/Lightbox.tsx`、`src/effects/Confetti.tsx`、`src/effects/MorphIcon.tsx`
- Modify: `src/App.tsx`（組合全部區塊、啟用 `useLenis(tier !== 'reduced')`）

**Interfaces:**
- Consumes: `loadPhotos`、`paginate`、`useMotionTier`、`gsap` 全外掛
- Produces: `PhotoWall({ photos })`、`Lightbox({ photo, onClose })`、`burstConfetti(x: number, y: number): void`、`MorphIcon()`

- [ ] **Step 1:** PhotoWall：masonry（CSS columns，直橫照片不變形），`<picture>` 帶 srcset、`loading="lazy"`；每批 20 張，底部 sentinel 進入視窗（IntersectionObserver）時 `page+1`；只對新一批建立 ScrollTrigger 飛入（隨機方向、輕微旋轉）。
- [ ] **Step 2:** 點照片 → Lightbox 以 Flip 從縮圖放大，Esc / 點背景關閉；同時 `burstConfetti`（Physics2D，愛心＋糖果色圓點，約 30 顆，1.5 秒後移除 DOM）。tier reduced 不噴彩紙。
- [ ] **Step 3:** MorphIcon：區塊分隔處的 SVG 在捲動時 貓掌 → 愛心 → 魚骨頭（MorphSVG + ScrollTrigger scrub）。
- [ ] **Step 4: 驗證**：`npm run dev`，10 張照片全顯示；點照片有放大與彩紙；Esc 可關；在 `assets/` 暫時複製一張成 `TEST.JPG` → 重整後出現（驗完刪除）。
- [ ] **Step 5:** Commit `照片牆、大圖與彩紙特效`。

### Task 7: 整體驗收

- [ ] **Step 1:** `npm test`、`npm run build`、`npm run check:exif` 全過。
- [ ] **Step 2:** 瀏覽器桌面版從頭捲到底截圖；手機視窗（375×812）重整截圖，確認無橫向捲軸、開場為 2D 或 3D 正確、不卡頓。
- [ ] **Step 3:** 暫時把 `diary.json` 改成 `[{"date":"x","catIds":["mimi"],"text":"a"}]` → 頁面出現錯誤提示而非白屏 → 還原。
- [ ] **Step 4:** 檢查 `index.html` 有 noindex；頁面上沒有任何捏造的文字內容。
- [ ] **Step 5:** Commit `驗收修正`（若有）。
