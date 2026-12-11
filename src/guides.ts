/** Smart guides: snap a dragged box to the edges and centres of others, and to equal spacing. */

export interface Box { x: number; y: number; w: number; h: number; frame?: boolean }
export interface Guide { x1: number; y1: number; x2: number; y2: number; gap?: boolean }

type Cand = { d: number; guides: (dx: number) => Guide[] }

const flip = (b: Box): Box => ({ x: b.y, y: b.x, w: b.h, h: b.w, frame: b.frame })
const flipG = (g: Guide): Guide => ({ x1: g.y1, y1: g.x1, x2: g.y2, y2: g.x2, gap: g.gap })

/** Candidates along x (the y axis is handled by transposing). */
function along(b: Box, others: Box[], thr: number): Cand[] {
  const out: Cand[] = []
  const bs = [b.x, b.x + b.w / 2, b.x + b.w]
  for (const o of others) {
    for (const ov of [o.x, o.x + o.w / 2, o.x + o.w]) {
      for (const bv of bs) {
        const d = ov - bv
        if (Math.abs(d) <= thr) out.push({ d, guides: () => [{ x1: ov, x2: ov, y1: Math.min(b.y, o.y) - 12, y2: Math.max(b.y + b.h, o.y + o.h) + 12 }] })
      }
    }
  }
  // equal spacing among the boxes sharing a row with the dragged one
  const row = others.filter((o) => !o.frame && o.y < b.y + b.h && o.y + o.h > b.y).sort((a, c) => a.x - c.x)
  const gaps: { g: number; a: Box; c: Box }[] = []
  for (let i = 0; i < row.length - 1; i++) {
    const g = row[i + 1].x - (row[i].x + row[i].w)
    if (g > 0) gaps.push({ g, a: row[i], c: row[i + 1] })
  }
  const mid = b.x + b.w / 2
  const left = row.filter((o) => o.x + o.w <= mid).sort((a, c) => c.x + c.w - (a.x + a.w))[0]
  const right = row.filter((o) => o.x >= mid).sort((a, c) => a.x - c.x)[0]
  const yOf = (a: Box, c: Box) => (Math.max(a.y, c.y) + Math.min(a.y + a.h, c.y + c.h)) / 2
  const seg = (x1: number, x2: number, y: number): Guide => ({ x1, x2, y1: y, y2: y, gap: true })
  for (const { g, a, c } of gaps) {
    if (left) {
      const d = left.x + left.w + g - b.x
      if (Math.abs(d) <= thr) out.push({ d, guides: (dx) => [seg(left.x + left.w, b.x + dx, yOf(left, b)), seg(a.x + a.w, c.x, yOf(a, c))] })
    }
    if (right) {
      const d = right.x - g - b.w - b.x
      if (Math.abs(d) <= thr) out.push({ d, guides: (dx) => [seg(b.x + dx + b.w, right.x, yOf(right, b)), seg(a.x + a.w, c.x, yOf(a, c))] })
    }
  }
  if (left && right && right.x > left.x + left.w + b.w) {
    const d = (left.x + left.w + right.x) / 2 - b.w / 2 - b.x
    if (Math.abs(d) <= thr) out.push({ d, guides: (dx) => [seg(left.x + left.w, b.x + dx, yOf(left, b)), seg(b.x + dx + b.w, right.x, yOf(right, b))] })
  }
  return out
}

function best(cands: Cand[]): { d: number; guides: Guide[] } {
  if (!cands.length) return { d: 0, guides: [] }
  const d = cands.reduce((m, c) => (Math.abs(c.d) < Math.abs(m.d) ? c : m)).d
  const seen = new Set<string>()
  const guides = cands.filter((c) => Math.abs(c.d - d) < 0.5).flatMap((c) => c.guides(d))
    .filter((g) => { const k = [g.x1, g.y1, g.x2, g.y2].map(Math.round).join(); return !seen.has(k) && !!seen.add(k) })
  return { d, guides }
}

export function smartSnap(b: Box, others: Box[], thr: number): { dx: number; dy: number; guides: Guide[] } {
  const x = best(along(b, others, thr))
  const y = best(along(flip(b), others.map(flip), thr))
  return { dx: x.d, dy: y.d, guides: [...x.guides, ...y.guides.map(flipG)] }
}
