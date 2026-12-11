import { describe, expect, it } from 'vitest'
import { demoProject, newEl, storyEls } from './model'
import { structureOf, tensionCurve } from './tension'
import { translate } from './i18n'
import { MAIN, type El } from './types'

const t = (k: string, v?: Record<string, string | number>) => translate('es', k, v)
const cards = (n: number, marks: Record<number, Partial<El>> = {}) =>
  Array.from({ length: n }, (_, i) => newEl('scene', MAIN, 0, 0, marks[i] ?? {}))

describe('structure map', () => {
  it('peaks at the climax, dips after turns and releases at the end', () => {
    const v = tensionCurve(cards(20, { 4: { role: 'inciting' }, 9: { role: 'midpoint' }, 13: { role: 'turn' }, 17: { role: 'climax' } }))
    expect(v).toHaveLength(20)
    expect(Math.max(...v)).toBe(v[17])
    expect(v[17]).toBe(1)
    expect(v[19]).toBeLessThan(v[17])
    expect(v[6]).toBeLessThan(v[4]) // valley after the inciting incident
    expect(v[13]).toBeGreaterThan(v[9]) // later turns sit higher
    expect(v.every((x) => x >= 0 && x <= 1)).toBe(true)
  })

  it('respects manual tension and works with no marks or a single card', () => {
    expect(tensionCurve(cards(5, { 2: { tension: 9 } }))[2]).toBeCloseTo(0.9)
    const plain = tensionCurve(cards(6))
    expect(plain[5]).toBeGreaterThan(plain[0])
    expect(tensionCurve(cards(1))).toHaveLength(1)
    expect(tensionCurve([])).toEqual([])
  })

  it('handles pilot and film specific functions', () => {
    const pilot = tensionCurve(cards(12, { 0: { role: 'teaser' }, 3: { role: 'inciting' }, 7: { role: 'actOut' }, 11: { role: 'cliffhanger' } }))
    expect(pilot[0]).toBeGreaterThan(pilot[1]) // the teaser hooks, then the episode settles
    expect(pilot[11]).toBeGreaterThan(pilot[7]) // ends high, no release after a cliffhanger
    const film = tensionCurve(cards(12, { 6: { role: 'plot1' }, 8: { role: 'crisis' }, 10: { role: 'climax' }, 11: { role: 'resolution' } }))
    expect(film[8]).toBeLessThan(film[6]) // crisis is a valley
    expect(film[11]).toBeLessThan(film[10])
  })

  it('brackets the demo cards by the act frames they sit in', () => {
    const p = demoProject(t)
    const { items, spans } = structureOf(p, MAIN)
    expect(items).toEqual(storyEls(p, MAIN))
    expect(spans.map((s) => s.title)).toHaveLength(3)
    expect(spans[0].from).toBe(0)
    expect(spans[2].to).toBe(items.length - 1)
  })
})
