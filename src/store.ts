import { create } from 'zustand'
import { saveProject } from './db'
import type { ColorKey, Project } from './types'
import { MAIN } from './types'

export type SaveState = 'saved' | 'saving' | 'error'
export type Lang = 'es' | 'en'
export type Theme = 'light' | 'dark' | 'system'

interface State {
  project: Project | null
  past: Project[]
  future: Project[]
  lastKey?: string
  lastTime: number
  board: string
  view: 'board' | 'outline' | 'structure'
  editing: string | null
  /** Ids to select after the next board rebuild (new, pasted or duplicated elements). */
  pending: string[] | null
  selection: string[]
  filter: { colors: ColorKey[]; tags: string[] }
  sidebar: boolean
  focus: boolean
  save: SaveState
  lang: Lang
  theme: Theme
  guide: boolean
}

const HISTORY = 200
const ls = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d } catch { return d } }

export const useStore = create<State>(() => ({
  project: null, past: [], future: [], lastTime: 0,
  board: MAIN, view: 'board', editing: null, pending: null, selection: [],
  filter: { colors: [], tags: [] },
  sidebar: true, focus: false, save: 'saved',
  lang: (ls('beatroom.lang', navigator.language.startsWith('es') ? 'es' : 'en') as Lang),
  theme: ls('beatroom.theme', 'system') as Theme,
  guide: !ls('beatroom.guideSeen', ''),
}))

const set = useStore.setState
const get = useStore.getState

export function openProject(p: Project) {
  const boards = [MAIN, ...p.seasons.flatMap((s) => [s.id, ...s.episodes.map((e) => e.id)])]
  const board = p.settings.lastBoard && boards.includes(p.settings.lastBoard) ? p.settings.lastBoard : p.mode === 'film' ? MAIN : p.seasons[0].id
  set({ project: { ...p, openedAt: Date.now() }, past: [], future: [], board, view: 'board', editing: null, selection: [], pending: null, filter: { colors: [], tags: [] }, focus: false })
}

export function closeProject() {
  flushSave()
  set({ project: null, past: [], future: [], editing: null, selection: [] })
}

/**
 * The single way to change a project. Pushes undo history; consecutive updates with the
 * same `key` within 1.5 s (typing in one field) collapse into one undo step.
 */
export function update(fn: (p: Project) => Project, key?: string) {
  const { project, past, lastKey, lastTime } = get()
  if (!project) return
  const next = fn(project)
  if (next === project) return
  const now = Date.now()
  const coalesce = key && key === lastKey && now - lastTime < 1500
  set({
    project: { ...next, updatedAt: now },
    past: coalesce ? past : [...past.slice(-HISTORY + 1), project],
    future: [], lastKey: key, lastTime: now,
  })
}

export function undo() {
  const { project, past, future } = get()
  if (!project || !past.length) return
  set({ project: past[past.length - 1], past: past.slice(0, -1), future: [project, ...future], lastKey: undefined })
}

export function redo() {
  const { project, past, future } = get()
  if (!project || !future.length) return
  set({ project: future[0], future: future.slice(1), past: [...past, project], lastKey: undefined })
}

export function setBoard(board: string) {
  set({ board, editing: null, selection: [] })
  // remembered board is a preference, not an undoable edit
  const p = get().project
  if (p) set({ project: { ...p, settings: { ...p.settings, lastBoard: board } } })
}

export function setLang(lang: Lang) { localStorage.setItem('beatroom.lang', lang); set({ lang }) }
export function setTheme(theme: Theme) { localStorage.setItem('beatroom.theme', theme); set({ theme }) }

// ---------- autosave ----------

let timer: ReturnType<typeof setTimeout> | undefined
let pendingSave: Project | null = null

async function doSave() {
  const p = pendingSave
  pendingSave = null
  clearTimeout(timer)
  if (!p) return
  try {
    await saveProject(p)
    if (!pendingSave) set({ save: 'saved' })
  } catch (e) {
    console.error(e)
    set({ save: 'error' })
  }
}

export function flushSave() { if (pendingSave) void doSave() }

useStore.subscribe((s, prev) => {
  if (!s.project || s.project === prev.project) return
  pendingSave = s.project
  if (s.save !== 'saving') set({ save: 'saving' })
  clearTimeout(timer)
  timer = setTimeout(doSave, 500)
})

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSave())
  window.addEventListener('beforeunload', (e) => { if (pendingSave) { flushSave(); e.preventDefault() } })
}

// dev-only handle for debugging in the browser console; stripped from production builds
if (import.meta.env.DEV && typeof window !== 'undefined') (window as any).__beatroom = useStore

export function setGuide(open: boolean) { if (!open) try { localStorage.setItem('beatroom.guideSeen', '1') } catch { /* private mode */ } set({ guide: open }) }
