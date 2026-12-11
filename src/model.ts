import { COLORS, MAIN, SCHEMA, isStory, type ColorKey, type El, type ElType, type Link, type Project, type Season } from './types'

export type T = (key: string, vars?: Record<string, string | number>) => string

export const uid = () => crypto.randomUUID()

export const SIZES: Record<ElType, { w: number; h?: number }> = {
  scene: { w: 240 },
  beat: { w: 200 },
  note: { w: 200, h: 160 },
  heading: { w: 360 },
  frame: { w: 900, h: 600 },
  divider: { w: 800, h: 6 },
}

const DEFAULT_COLOR: Record<ElType, ColorKey> = {
  scene: 'white', beat: 'purple', note: 'yellow', heading: 'white', frame: 'gray', divider: 'gray',
}

export function newEl(type: ElType, board: string, x: number, y: number, extra: Partial<El> = {}): El {
  return { id: uid(), type, board, x, y, ...SIZES[type], color: DEFAULT_COLOR[type], ...(isStory(type) ? { tags: [] } : {}), ...extra }
}

export function defaultLegend(t: T): Record<ColorKey, string> {
  return Object.fromEntries(COLORS.map((c) => [c, t(`legend.${c}`)])) as Record<ColorKey, string>
}

// ---------- queries ----------

export const boardEls = (p: Project, board: string) => p.els.filter((e) => e.board === board)

