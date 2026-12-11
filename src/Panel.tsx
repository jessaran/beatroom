import { useMemo, useState } from 'react'
import { CopyPlus, Trash2, X } from 'lucide-react'
import { allBoards, boardEls, cloneEls, frameAt, moveEls, patchEls, putInFrame, removeEls } from './model'
import { update, useStore } from './store'
import { useT } from './i18n'
import { COLORS, isStory, rolesFor, type El, type Role } from './types'

/** Side panel to write comfortably in any element. Every keystroke is saved (one undo step per field burst). */
export function EditPanel() {
  const t = useT()
  const id = useStore((s) => s.editing)!
  const project = useStore((s) => s.project)!
  const el = project.els.find((e) => e.id === id)
  const allTags = useMemo(() => [...new Set(project.els.flatMap((e) => e.tags ?? []))].sort(), [project.els])
  if (!el) return null

  const close = () => useStore.setState({ editing: null })
  const set = (field: keyof El, value: unknown) => update((p) => patchEls(p, [id], { [field]: value }), `${id}:${field}`)
  const story = isStory(el.type)

  const text = (field: 'num' | 'slug' | 'title', label: string, ph = '', cls = '') => (
    <label className="field"><span>{label}</span>
      <input className={`input ${cls}`} value={el[field] ?? ''} placeholder={ph} autoFocus={field === (el.type === 'scene' ? 'slug' : 'title')}
        onChange={(e) => set(field, e.target.value)} />
    </label>
  )

  return (
    <aside className="panel" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }}>
      <header className="panel-head">
        <span className="panel-kind">{t(`tool.${el.type}`)}</span>
        <button className="icon-btn" title={t('panel.duplicate')} onClick={() => update((p) => {
          const r = cloneEls(p, [el], [], el.board, 30, 30)
          useStore.setState({ editing: r.ids[0], pending: r.ids })
          return r.project
        })}><CopyPlus size={16} /></button>
        <button className="icon-btn danger" title={t('sel.delete')} onClick={() => { close(); update((p) => removeEls(p, [id])) }}><Trash2 size={16} /></button>
        <button className="icon-btn" title={`${t('panel.close')} (Esc)`} onClick={close}><X size={16} /></button>
      </header>
      <div className="panel-body">
        {el.type === 'scene' && (
          <div className="row2">
            {text('num', t('panel.num'), '12', 'num-input')}
            {text('slug', t('panel.slug'), t('panel.slugPh'), 'slug-input')}
          </div>
        )}
        {el.type !== 'note' && el.type !== 'divider' && text('title', el.type === 'scene' || el.type === 'beat' ? t('panel.title') : t('panel.text'), '', 'title-input')}
        {el.type === 'divider' && text('title', t('panel.label'))}
        {(story || el.type === 'note') && (
          <label className="field grow"><span>{el.type === 'note' ? t('panel.text') : t('panel.body')}</span>
            <textarea className="input body-input" autoFocus={el.type === 'note'} value={el.body ?? ''} placeholder={t('panel.bodyPh')}
              onChange={(e) => set('body', e.target.value)} />
          </label>
        )}
        <div className="field"><span>{t('panel.color')}</span>
          <div className="swatches">
            {COLORS.map((c) => (
              <button key={c} className={`swatch c-${c} ${el.color === c ? 'on' : ''}`} title={(story && project.legend[c]) || t(`color.${c}`)} onClick={() => set('color', c)} />
            ))}
          </div>
          {story && project.legend[el.color] && <span className="muted small">{project.legend[el.color]}</span>}
        </div>
        {story && <TagEditor tags={el.tags ?? []} all={allTags} onChange={(v) => update((p) => patchEls(p, [id], { tags: v }))} />}
        {story && (
          <>
            <div className="field"><span>{t('role.label')}</span>
              <RolePicker mode={project.mode} value={el.role} onChange={(r) => set('role', r)} />
            </div>
            <div className="field"><span>{t('role.tension')}: {el.tension == null ? t('role.auto') : <b>{el.tension} / 10</b>}
              {el.tension != null && <> · <button className="link" onClick={() => set('tension', undefined)}>{t('role.reset')}</button></>}</span>
              <input type="range" min={0} max={10} step={1} value={el.tension ?? 5} aria-label={t('role.tension')} onChange={(e) => set('tension', Number(e.target.value))} />
            </div>
          </>
        )}
        {el.type !== 'frame' && (() => {
          const frames = boardEls(project, el.board).filter((f) => f.type === 'frame')
          if (!frames.length) return null
          return (
            <label className="field"><span>{t('frame.in')}</span>
              <select className="input" value={frameAt(project, el)?.id ?? ''} onChange={(e) => e.target.value && update((p) => putInFrame(p, [id], e.target.value))}>
                <option value="">{t('frame.none')}</option>
                {frames.map((f) => <option key={f.id} value={f.id}>{f.title || t('tool.frame')}</option>)}
              </select>
            </label>
          )
        })()}
        {story && project.mode === 'series' && (
          <label className="field"><span>{t('panel.board')}</span>
            <select className="input" value={el.board} onChange={(e) => update((p) => moveEls(p, [id], e.target.value))}>
              {allBoards(project).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        )}
        {story && (
          <label className="check"><input type="checkbox" checked={!!el.expanded} onChange={(e) => set('expanded', e.target.checked)} /> {t('panel.expanded')}</label>
        )}
      </div>
    </aside>
  )
}

/** Dramatic function chips: one per card, click again to unmark. Shared by the panel and the board selection menu. */
export function RolePicker({ mode, value, onChange }: { mode: 'film' | 'series'; value?: Role; onChange: (r: Role | undefined) => void }) {
  const t = useT()
  const roles = rolesFor(mode)
  return (
    <div className="role-picker">
      {[...roles, ...(value && !roles.includes(value) ? [value] : [])].map((r) => (
        <button key={r} className={`chip ${value === r ? 'on' : ''}`} onClick={() => onChange(value === r ? undefined : r)}>{t(`role.${r}`)}</button>
      ))}
    </div>
  )
}

function TagEditor({ tags, all, onChange }: { tags: string[]; all: string[]; onChange: (t: string[]) => void }) {
  const t = useT()
  const [draft, setDraft] = useState('')
  const add = (v: string) => {
    v = v.trim().replace(/,$/, '')
    if (v && !tags.includes(v)) onChange([...tags, v])
    setDraft('')
  }
  return (
    <div className="field"><span>{t('panel.tags')}</span>
      <div className="tag-edit">
        {tags.map((tag) => (
          <span key={tag} className="tag">{tag}<button onClick={() => onChange(tags.filter((x) => x !== tag))} aria-label="×">×</button></span>
        ))}
        <input className="tag-input" list="all-tags" value={draft} placeholder={t('panel.tagsPh')}
          onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); add(draft) }
            if (e.key === 'Backspace' && !draft && tags.length) onChange(tags.slice(0, -1))
          }}
          onBlur={() => draft && add(draft)} />
        <datalist id="all-tags">{all.map((x) => <option key={x} value={x} />)}</datalist>
      </div>
    </div>
  )
}
