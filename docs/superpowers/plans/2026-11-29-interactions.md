# 互動效果 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 加入摸摸貓咪、逗貓棒、隱藏彩蛋三個互動。
**Architecture:** 判斷邏輯放純函式（`src/lib/`）並單元測試；元件只接事件與畫面。沿用 `useMotionTier`、`gsap`、`burstConfetti` 的既有寫法。
**Tech Stack:** React 19、GSAP、R3F、Vitest + Testing Library。
**Spec:** `docs/superpowers/specs/2026-11-29-interactions-design.md`
**Execution:** Native（使用者已同意在本對話直接做）。

## Global Constraints
- 減少動態（tier `reduced`）：計數照常；無愛心、無晃動、無吸引／彈開、彩蛋只顯示「喵！」1.5 秒。
- 單純點擊卡片仍翻面；頁面上下捲動不能被擋。
- localStorage key：`pets:<catId>`；讀寫失敗不可讓畫面壞掉。
- 不捏造內容；UI 文字繁中；commit 繁中 + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Review Focus
1. localStorage 不可用（無痕／被擋）→ 計數仍在當次頁面累加，不報錯。（Task 1）
2. 按住徽章不動再放開 → 視為點擊，翻面；有移動 → 不翻面。（Task 1）
3. 連點 5 下超過 2 秒 → 不觸發；觸發後冷卻期間再觸發 → 不重複。（Task 3）
4. 在輸入框打字含 `meow` → 不觸發（網站目前無輸入框，仍要排除 input/textarea）。（Task 3）
5. 彈開衝量結束後小物回到原位，不會越飛越遠。（Task 2）

---

### Task 1: 摸摸貓咪
**Files:** Create `src/lib/pets.ts`、`src/lib/pets.test.ts`；Modify `src/sections/MeetUs.tsx`、`src/sections/sections.css`、`src/sections/sections.test.tsx`
**Interfaces — Produces:** `readPets(catId: string): number`、`addPet(catId: string): number`（回傳新值；storage 失敗時用模組內 Map 備援）、`PET_STEP_PX = 70`。
- [ ] 測試：`addPet('guagua')` 兩次 → `readPets` 為 2、localStorage `pets:guagua` 為 `'2'`；`localStorage.setItem` 丟錯時 `addPet` 仍回 1、2。
- [ ] 測試（sections.test）：在呱呱徽章 pointerDown → pointerMove 累計 150px → pointerUp，顯示「呱呱被摸了 2 下」、卡片 `aria-pressed` 仍為 false；只 pointerDown/Up 不移動再 click → 翻面。
- [ ] 跑測試確認失敗 → 實作 → 通過 → commit。

### Task 2: 逗貓棒
**Files:** Create `src/lib/wand.ts`、`src/lib/wand.test.ts`；Modify `src/sections/Hero3D.tsx`、`src/sections/hero.css`
**Interfaces — Produces:** `attractOffset(home: [number, number], target: [number, number] | null, strength = 0.35, maxDist = 1.2): [number, number]`（朝 target 偏移，長度上限 maxDist；target null 回 [0,0]）；`pushImpulse(home, hit, power = 2.5): [number, number]`（從 hit 指向 home 的單位向量 × power / (1 + 距離)）。
- [ ] 測試：target null → [0,0]；target 很遠 → 偏移長度 ≤ 1.2 且方向正確；`pushImpulse` 方向為 hit→home、距離越遠越小。
- [ ] 實作：Trinket 每幀把位置 lerp 到 `home + attract + impulse`，impulse 每幀乘 0.9 衰減（Review Focus 5）。桌面以 `pointer`（只在滑鼠懸停時算 target），點擊／觸控用 R3F `onPointerDown` 於 hero 平面算 hit 點。hero 區 `cursor` 用內嵌 SVG 逗貓棒。reduced 不會進 3D，無需處理。
- [ ] 瀏覽器驗證：滑鼠靠近小物會被吸、點擊會彈開後回位；commit。

### Task 3: 隱藏彩蛋
**Files:** Create `src/lib/easterEgg.ts`、`src/lib/easterEgg.test.ts`、`src/effects/EasterEgg.tsx`、`src/effects/easterEgg.css`；Modify `src/sections/Hero.tsx`、`src/App.tsx`
**Interfaces — Produces:** `createTapCounter(n = 5, windowMs = 2000): (now: number) => boolean`；`createSequence(word = 'meow'): (key: string) => boolean`；`<EasterEgg />`（掛在 App，監聽 keydown 與 `window` 自訂事件 `meow`）；Hero 標題 onClick 用 tap counter，命中時 `window.dispatchEvent(new Event('meow'))`。
- [ ] 測試：5 下在 2 秒內 → 第 5 下 true；第 5 下在 2.1 秒 → false；`m,e,o,w` → 最後 true，`m,e,x,m,e,o,w` → 最後 true，大寫 `MEOW` 也算。
- [ ] 測試（元件）：dispatch `meow` → 出現 `.egg`；冷卻 3.5 秒內再 dispatch 不新增；reduced 時只出現文字「喵！」；keydown 目標為 input 時不計入。
- [ ] 實作：掌印 18 個由上落下（gsap），小貓 CSS 走過，3 秒後移除；commit。

### Task 4: 驗收與部署
- [ ] `npm test`、`npm run build`、`npm run check:exif` 全過。
- [ ] 瀏覽器桌面與 375px 手機各試三個互動，console 無錯。
- [ ] push，等 Actions 成功，線上確認。