export const storyEls = (p: Project, board: string) =>
  p.els.filter((e) => e.board === board && isStory(e.type)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

export const nextOrder = (p: Project, board: string) =>
  p.els.reduce((m, e) => (e.board === board && isStory(e.type) ? Math.max(m, (e.order ?? 0) + 1) : m), 0)

export function findSeason(p: Project, board: string): Season | undefined {
  return p.seasons.find((s) => s.id === board || s.episodes.some((e) => e.id === board))
}

export const isSeasonBoard = (p: Project, board: string) => p.seasons.some((s) => s.id === board)

export function boardName(p: Project, board: string): string {
  if (board === MAIN) return p.name
  for (const s of p.seasons) {
    if (s.id === board) return s.name
    const ep = s.episodes.find((e) => e.id === board)
    if (ep) return `${s.name} · ${ep.name}`
  }
  return p.name
}

/** Every board a card can be moved/copied to. */
export function allBoards(p: Project): { id: string; name: string }[] {
  if (p.mode === 'film') return [{ id: MAIN, name: p.name }]
  return p.seasons.flatMap((s) => [{ id: s.id, name: s.name }, ...s.episodes.map((e) => ({ id: e.id, name: `${s.name} · ${e.name}` }))])
}

/** Outline groups for a board: a season board lists its own cards plus each episode's. */
export function outlineGroups(p: Project, board: string): { board: string; title: string; items: El[] }[] {
  const s = p.seasons.find((x) => x.id === board)
  if (!s) return [{ board, title: boardName(p, board), items: storyEls(p, board) }]
  const own = storyEls(p, s.id)
  return [
    ...(own.length ? [{ board: s.id, title: s.name, items: own }] : []),
    ...s.episodes.map((e) => ({ board: e.id, title: e.name, items: storyEls(p, e.id) })),
  ]
}

// ---------- immutable updates ----------

export function patchEls(p: Project, ids: Iterable<string>, patch: Partial<El> | ((e: El) => Partial<El>)): Project {
  const set = new Set(ids)
  return { ...p, els: p.els.map((e) => (set.has(e.id) ? { ...e, ...(typeof patch === 'function' ? patch(e) : patch) } : e)) }
}

export function addEls(p: Project, els: El[], links: Link[] = []): Project {
  return { ...p, els: [...p.els, ...els], links: [...p.links, ...links] }
}

export function removeEls(p: Project, ids: Iterable<string>, linkIds: Iterable<string> = []): Project {
  const set = new Set(ids)
  const lset = new Set(linkIds)
  return {
    ...p,
    els: p.els.filter((e) => !set.has(e.id)),
    links: p.links.filter((l) => !lset.has(l.id) && !set.has(l.source) && !set.has(l.target)),
  }
}

/** Free spot on a board, to the right of everything already there. */
export function freeSpot(p: Project, board: string) {
  const els = boardEls(p, board).filter((e) => e.type !== 'frame')
  if (!els.length) return { x: 0, y: 0 }
  return { x: Math.max(...els.map((e) => e.x + e.w)) + 40, y: Math.min(...els.map((e) => e.y)) }
}

// ---------- frames (acts, sequences, blocks) ----------

const CARD_H_EST = 120 // shortcut: card heights are only measured on screen; this estimate is enough to pack and enclose

/** The frame whose area holds the card's head (same rule the board uses to drag frame contents). */
export function frameAt(p: Project, e: El): El | undefined {
  const cx = e.x + e.w / 2, cy = e.y + 30
  // innermost frame wins when frames are nested (a sequence inside an act)
  return boardEls(p, e.board)
    .filter((f) => f.type === 'frame' && f.id !== e.id && cx >= f.x && cx <= f.x + f.w && cy >= f.y && cy <= f.y + (f.h ?? 0))
    .sort((a, b) => a.w * (a.h ?? 0) - b.w * (b.h ?? 0))[0]
}

/** Wraps the given elements in a new frame; returns its id so the caller can open it to name it. */
export function frameAround(p: Project, ids: string[]): { project: Project; id: string } {
  const els = p.els.filter((e) => ids.includes(e.id) && e.type !== 'frame')
  if (!els.length) return { project: p, id: '' }
  const x1 = Math.min(...els.map((e) => e.x)) - 40, y1 = Math.min(...els.map((e) => e.y)) - 80
  const x2 = Math.max(...els.map((e) => e.x + e.w)) + 40, y2 = Math.max(...els.map((e) => e.y + (e.h ?? CARD_H_EST))) + 40
  const f = newEl('frame', els[0].board, x1, y1, { w: x2 - x1, h: y2 - y1, title: '' })
  return { project: { ...p, els: [f, ...p.els] }, id: f.id }
}

/**
 * Moves cards into a frame: each takes the first free slot of the frame's grid (the frame grows if full),
 * and story cards go to the end of that frame's stretch of the outline.
 */
export function putInFrame(p: Project, ids: string[], frameId: string): Project {
  const f = p.els.find((e) => e.id === frameId && e.type === 'frame')
  if (!f) return p
  const SX = 280, SY = 150, X0 = f.x + 30, Y0 = f.y + 70
  const cols = Math.max(1, Math.floor((f.w - 40) / SX))
  const moving = p.els.filter((e) => ids.includes(e.id) && e.board === f.board && e.type !== 'frame')
  const used = new Set(
    boardEls(p, f.board).filter((e) => !ids.includes(e.id) && e.type !== 'frame' && frameAt(p, e)?.id === f.id)
      .map((e) => `${Math.round((e.x - X0) / SX)},${Math.round((e.y - Y0) / SY)}`),
  )
  const pos = new Map<string, { x: number; y: number }>()
  let slot = 0, bottom = f.y + (f.h ?? 0)
  for (const e of moving) {
    while (used.has(`${slot % cols},${Math.floor(slot / cols)}`)) slot++
    const x = X0 + (slot % cols) * SX, y = Y0 + Math.floor(slot / cols) * SY
    used.add(`${slot % cols},${Math.floor(slot / cols)}`)
    pos.set(e.id, { x, y })
    bottom = Math.max(bottom, y + CARD_H_EST + 30)
  }
  p = patchEls(p, pos.keys(), (e) => pos.get(e.id)!)
  p = patchEls(p, [f.id], { h: bottom - f.y })
  for (const e of moving.filter((m) => isStory(m.type))) {
    const list = storyEls(p, f.board).filter((x) => x.id !== e.id)
    const last = list.map((x, i) => (frameAt(p, x)?.id === f.id ? i : -1)).reduce((a, b) => Math.max(a, b), -1)
    p = moveCard(p, e.id, f.board, last >= 0 ? last + 1 : list.length)
  }
  return p
}

/** Moves a story card to `board` at narrative position `index` (no copies: same object). */
export function moveCard(p: Project, id: string, board: string, index: number): Project {
  const card = p.els.find((e) => e.id === id)
  if (!card) return p
  const list = storyEls(p, board).filter((e) => e.id !== id)
  index = Math.max(0, Math.min(index, list.length))
  const pos = card.board === board ? {} : freeSpot(p, board)
  list.splice(index, 0, { ...card, ...pos, board })
  const orders = new Map(list.map((e, i) => [e.id, i]))
  // links never cross boards
  const links = card.board === board ? p.links : p.links.filter((l) => l.source !== id && l.target !== id)
  return {
    ...p,
    links,
    els: p.els.map((e) => (e.id === id ? { ...e, ...pos, board, order: orders.get(id) } : orders.has(e.id) ? { ...e, order: orders.get(e.id) } : e)),
  }
}

/** Moves elements to another board as a block placed in free space; links that would cross boards are dropped. */
export function moveEls(p: Project, ids: string[], board: string): Project {
  const els = p.els.filter((e) => ids.includes(e.id) && e.board !== board).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  if (!els.length) return p
  const spot = freeSpot(p, board)
  const minX = Math.min(...els.map((e) => e.x)), minY = Math.min(...els.map((e) => e.y))
  let order = nextOrder(p, board)
  const moved = new Map(els.map((e) => [e.id, { board, x: e.x - minX + spot.x, y: e.y - minY + spot.y, ...(isStory(e.type) ? { order: order++ } : {}) }]))
  return {
    ...p,
    els: p.els.map((e) => (moved.has(e.id) ? { ...e, ...moved.get(e.id) } : e)),
    links: p.links.filter((l) => moved.has(l.source) === moved.has(l.target)).map((l) => (moved.has(l.source) ? { ...l, board } : l)),
  }
}

/** Clones elements (and links between them) into `board`, shifted by dx/dy. Returns the new ids. */
export function cloneEls(p: Project, els: El[], links: Link[], board: string, dx: number, dy: number): { project: Project; ids: string[] } {
  const map = new Map<string, string>()
  let order = nextOrder(p, board)
  const copies = [...els].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((e) => {
    const id = uid()
    map.set(e.id, id)
    return { ...e, id, board, x: e.x + dx, y: e.y + dy, tags: e.tags && [...e.tags], ...(isStory(e.type) ? { order: order++ } : {}) }
  })
  const newLinks = links
    .filter((l) => map.has(l.source) && map.has(l.target))
    .map((l) => ({ ...l, id: uid(), board, source: map.get(l.source)!, target: map.get(l.target)! }))
  return { project: addEls(p, copies, newLinks), ids: copies.map((c) => c.id) }
}

/** Copies elements to another board, placed in free space there. */
export function copyEls(p: Project, ids: string[], board: string): Project {
  const els = p.els.filter((e) => ids.includes(e.id))
  if (!els.length) return p
  const spot = freeSpot(p, board)
  const minX = Math.min(...els.map((e) => e.x)), minY = Math.min(...els.map((e) => e.y))
  return cloneEls(p, els, p.links, board, spot.x - minX, spot.y - minY).project
}

/**
 * Narrative order from the visual layout: reading order by rows (left→right, top→bottom)
 * or by columns (top→bottom, left→right). Cards whose top edges are within `tol` share a row/column.
 */
export function orderFromLayout(p: Project, board: string, mode: 'rows' | 'cols', tol = 80): Project {
  const [a, b] = mode === 'rows' ? (['y', 'x'] as const) : (['x', 'y'] as const)
  const cards = p.els.filter((e) => e.board === board && isStory(e.type)).sort((m, n) => m[a] - n[a])
  const lines: El[][] = []
  for (const c of cards) {
    const line = lines[lines.length - 1]
    if (line && c[a] - line[0][a] <= tol) line.push(c)
    else lines.push([c])
  }
  const sorted = lines.flatMap((l) => l.sort((m, n) => m[b] - n[b]))
  const orders = new Map(sorted.map((e, i) => [e.id, i]))
  return { ...p, els: p.els.map((e) => (orders.has(e.id) ? { ...e, order: orders.get(e.id) } : e)) }
}

/** Writes scene numbers (1..n) following narrative order. Beats are skipped. */
export function numberScenes(p: Project, boards: string[]): Project {
  const nums = new Map<string, string>()
  for (const b of boards) storyEls(p, b).filter((e) => e.type === 'scene').forEach((e, i) => nums.set(e.id, String(i + 1)))
  return patchEls(p, nums.keys(), (e) => ({ num: nums.get(e.id) }))
}

// ---------- projects & templates ----------

export type Template = 'empty' | 'three' | 'five' | 'sequences' | 'episodes' | 'plots'
export const FILM_TEMPLATES: Template[] = ['empty', 'three', 'five', 'sequences']
export const SERIES_TEMPLATES: Template[] = ['empty', 'episodes', 'plots']

export function emptyProject(name: string, mode: Project['mode'], t: T): Project {
  const now = Date.now()
  const p: Project = {
    schema: SCHEMA, id: uid(), name, mode, createdAt: now, updatedAt: now, openedAt: now,
    legend: defaultLegend(t), seasons: [], els: [], links: [], settings: { snap: false, minimap: true },
  }
  if (mode === 'series') p.seasons = [{ id: uid(), name: t('series.season', { n: 1 }), episodes: [{ id: uid(), name: t('series.episode', { n: 1 }) }] }]
  return p
}

function frames(board: string, names: string[], colors: ColorKey[], w = 900, h = 640): El[] {
  return names.map((n, i) => newEl('frame', board, i * (w + 60), 0, { title: n, w, h, color: colors[i % colors.length] }))
}

function beats(board: string, list: [string, number, number][]): El[] {
  return list.map(([title, x, y], i) => newEl('beat', board, x, y, { title, order: i }))
}

export function createProject(name: string, mode: Project['mode'], template: Template, t: T): Project {
  const p = emptyProject(name, mode, t)
  if (mode === 'film') {
    if (template === 'three') {
      p.els = [
        ...frames(MAIN, [t('tpl.act', { n: 'I' }), t('tpl.act', { n: 'II' }), t('tpl.act', { n: 'III' })], ['blue', 'green', 'pink']),
        ...beats(MAIN, [
          [t('tpl.beat.incident'), 40, 80], [t('tpl.beat.plot1'), 660, 520], [t('tpl.beat.midpoint'), 1340, 80],
          [t('tpl.beat.plot2'), 1620, 520], [t('tpl.beat.climax'), 1960, 80],
        ]),
      ]
    } else if (template === 'five') {
      p.els = frames(MAIN, [1, 2, 3, 4, 5].map((n) => t('tpl.act', { n })), ['blue', 'green', 'yellow', 'orange', 'pink'], 700)
    } else if (template === 'sequences') {
      p.els = frames(MAIN, [1, 2, 3, 4, 5, 6, 7, 8].map((n) => t('tpl.sequence', { n })), ['blue', 'teal', 'green', 'yellow', 'orange', 'pink', 'purple', 'gray'], 520, 560)
    }
  } else if (template !== 'empty') {
    const s = p.seasons[0]
    s.episodes = Array.from({ length: 8 }, (_, i) => ({ id: uid(), name: t('series.episode', { n: i + 1 }) }))
    if (template === 'plots') {
      const plots: [string, ColorKey][] = [[t('legend.yellow'), 'yellow'], [t('legend.blue'), 'blue'], [t('legend.green'), 'green']]
      for (const ep of s.episodes)
        p.els.push(...plots.map(([n, c], i) => newEl('frame', ep.id, 0, i * 340, { title: n, w: 1800, h: 300, color: c })))
      p.els.push(newEl('note', s.id, 0, -260, { body: t('tpl.plotsNote'), w: 420, h: 140 }))
    }
  }
  return p
}

/** A fictional demo film, so the app can be tried without touching real work. */
export function demoProject(t: T): Project {
  const p = createProject(t('demo.name'), 'film', 'three', t)
  p.legend = { ...p.legend, yellow: t('demo.legend.a'), blue: t('demo.legend.b'), pink: t('demo.legend.c') }
  p.els = p.els.filter((e) => e.type === 'frame')
  const scenes = t('demo.scenes').split('\n').map((l) => l.split('|'))
  const colors: ColorKey[] = ['yellow', 'yellow', 'blue', 'yellow', 'pink', 'blue', 'yellow', 'gray', 'pink', 'yellow', 'blue', 'yellow', 'pink', 'yellow', 'blue', 'yellow', 'pink', 'yellow']
  const perAct = [6, 7, 5]
  let i = 0
  perAct.forEach((count, act) => {
    for (let k = 0; k < count && i < scenes.length; k++, i++) {
      const [slug, title, body, tags] = scenes[i]
      p.els.push(newEl('scene', MAIN, act * 960 + 40 + (k % 3) * 280, 70 + Math.floor(k / 3) * 190, {
        num: String(i + 1), slug, title, body, color: colors[i % colors.length], tags: tags ? tags.split(',') : [], order: i,
      }))
    }
  })
  p.els.push(newEl('heading', MAIN, 0, -120, { title: t('demo.name'), w: 600 }))
  p.els.push(newEl('note', MAIN, 2960, 60, { body: t('demo.note'), w: 260, h: 200 }))
  const sc = p.els.filter((e) => e.type === 'scene')
  p.links = [
    { id: uid(), board: MAIN, source: sc[1].id, target: sc[15].id },
    { id: uid(), board: MAIN, source: sc[4].id, target: sc[12].id },
  ]
  return p
}
