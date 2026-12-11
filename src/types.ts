export const SCHEMA = 1

export const COLORS = ['yellow', 'blue', 'green', 'pink', 'purple', 'gray', 'orange', 'red', 'teal', 'white'] as const
export type ColorKey = (typeof COLORS)[number]

export const EL_TYPES = ['scene', 'beat', 'note', 'heading', 'frame', 'divider'] as const
export type ElType = (typeof EL_TYPES)[number]

/** Dramatic function a story card can carry; drives the structure map. */
export const ROLES = ['teaser', 'inciting', 'plot1', 'turn', 'actOut', 'revelation', 'midpoint', 'crisis', 'plot2', 'climax', 'resolution', 'cliffhanger', 'tag'] as const
export type Role = (typeof ROLES)[number]
/** Functions offered per mode, in story order, and the key ones the structure map asks for. */
export const FILM_ROLES: Role[] = ['inciting', 'plot1', 'turn', 'revelation', 'midpoint', 'crisis', 'plot2', 'climax', 'resolution']
export const SERIES_ROLES: Role[] = ['teaser', 'inciting', 'actOut', 'turn', 'revelation', 'midpoint', 'climax', 'cliffhanger', 'tag']
export const FILM_GUIDE: Role[] = ['inciting', 'plot1', 'midpoint', 'crisis', 'plot2', 'climax', 'resolution']
export const SERIES_GUIDE: Role[] = ['teaser', 'inciting', 'actOut', 'midpoint', 'climax', 'cliffhanger']
export const rolesFor = (mode: 'film' | 'series') => (mode === 'film' ? FILM_ROLES : SERIES_ROLES)

/** Types that live in the narrative order (outline). */
export const isStory = (t: ElType) => t === 'scene' || t === 'beat'

export interface El {
  id: string
  type: ElType
  /** Board id: 'main' (film), a season id or an episode id. */
  board: string
  x: number
  y: number
  w: number
  h?: number
  color: ColorKey
  num?: string
  slug?: string
  title?: string
  body?: string
  tags?: string[]
  expanded?: boolean
  /** Explicit narrative order inside its board (scene/beat only). */
  order?: number
  /** Dramatic function (scene/beat only). */
  role?: Role
  /** Manual tension 0-10; when absent the structure map computes it. */
  tension?: number
}

export interface Link {
  id: string
  board: string
  source: string
  target: string
  sourceHandle?: string | null
  targetHandle?: string | null
}

export interface Episode { id: string; name: string }
export interface Season { id: string; name: string; episodes: Episode[] }

export interface Project {
  schema: number
  id: string
  name: string
  mode: 'film' | 'series'
  createdAt: number
  updatedAt: number
  openedAt: number
  legend: Record<ColorKey, string>
  seasons: Season[]
  els: El[]
  links: Link[]
  settings: { snap: boolean; minimap: boolean; lastBoard?: string }
}

export const MAIN = 'main'
