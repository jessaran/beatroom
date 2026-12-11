import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { cloneEls, createProject, demoProject, frameAround, frameAt, putInFrame, moveCard, moveEls, newEl, orderFromLayout, outlineGroups, removeEls, storyEls } from './model'
import { parseImport, validateProject } from './db'
import { translate } from './i18n'
import { MAIN, SCHEMA } from './types'

const t = (k: string, v?: Record<string, string | number>) => translate('es', k, v)

describe('model', () => {
  it('orders cards from layout by rows and by columns', () => {
    let p = createProject('x', 'film', 'empty', t)
    const a = newEl('scene', MAIN, 300, 0), b = newEl('scene', MAIN, 0, 10), c = newEl('scene', MAIN, 0, 400)
    p = { ...p, els: [a, b, c] }
    expect(storyEls(orderFromLayout(p, MAIN, 'rows'), MAIN).map((e) => e.id)).toEqual([b.id, a.id, c.id])
    expect(storyEls(orderFromLayout(p, MAIN, 'cols'), MAIN).map((e) => e.id)).toEqual([b.id, c.id, a.id])
  })

  it('moves a card between episodes without duplicating it', () => {
    let p = createProject('s', 'series', 'episodes', t)
    const [e1, e2] = p.seasons[0].episodes
    const cards = [0, 1, 2].map((i) => newEl('scene', e1.id, i * 300, 0, { order: i }))
    const other = newEl('scene', e2.id, 0, 0, { order: 0 })
    p = { ...p, els: [...cards, other], links: [{ id: 'l', board: e1.id, source: cards[0].id, target: cards[1].id }] }
    p = moveCard(p, cards[0].id, e2.id, 0)
    expect(p.els).toHaveLength(4)
    expect(storyEls(p, e2.id).map((e) => e.id)).toEqual([cards[0].id, other.id])
    expect(storyEls(p, e1.id).map((e) => e.id)).toEqual([cards[1].id, cards[2].id])
    expect(p.links).toHaveLength(0) // links never cross boards
    // reorder inside a board
    p = moveCard(p, cards[2].id, e1.id, 0)
    expect(storyEls(p, e1.id).map((e) => e.id)).toEqual([cards[2].id, cards[1].id])
    // season outline shows each episode once
    expect(outlineGroups(p, p.seasons[0].id).slice(0, 2).map((g) => g.items.length)).toEqual([2, 2])
  })

  it('clones with new ids and keeps links between copies; removal drops dangling links', () => {
    const p0 = demoProject(t)
    const pair = p0.links[0]
    const els = p0.els.filter((e) => e.id === pair.source || e.id === pair.target)
    const { project, ids } = cloneEls(p0, els, p0.links, MAIN, 30, 30)
    expect(ids).toHaveLength(2)
    expect(project.links).toHaveLength(p0.links.length + 1)
    expect(removeEls(project, [ids[0]]).links).toHaveLength(p0.links.length)
    const moved = moveEls(project, ids, 'elsewhere')
    expect(moved.els.filter((e) => e.board === 'elsewhere')).toHaveLength(2)
    expect(moved.links.find((l) => l.board === 'elsewhere')).toBeTruthy()
  })
})

describe('import validation', () => {
  it('round-trips an exported project and a backup', () => {
    const p = demoProject(t)
    const single = JSON.stringify({ kind: 'beatroom-project', schema: SCHEMA, project: p })
    const back = parseImport(single)[0]
    expect(back.els).toEqual(p.els)
    expect(back.links.map((l) => [l.source, l.target])).toEqual(p.links.map((l) => [l.source, l.target]))
    expect({ ...back, els: 0, links: 0 }).toEqual({ ...p, els: 0, links: 0 })
    const backup = JSON.stringify({ kind: 'beatroom-backup', schema: SCHEMA, projects: [p, p] })
    expect(parseImport(backup)).toHaveLength(2)
  })

  it('rejects broken or newer files', () => {
    expect(() => parseImport('{nope')).toThrow('json')
    expect(() => parseImport('{"a":1}')).toThrow('invalid')
    const p = demoProject(t)
    expect(() => validateProject({ ...p, schema: SCHEMA + 1 })).toThrow('newer')
    expect(() => validateProject({ ...p, els: [{ id: 1 }] })).toThrow('invalid')
  })

  it('cleans unknown colours and drops links to missing cards', () => {
    const p = demoProject(t)
    const raw = { ...p, els: p.els.map((e, i) => (i === 0 ? { ...e, color: 'neon' } : e)), links: [...p.links, { id: 'x', board: MAIN, source: 'nope', target: 'nope2' }] }
    const v = validateProject(JSON.parse(JSON.stringify(raw)))
    expect(v.els[0].color).toBe('white')
    expect(v.links).toHaveLength(p.links.length)
  })
})

describe('frames', () => {
  it('moves cards into an act and keeps the outline in act order', () => {
    const p = demoProject(t)
    const frames = p.els.filter((e) => e.type === 'frame')
    const act1 = frames.find((f) => f.title?.includes('I') && !f.title.includes('II'))!
    const story = storyEls(p, MAIN)
    const last = story[story.length - 1]
    expect(frameAt(p, last)?.id).not.toBe(act1.id)
    const q = putInFrame(p, [last.id], act1.id)
    const moved = q.els.find((e) => e.id === last.id)!
    expect(frameAt(q, moved)?.id).toBe(act1.id)
    const order = storyEls(q, MAIN).map((e) => frameAt(q, e)?.id)
    const idx = order.lastIndexOf(act1.id)
    expect(storyEls(q, MAIN)[idx].id).toBe(last.id) // it now closes act I in the outline
  })

  it('wraps a selection in a new frame that contains it', () => {
    const p = demoProject(t)
    const ids = storyEls(p, MAIN).slice(0, 2).map((e) => e.id)
    const r = frameAround(p, ids)
    for (const id of ids) expect(frameAt(r.project, r.project.els.find((e) => e.id === id)!)?.id).toBe(r.id)
  })
})
