import { freeSpot, newEl, nextOrder, uid, type T } from './model'
import { COLORS, type ColorKey, type El, type Project } from './types'

export interface ParsedCard { type: 'scene' | 'beat'; num?: string; slug?: string; title?: string; body?: string; tags?: string[]; color?: ColorKey }
export interface ParsedSection { title?: string; cards: ParsedCard[] }

const SLUG = /^(INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E\.?|INT\.?|EXT\.?)[\s.]/i
const NUM = /^(?:(?:escena|scene|esc\.?|sc\.?)\s*)?(\d+[a-z]?)\s*[.):\-–]?\s+/i
const SCENE_WORD = /^(?:escena|scene|esc\.?|sc\.?)\s*\d/i

/**
 * Reads an outline written as plain text or Markdown (our own TXT/MD exports, or the format
 * we ask ChatGPT for). Forgiving on purpose: unknown lines become scene content.
 */
export function parseOutline(text: string, legend: Record<ColorKey, string>): ParsedSection[] {
  const sections: ParsedSection[] = [{ cards: [] }]
  let card = null as (ParsedCard & { lines: string[] }) | null
  const section = () => sections[sections.length - 1]

  const colorOf = (v: string): ColorKey | undefined => {
    const s = v.trim().toLowerCase()
    return COLORS.find((c) => c === s || legend[c]?.trim().toLowerCase() === s)
  }
  const startCard = (c: ParsedCard) => { card = { ...c, lines: [] }; section().cards.push(card) }
  const meta = (line: string): boolean => {
    const parts = line.replace(/^\*(.+)\*$/, '$1').replace(/^\[(.+)\]$/, 'tags: $1').split(' · ')
    let hit = false
    for (const part of parts) {
      const m = part.match(/^(etiquetas|tags|color|colour)\s*:\s*(.*)$/i)
      if (!m || !card) continue
      hit = true
      if (/^(etiquetas|tags)$/i.test(m[1])) card.tags = m[2].split(',').map((x) => x.trim()).filter(Boolean)
      else card.color = colorOf(m[2]) ?? card.color
    }
    return hit
  }

  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim()
    if (!line) { card?.lines.push(''); continue }
    if (line.startsWith('```')) continue // code fences from a ChatGPT reply
    const eq = line.match(/^={2,}\s*(.+?)\s*={2,}$/)
    const h = line.match(/^(#{1,6})\s+(.*)$/)
    const content = (h ? h[2] : line).replace(/^[-*•]\s+(?=\S)/, '').trim()
    const beat = content.match(/^(?:◆|beat\s*:)\s*(.*)$/i)
    const num = content.match(NUM)
    const rest = num ? content.slice(num[0].length) : content
    const isSlug = SLUG.test(rest + ' ')
    // a bare "12. text" counts as a scene only when not indented (indented lines are content)
    const isScene = isSlug || (!!num && (SCENE_WORD.test(content) || !/^\s/.test(raw)))

    if (eq || (h && !beat && !isSlug && !num)) {
      sections.push({ title: (eq ? eq[1] : content).trim(), cards: [] })
      card = null
    } else if (beat) {
      startCard({ type: 'beat', title: beat[1].trim() })
    } else if (isScene) {
      const [slug, ...title] = isSlug ? rest.split(/\s+[—|]\s+/) : ['', rest]
      startCard({ type: 'scene', num: num?.[1], slug: slug.trim() || undefined, title: title.join(' — ').trim() || undefined })
    } else if (!meta(line) && card) {
      card.lines.push(line)
    }
  }

  let out = sections.map((s) => ({ title: s.title, cards: s.cards.map(finish) })).filter((s) => s.cards.length)
  // Nothing looked like a scene: treat every paragraph as one.
  if (!out.length) out = [{ title: undefined, cards: paragraphs(text) }].filter((s) => s.cards.length)
  return out
}

function finish(c: ParsedCard & { lines?: string[] }): ParsedCard {
  const { lines = [], ...rest } = c
  const body = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  return { ...rest, ...(body ? { body } : {}) }
}

function paragraphs(text: string): ParsedCard[] {
  return text.replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) => {
    const [first, ...more] = b.split('\n')
    const isSlug = SLUG.test(first + ' ')
    const [slug, ...title] = isSlug ? first.split(/\s+[—|]\s+/) : ['', first]
    return finish({ type: 'scene', slug: slug || undefined, title: title.join(' — ') || undefined, lines: more.map((l) => l.trim()) })
  })
}

const CW = 240, SX = 280, SY = 210

/**
 * Adds the parsed outline to `board`. On a season board each section becomes a new episode;
 * elsewhere each titled section becomes a frame. Cards keep the text order as narrative order.
 */
export function applyOutline(p: Project, board: string, sections: ParsedSection[], t: T): Project {
  const season = p.seasons.find((s) => s.id === board)
  const toEl = (c: ParsedCard, b: string, x: number, y: number, order: number): El =>
    newEl(c.type, b, x, y, { ...c, color: c.color ?? (c.type === 'beat' ? 'purple' : 'white'), tags: c.tags ?? [], order, w: CW })

  if (season) {
    const eps = sections.map((s, i) => ({ id: uid(), name: s.title || t('import.episode', { n: season.episodes.length + i + 1 }) }))
    const els = sections.flatMap((s, i) => s.cards.map((c, k) => toEl(c, eps[i].id, (k % 5) * SX, Math.floor(k / 5) * SY, k)))
    return { ...p, seasons: p.seasons.map((s) => (s.id === board ? { ...s, episodes: [...s.episodes, ...eps] } : s)), els: [...p.els, ...els] }
  }

  const spot = freeSpot(p, board)
  let x = spot.x, order = nextOrder(p, board)
  const els: El[] = []
  const framed = sections.length > 1 || !!sections[0]?.title
  for (const s of sections) {
    const cols = framed ? Math.min(3, s.cards.length) : 4
    const pad = framed ? 40 : 0, top = framed ? 60 : 0
    const w = cols * SX - (SX - CW) + pad * 2
    if (framed) els.push(newEl('frame', board, x, spot.y, { title: s.title || t('import.block'), w, h: top + Math.ceil(s.cards.length / cols) * SY, color: 'gray' }))
    s.cards.forEach((c, k) => els.push(toEl(c, board, x + pad + (k % cols) * SX, spot.y + top + Math.floor(k / cols) * SY, order++)))
    x += w + 80
  }
  return { ...p, els: [...p.els, ...els] }
}
