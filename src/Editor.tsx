import { useEffect, useState } from 'react'
import { Check, CircleAlert, Focus, Loader, PanelLeft, Redo2, Undo2, X } from 'lucide-react'
import { Board, Zoom, isTyping } from './Board'
import { Outline } from './Outline'
import { Structure } from './Structure'
import { EditPanel } from './Panel'
import { Sidebar } from './Sidebar'
import { redo, undo, useStore } from './store'
import { useT } from './i18n'
import { boardName } from './model'

export function Editor() {
  const t = useT()
  const view = useStore((s) => s.view)
  const sidebar = useStore((s) => s.sidebar)
  const focus = useStore((s) => s.focus)
  const editing = useStore((s) => s.editing)
  const save = useStore((s) => s.save)
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)
  const crumb = useStore((s) => boardName(s.project!, s.board))
  const [help, setHelp] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === '.') { e.preventDefault(); useStore.setState((s) => ({ focus: !s.focus })) }
      else if (mod && k === '\\') { e.preventDefault(); useStore.setState((s) => ({ sidebar: !s.sidebar })) }
      else if (isTyping(e)) return
      else if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
      else if (mod && k === 'y') { e.preventDefault(); redo() }
      else if (e.key === '?') setHelp((h) => !h)
      else if (k === 'escape' && useStore.getState().view !== 'board') useStore.setState({ editing: null })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const SaveIcon = save === 'saved' ? Check : save === 'saving' ? Loader : CircleAlert

  return (
    <div className={`editor ${focus ? 'focus' : ''}`}>
      {sidebar && !focus && <Sidebar onHelp={() => setHelp(true)} />}
      <main className="stage">
        {view === 'board' ? <Board /> : view === 'outline' ? <Outline /> : <Structure />}
        {!focus && (
          <>
            {!sidebar && (
              <div className="float top-left">
                <button className="icon-btn" title={`${t('side.expand')} (${t('keys.mod')}\\)`} onClick={() => useStore.setState({ sidebar: true })}><PanelLeft size={16} /></button>
                <span className="crumb">{crumb}</span>
              </div>
            )}
            <div className="float bottom-left">
              {view === 'board' && <><Zoom label={t('tool.fit')} /><span className="sep" /></>}
              <button className="icon-btn" disabled={!canUndo} title={`${t('tool.undo')} (${t('keys.mod')}Z)`} onClick={undo}><Undo2 size={16} /></button>
              <button className="icon-btn" disabled={!canRedo} title={`${t('tool.redo')} (${t('keys.mod')}⇧Z)`} onClick={redo}><Redo2 size={16} /></button>
              <span className={`save-state ${save}`} title={t(`save.${save}`)}><SaveIcon size={14} /> {t(`save.${save}`)}</span>
              <button className="icon-btn" title={`${t('tool.focus')} (${t('keys.mod')}.)`} onClick={() => useStore.setState({ focus: true })}><Focus size={16} /></button>
            </div>
          </>
        )}
        {focus && (
          <button className="exit-focus" title={`${t('tool.exitFocus')} (${t('keys.mod')}.)`} onClick={() => useStore.setState({ focus: false })}><X size={14} /></button>
        )}
      </main>
      {editing && <EditPanel key={editing} />}
      {help && <Help onClose={() => setHelp(false)} />}
    </div>
  )
}

function Help({ onClose }: { onClose: () => void }) {
  const t = useT()
  const m = t('keys.mod')
  const rows: [string, string][] = [
    [`${m}Z`, t('tool.undo')], [`${m}⇧Z`, t('tool.redo')], [`${m}C / ${m}V`, t('help.copyPaste')], [`${m}X`, t('help.cut')],
    [`${m}D`, t('sel.duplicate')], [`${m}A`, t('help.selectAll')], [t('help.delKey'), t('sel.delete')],
    [t('help.spaceDrag'), t('help.pan')], [t('help.wheel'), t('help.scroll')], [`${m}${t('help.wheel')} / ${t('help.pinch')}`, t('help.zoom')],
    [t('help.dragEmpty'), t('help.boxSelect')], [`⇧ / ${m}${t('help.click')}`, t('help.addSelect')],
    [t('help.dblEmpty'), t('help.newCard')], [t('help.dblCard'), t('help.edit')], ['N', t('help.newCard')], ['F', t('tool.fit')],
    ['Esc', t('help.esc')], [`${m}.`, t('tool.focus')], [`${m}\\`, t('side.collapse')], ['?', t('help.title')],
  ]
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal help" tabIndex={-1} ref={(el) => el?.focus()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        <h2>{t('help.title')}</h2>
        <dl className="keys">{rows.map(([k, v]) => <div key={k + v}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
        <p className="muted small">{t('help.touch')}. {t('help.note')}</p>
        <div className="modal-foot"><button className="btn primary" onClick={onClose}>OK</button></div>
      </div>
    </div>
  )
}
