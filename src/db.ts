import Dexie, { type EntityTable } from 'dexie'
import { COLORS, EL_TYPES, ROLES, SCHEMA, type El, type Link, type Project } from './types'
import { uid } from './model'

export const db = new Dexie('beatroom') as Dexie & { projects: EntityTable<Project, 'id'> }
db.version(1).stores({ projects: 'id, updatedAt, openedAt' })

export const listProjects = () => db.projects.toArray()
export const getProject = (id: string) => db.projects.get(id)
export const saveProject = (p: Project) => db.projects.put(p)
export const deleteProject = (id: string) => db.projects.delete(id)

// ---------- validation & migration (trust boundary: imported files) ----------

export class ImportError extends Error {}

const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d)
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)

/** Upgrades older schemas step by step. Add a case per future schema bump. */
function migrate(raw: any): any {
  const v = num(raw.schema, 0)
  if (v > SCHEMA) throw new ImportError('newer')
  // v0 → v1: nothing to change yet; the field is just stamped.
  return { ...raw, schema: SCHEMA }
}

function cleanEl(e: any): El {
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !EL_TYPES.includes(e.type) || typeof e.board !== 'string')
    throw new ImportError('invalid')
  return {
    id: e.id, type: e.type, board: e.board,
    x: num(e.x), y: num(e.y), w: Math.max(4, num(e.w, 240)),
    ...(e.h != null ? { h: Math.max(4, num(e.h, 100)) } : {}),
    color: COLORS.includes(e.color) ? e.color : 'white',
    ...(e.num != null ? { num: str(e.num) } : {}),
    ...(e.slug != null ? { slug: str(e.slug) } : {}),
    ...(e.title != null ? { title: str(e.title) } : {}),
    ...(e.body != null ? { body: str(e.body) } : {}),
    ...(Array.isArray(e.tags) ? { tags: e.tags.filter((x: unknown) => typeof x === 'string') } : {}),
    ...(e.expanded != null ? { expanded: !!e.expanded } : {}),
    ...(e.order != null ? { order: num(e.order) } : {}),
    ...(ROLES.includes(e.role) ? { role: e.role } : {}),
    ...(e.tension != null ? { tension: Math.min(10, Math.max(0, num(e.tension))) } : {}),
  }
}

/** Validates and normalises a project object coming from outside (file import). */
export function validateProject(raw: any): Project {
  if (!raw || typeof raw !== 'object') throw new ImportError('invalid')
  raw = migrate(raw)
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string' || !['film', 'series'].includes(raw.mode)) throw new ImportError('invalid')
  if (!Array.isArray(raw.els) || !Array.isArray(raw.links) || !Array.isArray(raw.seasons)) throw new ImportError('invalid')
  const els = raw.els.map(cleanEl)
  const ids = new Set(els.map((e: El) => e.id))
  const links: Link[] = raw.links
    .filter((l: any) => l && typeof l.id === 'string' && ids.has(l.source) && ids.has(l.target))
    .map((l: any) => ({ id: l.id, board: str(l.board), source: l.source, target: l.target, sourceHandle: l.sourceHandle ?? null, targetHandle: l.targetHandle ?? null }))
  const seasons = raw.seasons.map((s: any) => {
    if (typeof s?.id !== 'string' || !Array.isArray(s.episodes)) throw new ImportError('invalid')
    return { id: s.id, name: str(s.name), episodes: s.episodes.map((e: any) => {
      if (typeof e?.id !== 'string') throw new ImportError('invalid')
      return { id: e.id, name: str(e.name) }
    }) }
  })
  if (raw.mode === 'series' && !seasons.length) throw new ImportError('invalid')
  const legend = Object.fromEntries(COLORS.map((c) => [c, str(raw.legend?.[c])])) as Project['legend']
  const now = Date.now()
  return {
    schema: SCHEMA, id: raw.id, name: raw.name, mode: raw.mode,
    createdAt: num(raw.createdAt, now), updatedAt: num(raw.updatedAt, now), openedAt: num(raw.openedAt, now),
    legend, seasons, els, links,
    settings: { snap: !!raw.settings?.snap, minimap: raw.settings?.minimap !== false, lastBoard: typeof raw.settings?.lastBoard === 'string' ? raw.settings.lastBoard : undefined },
  }
}

/** Accepts a single-project export, a full backup, or a bare project. */
export function parseImport(text: string): Project[] {
  let data: any
  try { data = JSON.parse(text) } catch { throw new ImportError('json') }
  if (data?.kind === 'beatroom-backup') {
    if (!Array.isArray(data.projects)) throw new ImportError('invalid')
    return data.projects.map(validateProject)
  }
  return [validateProject(data?.kind === 'beatroom-project' ? data.project : data)]
}

/** Stores imported projects as new copies, so nothing existing is overwritten. */
export async function importProjects(list: Project[]) {
  for (const p of list) {
    if (await db.projects.get(p.id)) p.id = uid()
    await db.projects.put(p)
  }
  return list
}

export function downloadText(name: string, text: string, type = 'application/json') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export const fileSafe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'beatroom'

export function exportProject(p: Project) {
  downloadText(`${fileSafe(p.name)}.beatroom.json`, JSON.stringify({ kind: 'beatroom-project', schema: SCHEMA, exportedAt: new Date().toISOString(), project: p }, null, 2))
}

export async function exportBackup() {
  const projects = await listProjects()
  const date = new Date().toISOString().slice(0, 10)
  downloadText(`beatroom-backup-${date}.json`, JSON.stringify({ kind: 'beatroom-backup', schema: SCHEMA, exportedAt: new Date().toISOString(), projects }, null, 2))
}
