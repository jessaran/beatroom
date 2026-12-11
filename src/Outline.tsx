import { useState } from 'react'
import { ArrowDownWideNarrow, ArrowRightLeft, FileDown, FileText, GripVertical, Hash, Printer, Upload } from 'lucide-react'
import { ImportOutline } from './ImportOutline'
import { boardName, moveCard, numberScenes, orderFromLayout, outlineGroups } from './model'
import { update, useStore } from './store'
import { useT } from './i18n'
import { downloadText, fileSafe } from './db'
import { outlineMarkdown, outlineText } from './exporters'
import { Menu } from './Board'

/** Outline (escaleta): the same cards as the board, read in narrative order. */
export function Outline() {
  const t = useT()
  const project = useStore((s) => s.project)!
  const board = useStore((s) => s.board)
  const editing = useStore((s) => s.editing)
  const filter = useStore((s) => s.filter)
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<{ id: string; after: boolean } | null>(null)
  const [importing, setImporting] = useState(false)
  const groups = outlineGroups(project, board)
  const boards = groups.map((g) => g.board)
  const name = fileSafe(boardName(project, board))
  const total = groups.reduce((n, g) => n + g.items.length, 0)

  const dim = (e: { color: string; tags?: string[] }) =>
    (filter.colors.length && !filter.colors.includes(e.color as any)) || (filter.tags.length && !e.tags?.some((x) => filter.tags.includes(x)))

  const drop = (groupBoard: string, targetId: string | null, after: boolean) => {
    if (!drag) return
    const items = groups.find((g) => g.board === groupBoard)!.items.filter((e) => e.id !== drag)
    const idx = targetId ? items.findIndex((e) => e.id === targetId) + (after ? 1 : 0) : items.length
    update((p) => moveCard(p, drag, groupBoard, idx))
    setDrag(null)
    setOver(null)
  }

  return (
    <div className="outline">
      <header className="outline-head no-print">
        <h1>{boardName(project, board)} <span className="muted small">{t('outline.count', { n: total })}</span></h1>
        <div className="outline-tools">
          <button className="btn tiny" onClick={() => setImporting(true)}><Upload size={14} /> {t('import.button')}</button>
          <span className="sep" />
          <Menu icon={<ArrowDownWideNarrow size={16} />} label={t('outline.fromLayout')}>
            <div className="menu-list">
              <p className="muted small">{t('outline.fromLayoutHint')}</p>
              <button className="btn tiny" onClick={() => update((p) => boards.reduce((q, b) => orderFromLayout(q, b, 'rows'), p))}>{t('outline.byRows')}</button>
              <button className="btn tiny" onClick={() => update((p) => boards.reduce((q, b) => orderFromLayout(q, b, 'cols'), p))}>{t('outline.byCols')}</button>
            </div>
          </Menu>
          <button className="icon-btn" title={t('outline.number')} onClick={() => update((p) => numberScenes(p, boards))}><Hash size={16} /></button>
          <span className="sep" />
          <button className="btn tiny" onClick={() => downloadText(`${name}.txt`, outlineText(project, board, t), 'text/plain')}><FileText size={14} /> TXT</button>
          <button className="btn tiny" onClick={() => downloadText(`${name}.md`, outlineMarkdown(project, board, t), 'text/markdown')}><FileDown size={14} /> MD</button>
          <button className="btn tiny" title={t('outline.pdfHint')} onClick={() => window.print()}><Printer size={14} /> PDF</button>
        </div>
      </header>
      <div className="print-title print-only"><h1>{project.name}</h1></div>
      {groups.map((g) => (
        <section key={g.board} className="outline-group"
          onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(null) } }}
          onDrop={(e) => { e.preventDefault(); drop(g.board, null, false) }}>
          {groups.length > 1 && <h2 className="group-title">{g.title}</h2>}
          {!g.items.length && <p className="muted empty-drop">{t('outline.empty')}</p>}
          {g.items.map((e, i) => (
            <article key={e.id}
              className={`row c-${e.color} ${e.type} ${editing === e.id ? 'editing' : ''} ${drag === e.id ? 'dragging' : ''} ${dim(e) ? 'dim' : ''} ${over?.id === e.id ? (over.after ? 'drop-after' : 'drop-before') : ''}`}
              draggable onDragStart={(ev) => { setDrag(e.id); ev.dataTransfer.effectAllowed = 'move' }}
              onDragEnd={() => { setDrag(null); setOver(null) }}
              onDragOver={(ev) => {
                if (!drag) return
                ev.preventDefault()
                ev.stopPropagation()
                const r = ev.currentTarget.getBoundingClientRect()
                setOver({ id: e.id, after: ev.clientY > r.top + r.height / 2 })
              }}
              onDrop={(ev) => { ev.preventDefault(); ev.stopPropagation(); drop(g.board, e.id, !!over?.after) }}
              onClick={() => useStore.setState({ editing: e.id })}>
              <span className="grip no-print"><GripVertical size={14} /></span>
              <span className="row-idx">{e.type === 'beat' ? '◆' : e.num || i + 1}</span>
              <div className="row-main">
                <div className="row-head">
                  {e.type === 'scene' && <span className="slug">{e.slug || <span className="ph">{t('card.noSlug')}</span>}</span>}
                  {e.title && <span className="row-title">{e.title}</span>}
                  {e.role && <span className="role-badge">{t(`role.${e.role}`)}</span>}
                  {e.type === 'beat' && !e.title && <span className="ph">{t('card.beat')}</span>}
                </div>
                {e.body && <p className="row-body">{e.body}</p>}
                {(e.tags?.length || project.legend[e.color]) ? (
                  <div className="card-tags">
                    {project.legend[e.color] && <span className={`tag legend-tag c-${e.color}`}>{project.legend[e.color]}</span>}
                    {e.tags?.map((x) => <span key={x} className="tag">{x}</span>)}
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      ))}
      {total === 0 && <p className="muted outline-empty no-print"><ArrowRightLeft size={14} /> {t('outline.hint')}</p>}
      {importing && <ImportOutline onClose={() => setImporting(false)} />}
    </div>
  )
}
