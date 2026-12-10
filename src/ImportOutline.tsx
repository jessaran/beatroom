import { useMemo, useRef, useState } from 'react'
import { ClipboardCopy, FileUp } from 'lucide-react'
import { applyOutline, parseOutline } from './outlineParser'
import { update, useStore } from './store'
import { useT } from './i18n'

/** Paste (or load) an outline as text and turn it into cards on the current board. */
export function ImportOutline({ onClose }: { onClose: () => void }) {
  const t = useT()
  const project = useStore((s) => s.project)!
  const board = useStore((s) => s.board)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const isSeason = project.seasons.some((s) => s.id === board)
  const parsed = useMemo(() => parseOutline(text, project.legend), [text, project.legend])
  const cards = parsed.flatMap((s) => s.cards)
  const scenes = cards.filter((c) => c.type === 'scene').length

  const copyPrompt = async () => {
    await navigator.clipboard.writeText(t('import.prompt'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const run = () => {
    update((p) => applyOutline(p, board, parsed, t))
    onClose()
  }

  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="modal import-modal">
        <h2>{t('import.title')}</h2>
        <p className="muted small">{t(isSeason ? 'import.where.season' : 'import.where.board')}</p>
        <div className="import-actions">
          <button className="btn tiny" onClick={copyPrompt}><ClipboardCopy size={14} /> {copied ? t('import.copied') : t('import.copyPrompt')}</button>
          <button className="btn tiny" onClick={() => file.current?.click()}><FileUp size={14} /> {t('import.file')}</button>
          <input ref={file} type="file" accept=".txt,.md,.markdown,.fountain,text/plain,text/markdown" hidden
            onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); e.target.value = '' }} />
        </div>
        <textarea className="input import-text" autoFocus value={text} placeholder={t('import.ph')} onChange={(e) => setText(e.target.value)} />
        <p className={`small ${cards.length ? '' : 'muted'}`}>
          {text.trim()
            ? cards.length
              ? t('import.preview', { scenes, beats: cards.length - scenes, groups: parsed.filter((s) => s.title).length })
              : t('import.none')
            : t('import.help')}
        </p>
        <div className="modal-foot">
          <button className="btn ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn primary" disabled={!cards.length} onClick={run}>{t('import.do', { n: cards.length })}</button>
        </div>
      </div>
    </div>
  )
}
