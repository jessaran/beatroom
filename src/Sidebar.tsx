import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChartSpline, ChevronLeft, Eye, Film, House, Keyboard, LayoutGrid, List, Plus, Trash2, Tv } from 'lucide-react'
import { closeProject, setBoard, update, useStore } from './store'
import { useT } from './i18n'
import { uid } from './model'
import { Prefs } from './Prefs'
import { LOGO } from './Home'
import { COLORS, MAIN, type ColorKey, type Project } from './types'

export const goHome = () => { closeProject(); location.hash = '' }

export function Sidebar({ onHelp }: { onHelp: () => void }) {
  const t = useT()
  const project = useStore((s) => s.project)!
  const board = useStore((s) => s.board)
  const view = useStore((s) => s.view)
  const filter = useStore((s) => s.filter)

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    const tags: Record<string, number> = {}
    for (const e of project.els) {
      if (e.type === 'scene' || e.type === 'beat') c[e.color] = (c[e.color] ?? 0) + 1
      for (const tag of e.tags ?? []) tags[tag] = (tags[tag] ?? 0) + 1
    }
    return { c, tags }
  }, [project.els])

  const toggleColor = (c: ColorKey) => useStore.setState({ filter: { ...filter, colors: filter.colors.includes(c) ? filter.colors.filter((x) => x !== c) : [...filter.colors, c] } })
  const toggleTag = (tag: string) => useStore.setState({ filter: { ...filter, tags: filter.tags.includes(tag) ? filter.tags.filter((x) => x !== tag) : [...filter.tags, tag] } })
  const filtering = filter.colors.length + filter.tags.length > 0

  return (
    <nav className="sidebar">
      <div className="side-top">
        <button className="icon-btn" title={t('side.projects')} onClick={goHome}><House size={16} /></button>
        <span className="brand small"><img className="logo-icon" src={LOGO} alt="" />Beatroom</span>
        <button className="icon-btn" title={`${t('side.collapse')} (${t('keys.mod')}\\)`} onClick={() => useStore.setState({ sidebar: false })}><ChevronLeft size={16} /></button>
      </div>

      <input className="project-name" value={project.name} aria-label={t('side.projectName')}
        onChange={(e) => update((p) => ({ ...p, name: e.target.value }), 'project:name')} />

      <div className="seg">
        <button className={view === 'board' ? 'on' : ''} onClick={() => useStore.setState({ view: 'board' })}><LayoutGrid size={14} /> {t('view.board')}</button>
        <button className={view === 'outline' ? 'on' : ''} onClick={() => useStore.setState({ view: 'outline' })}><List size={14} /> {t('view.outline')}</button>
        <button className={view === 'structure' ? 'on' : ''} onClick={() => useStore.setState({ view: 'structure' })}><ChartSpline size={14} /> {t('view.structure')}</button>
      </div>

      <div className="side-scroll">
        {project.mode === 'film' ? (
          <section>
            <h3 className="side-title">{t('side.board')}</h3>
            <button className={`nav-item ${board === MAIN ? 'on' : ''}`} onClick={() => setBoard(MAIN)}><Film size={14} /> <span>{project.name}</span></button>
          </section>
        ) : <SeriesNav project={project} board={board} />}

        <section>
          <h3 className="side-title">{t('side.legend')}
            {filtering && <button className="link" onClick={() => useStore.setState({ filter: { colors: [], tags: [] } })}>{t('side.clear')}</button>}
          </h3>
          <p className="muted small hint-text">{t('side.legendHint')}</p>
          {COLORS.map((c) => {
            const on = filter.colors.includes(c)
            return (
              <div key={c} className={`legend-row ${on ? 'on' : ''}`}>
                <button className={`swatch sm c-${c}`} title={t('side.highlight')} onClick={() => toggleColor(c)}>
                  {on ? <Eye size={11} /> : null}
                </button>
                <input className="legend-input" value={project.legend[c]} placeholder={t(`color.${c}`)}
                  onChange={(e) => update((p) => ({ ...p, legend: { ...p.legend, [c]: e.target.value } }), `legend:${c}`)} />
                <span className="muted small">{counts.c[c] ?? ''}</span>
              </div>
            )
          })}
        </section>

        {Object.keys(counts.tags).length > 0 && (
          <section>
            <h3 className="side-title">{t('side.tags')}</h3>
            <div className="tag-cloud">
              {Object.entries(counts.tags).sort().map(([tag, n]) => (
                <button key={tag} className={`chip ${filter.tags.includes(tag) ? 'on' : ''}`} onClick={() => toggleTag(tag)}>{tag} <span className="muted">{n}</span></button>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="side-foot">
        <Prefs />
        <button className="icon-btn" title={t('help.title')} onClick={onHelp}><Keyboard size={16} /></button>
      </div>
    </nav>
  )
}

function SeriesNav({ project, board }: { project: Project; board: string }) {
  const t = useT()
  const [renaming, setRenaming] = useState<string | null>(null)

  const setSeasons = (fn: (s: Project['seasons']) => Project['seasons']) => update((p) => ({ ...p, seasons: fn(p.seasons) }))

  const renameItem = (id: string, name: string) => {
    setRenaming(null)
    if (!name.trim()) return
    setSeasons((ss) => ss.map((s) => (s.id === id ? { ...s, name } : { ...s, episodes: s.episodes.map((e) => (e.id === id ? { ...e, name } : e)) })))
  }

  const addEpisode = (sid: string) => {
    const id = uid()
    setSeasons((ss) => ss.map((s) => (s.id === sid ? { ...s, episodes: [...s.episodes, { id, name: t('series.episode', { n: s.episodes.length + 1 }) }] } : s)))
    setBoard(id)
  }

  const moveEpisode = (sid: string, i: number, d: number) => setSeasons((ss) => ss.map((s) => {
    if (s.id !== sid || i + d < 0 || i + d >= s.episodes.length) return s
    const eps = [...s.episodes]
    ;[eps[i], eps[i + d]] = [eps[i + d], eps[i]]
    return { ...s, episodes: eps }
  }))

  const deleteBoards = (ids: string[], name: string) => {
    const n = project.els.filter((e) => ids.includes(e.board)).length
    if (!confirm(t('side.confirmDelete', { name, n }))) return
    const keep = (id: string) => !ids.includes(id)
    update((p) => ({
      ...p,
      els: p.els.filter((e) => keep(e.board)),
      links: p.links.filter((l) => keep(l.board)),
      seasons: p.seasons.filter((s) => keep(s.id)).map((s) => ({ ...s, episodes: s.episodes.filter((e) => keep(e.id)) })),
    }))
    if (ids.includes(board)) setBoard(project.seasons.find((s) => !ids.includes(s.id))!.id)
  }

  const Name = ({ id, name, onOpen }: { id: string; name: string; onOpen: () => void }) =>
    renaming === id ? (
      <input className="input sm" autoFocus defaultValue={name} onBlur={(e) => renameItem(id, e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setRenaming(null) }} />
    ) : (
      <span className="nav-name" onClick={onOpen} onDoubleClick={() => setRenaming(id)} title={t('side.renameHint')}>{name}</span>
    )

  return (
    <section>
      {project.seasons.map((s) => (
        <div key={s.id} className="season">
          <div className={`nav-item season-item ${board === s.id ? 'on' : ''}`}>
            <Tv size={14} />
            <Name id={s.id} name={s.name} onOpen={() => setBoard(s.id)} />
            <span className="nav-actions">
              <button className="icon-btn xs" title={t('side.addEpisode')} onClick={() => addEpisode(s.id)}><Plus size={13} /></button>
              {project.seasons.length > 1 && (
                <button className="icon-btn xs danger" title={t('side.delete')} onClick={() => deleteBoards([s.id, ...s.episodes.map((e) => e.id)], s.name)}><Trash2 size={13} /></button>
              )}
            </span>
          </div>
          {s.episodes.map((ep, i) => (
            <div key={ep.id} className={`nav-item ep-item ${board === ep.id ? 'on' : ''}`}>
              <span className="ep-num">{i + 1}</span>
              <Name id={ep.id} name={ep.name} onOpen={() => setBoard(ep.id)} />
              <span className="nav-actions">
                <button className="icon-btn xs" title={t('side.up')} onClick={() => moveEpisode(s.id, i, -1)}><ArrowUp size={13} /></button>
                <button className="icon-btn xs" title={t('side.down')} onClick={() => moveEpisode(s.id, i, 1)}><ArrowDown size={13} /></button>
                <button className="icon-btn xs danger" title={t('side.delete')} onClick={() => deleteBoards([ep.id], ep.name)}><Trash2 size={13} /></button>
              </span>
            </div>
          ))}
        </div>
      ))}
      <button className="nav-add" onClick={() => {
        const id = uid()
        setSeasons((ss) => [...ss, { id, name: t('series.season', { n: ss.length + 1 }), episodes: [{ id: uid(), name: t('series.episode', { n: 1 }) }] }])
        setBoard(id)
      }}><Plus size={14} /> {t('side.addSeason')}</button>
    </section>
  )
}

