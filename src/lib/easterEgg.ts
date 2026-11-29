// 隱藏彩蛋的觸發判斷（純函式，好測試）

/** 回傳的函式每點一下呼叫一次（傳入當下毫秒），windowMs 內點滿 n 下回傳 true */
export function createTapCounter(n = 5, windowMs = 2000): (now: number) => boolean {
  let taps: number[] = []
  return (now) => {
    taps = [...taps.filter((t) => now - t <= windowMs), now]
    if (taps.length < n) return false
    taps = []
    return true
  }
}

/** 回傳的函式每按一個鍵呼叫一次，依序打完 word 回傳 true（不分大小寫） */
export function createSequence(word = 'meow'): (key: string) => boolean {
  let typed = ''
  return (key) => {
    typed = (typed + key.toLowerCase()).slice(-word.length)
    if (typed !== word) return false
    typed = ''
    return true
  }
}

/** 觸發彩蛋：任何地方 dispatch 這個事件，EasterEgg 元件就會播放 */
export const MEOW_EVENT = 'meow'
