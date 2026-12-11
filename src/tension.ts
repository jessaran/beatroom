import { outlineGroups, boardEls } from './model'
import type { El, Project, Role } from './types'

/** Height each dramatic function lifts a card above the rising baseline (negative: a valley). */
const LIFT: Partial<Record<Role, number>> = {
  inciting: 0.14, plot1: 0.2, turn: 0.2, actOut: 0.2, revelation: 0.18, midpoint: 0.16, plot2: 0.24, crisis: -0.08,
}
/** Functions with a fixed height wherever they fall. */
const FIXED: Partial<Record<Role, number>> = { teaser: 0.45, climax: 1, cliffhanger: 0.92, resolution: 0.3, tag: 0.28 }

/**
 * Tension 0-1 for each card in narrative order. Marked cards (role or manual tension) are anchors;
 * the rest are interpolated between anchors with a sag, so tension drops after each peak and builds again.
 */
export function tensionCurve(items: El[]): number[] {
  const n = items.length
  if (!n) return []
  const pos = (i: number) => (n > 1 ? i / (n - 1) : 0)
  const base = (i: number) => 0.18 + 0.5 * pos(i)
  const anchors: { i: number; v: number }[] = []
  items.forEach((e, i) => {
    if (e.tension != null) anchors.push({ i, v: e.tension / 10 })
    else if (e.role && FIXED[e.role] != null) anchors.push({ i, v: FIXED[e.role]! })
    else if (e.role) anchors.push({ i, v: Math.min(0.92, base(i) + (LIFT[e.role] ?? 0.15)) })
  })
  const climax = anchors.find((a) => items[a.i].role === 'climax')
  if (!anchors.length || anchors[0].i > 0) anchors.unshift({ i: 0, v: 0.15 })
  if (anchors[anchors.length - 1].i < n - 1) {
    // after a marked climax the story releases; otherwise it keeps rising to the end
    anchors.push({ i: n - 1, v: climax ? climax.v * 0.55 : base(n - 1) })
  }
  const out = new Array<number>(n)
  for (let k = 0; k < anchors.length; k++) {
    const a = anchors[k]
    out[a.i] = a.v
    const b = anchors[k + 1]
    if (!b) break
    const gap = b.i - a.i
    const sag = Math.min(0.22, 0.045 * gap)
    for (let i = a.i + 1; i < b.i; i++) {
      const t = (i - a.i) / gap
      out[i] = a.v + (b.v - a.v) * t - sag * Math.sin(Math.PI * t)
    }
  }
  return out.map((v) => Math.min(1, Math.max(0.03, v)))
}

export interface Span { title: string; from: number; to: number }

/**
 * Story cards of a board in narrative order, plus the blocks to bracket under the axis:
 * episodes on a season board, otherwise the frames (acts, sequences) each card sits in.
 */
export function structureOf(p: Project, board: string): { items: El[]; spans: Span[] } {
  const groups = outlineGroups(p, board)
  const items = groups.flatMap((g) => g.items)
  const spans: Span[] = []
  const push = (title: string, i: number) => {
    const last = spans[spans.length - 1]
    if (last && last.title === title && last.to === i - 1) last.to = i
    else spans.push({ title, from: i, to: i })
  }
  if (groups.length > 1) {
    let i = 0
    for (const g of groups) for (const _ of g.items) push(g.title, i++)
  } else {
    const frames = boardEls(p, board).filter((e) => e.type === 'frame')
    items.forEach((e, i) => {
      const cx = e.x + e.w / 2, cy = e.y + 30
      const f = frames.find((f) => cx >= f.x && cx <= f.x + f.w && cy >= f.y && cy <= f.y + (f.h ?? 0))
      if (f) push(f.title || '', i)
    })
  }
  return { items, spans: spans.filter((s) => s.title) }
}
