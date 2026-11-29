import { afterEach, describe, expect, it, vi } from 'vitest'
import { addPet, readPets } from './pets'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('pets', () => {
  it('累加並存進 localStorage', () => {
    expect(readPets('guagua')).toBe(0)
    addPet('guagua')
    expect(addPet('guagua')).toBe(2)
    expect(readPets('guagua')).toBe(2)
    expect(localStorage.getItem('pets:guagua')).toBe('2')
  })

  it('localStorage 不能用時仍在當次頁面累加', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(addPet('gaogao')).toBe(1)
    expect(addPet('gaogao')).toBe(2)
    expect(readPets('gaogao')).toBe(2)
  })
})
