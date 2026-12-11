import { describe, expect, it } from 'vitest'
import { smartSnap } from './guides'

const box = (x: number, y: number, w = 100, h = 60) => ({ x, y, w, h })

describe('smart guides', () => {
  it('snaps edges and centres within the threshold only', () => {
    const r = smartSnap(box(103, 297), [box(0, 0)], 6)
    expect(r.dx).toBe(-3) // left edges align
    expect(r.guides.length).toBeGreaterThan(0)
    expect(smartSnap(box(120, 297), [box(0, 0)], 6).dx).toBe(0)
  })

  it('snaps to the spacing already used between neighbours', () => {
    // A at 0, B at 140 (gap 40); dragged C near 280 should land at 280 (gap 40 after B)
    const r = smartSnap(box(284, 500), [box(0, 500), box(140, 500)], 6)
    expect(r.dx).toBe(-4)
    expect(r.guides.some((g) => g.gap)).toBe(true)
  })

  it('centres between two neighbours', () => {
    const r = smartSnap(box(203, 0), [box(0, 0), box(400, 0)], 6)
    expect(r.dx).toBe(-3) // equal gaps of 100
  })
})
