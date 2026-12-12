import { useEffect, useRef, useState } from 'react'
import { Archive, Copy, Download, Film, Pencil, Plus, Sparkles, Trash2, Tv, Upload } from 'lucide-react'
import { ImportError, deleteProject, exportBackup, exportProject, importProjects, listProjects, parseImport, saveProject } from './db'
import { FILM_TEMPLATES, SERIES_TEMPLATES, createProject, demoProject, uid, type Template } from './model'
import { openProject } from './store'
import { useT } from './i18n'
import { Prefs } from './Prefs'

export const LOGO = `${import.meta.env.BASE_URL}favicon.svg`
import { SCHEMA, isStory, type Project } from './types'

export function Home() {
  const t = useT()
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)

  const reload = async () => {
    let list = await listProjects()
    if (!list.length && !localStorage.getItem('beatroom.seeded')) {
      localStorage.setItem('beatroom.seeded', '1')
      await saveProject(demoProject(t))
      list = await listProjects()
    }
    setProjects(list)
  }
  useEffect(() => { void reload() }, [])

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500) }

  const onImport = async (f: File | undefined) => {
    if (!f) return
    try {
      const list = await importProjects(parseImport(await f.text()))
      flash(t('import.ok', { n: list.length }))
      await reload()
    } catch (e) {
      const code = e instanceof ImportError ? e.message : 'invalid'
      alert(t(`import.error.${code}`))
    }
    if (file.current) file.current.value = ''
  }

  const duplicate = async (p: Project) => {
    const now = Date.now()
    await saveProject({ ...structuredClone(p), id: uid(), name: `${p.name} ${t('home.copySuffix')}`, createdAt: now, updatedAt: now, openedAt: 0, schema: SCHEMA })
    await reload()
  }

  const rename = async (p: Project, name: string) => {
    setRenaming(null)
    name = name.trim()
    if (name && name !== p.name) { await saveProject({ ...p, name, updatedAt: Date.now() }); await reload() }
  }

  const remove = async (p: Project) => {
    if (!confirm(t('home.confirmDelete', { name: p.name }))) return
    await deleteProject(p.id)
    await reload()
  }

  const addDemo = async () => { const d = demoProject(t); await saveProject(d); openProject(d) }

  if (!projects) return null
  const recent = [...projects].filter((p) => p.openedAt).sort((a, b) => b.openedAt - a.openedAt).slice(0, 4)
  const all = [...projects].sort((a, b) => b.updatedAt - a.updatedAt)
  const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

  const stats = (p: Project) => {
    const scenes = p.els.filter((e) => isStory(e.type)).length
    const eps = p.seasons.reduce((n, s) => n + s.episodes.length, 0)
    return p.mode === 'series' ? t('home.statsSeries', { s: p.seasons.length, e: eps, n: scenes }) : t('home.statsFilm', { n: scenes })
  }

  const Row = ({ p }: { p: Project }) => (
    <div className="proj-row" onDoubleClick={() => renaming !== p.id && openProject(p)}>
      <span className="proj-icon">{p.mode === 'series' ? <Tv size={16} /> : <Film size={16} />}</span>
      {renaming === p.id ? (
        <input className="input" autoFocus defaultValue={p.name}
          onBlur={(e) => rename(p, e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setRenaming(null) }} />
      ) : (
        <button className="proj-name" onClick={() => openProject(p)}>{p.name}</button>
      )}
      <span className="muted small">{stats(p)}</span>
      <span className="muted small proj-date">{fmt.format(p.updatedAt)}</span>
      <span className="row-actions">
        <button className="icon-btn" title={t('home.rename')} onClick={() => setRenaming(p.id)}><Pencil size={15} /></button>
        <button className="icon-btn" title={t('home.duplicate')} onClick={() => duplicate(p)}><Copy size={15} /></button>
        <button className="icon-btn" title={t('home.export')} onClick={() => exportProject(p)}><Download size={15} /></button>
        <button className="icon-btn danger" title={t('home.delete')} onClick={() => remove(p)}><Trash2 size={15} /></button>
      </span>
    </div>
  )

  return (
    <div className="home">
      <header className="home-head">
        <div className="brand"><img className="logo-icon" src={LOGO} alt="" />Beatroom</div>
        <Prefs />
      </header>
      <main className="home-main">
        <h1 className="hero"><img className="logo-icon" src={LOGO} alt="" />Beatroom</h1>
        <p className="tagline">{t('home.tagline')}</p>
        <div className="home-actions">
          <button className="btn primary" onClick={() => setCreating(true)}><Plus size={16} /> {t('home.new')}</button>
          <button className="btn" onClick={() => file.current?.click()}><Upload size={16} /> {t('home.import')}</button>
          <button className="btn" onClick={exportBackup} disabled={!projects.length}><Archive size={16} /> {t('home.backup')}</button>
          <button className="btn ghost" onClick={addDemo}><Sparkles size={16} /> {t('home.demo')}</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        </div>

        {recent.length > 0 && (
          <section>
            <h2 className="section-title">{t('home.recent')}</h2>
            <div className="recent-grid">
              {recent.map((p) => (
                <button key={p.id} className="recent-card" onClick={() => openProject(p)}>
                  <span className="proj-icon">{p.mode === 'series' ? <Tv size={18} /> : <Film size={18} />}</span>
                  <strong>{p.name}</strong>
                  <span className="muted small">{stats(p)}</span>
                  <span className="muted small">{fmt.format(p.openedAt)}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="section-title">{t('home.all')}</h2>
          {all.length ? <div className="proj-list">{all.map((p) => <Row key={p.id} p={p} />)}</div> : <p className="muted">{t('home.empty')}</p>}
        </section>
        <p className="muted small privacy">{t('home.privacy')}</p>
      </main>
      {creating && <NewProject onClose={() => setCreating(false)} />}
      {msg && <div className="toast">{msg}</div>}
    </div>
  )
}

function NewProject({ onClose }: { onClose: () => void }) {
  const t = useT()
  const [name, setName] = useState('')
  const [mode, setMode] = useState<Project['mode']>('film')
  const [template, setTemplate] = useState<Template>('empty')
  const templates = mode === 'film' ? FILM_TEMPLATES : SERIES_TEMPLATES

  const create = async () => {
    const p = createProject(name.trim() || t('new.untitled'), mode, template, t)
    await saveProject(p)
    openProject(p)
  }

  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <form className="modal" onSubmit={(e) => { e.preventDefault(); void create() }}>
        <h2>{t('new.title')}</h2>
        <label className="field"><span>{t('new.name')}</span>
          <input className="input" autoFocus value={name} placeholder={t('new.namePh')} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="field"><span>{t('new.mode')}</span>
          <div className="mode-pick">
            {(['film', 'series'] as const).map((m) => (
              <button type="button" key={m} className={`mode-card ${mode === m ? 'on' : ''}`} onClick={() => { setMode(m); setTemplate('empty') }}>
                {m === 'film' ? <Film size={20} /> : <Tv size={20} />}
                <strong>{t(`new.${m}`)}</strong>
                <span className="muted small">{t(`new.${m}Desc`)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="field"><span>{t('new.template')}</span>
          <div className="tpl-pick">
            {templates.map((x) => (
              <button type="button" key={x} className={`chip ${template === x ? 'on' : ''}`} onClick={() => setTemplate(x)}>{t(`tpl.${x}`)}</button>
            ))}
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" className="btn primary">{t('new.create')}</button>
        </div>
      </form>
    </div>
  )
}
