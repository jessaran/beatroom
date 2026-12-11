import { memo } from 'react'
import { Handle, NodeResizeControl, NodeResizer, Position, ResizeControlVariant, type NodeProps, type ResizeParams } from '@xyflow/react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { patchEls } from './model'
import { setBoard, update } from './store'
import { useT } from './i18n'
import type { El, Episode } from './types'

const resize = (id: string, p: ResizeParams, withHeight: boolean) =>
  update((pr) => patchEls(pr, [id], { x: p.x, y: p.y, w: Math.round(p.width), ...(withHeight ? { h: Math.round(p.height) } : {}) }))

const Handles = () => (
  <>
    {[Position.Top, Position.Right, Position.Bottom, Position.Left].map((pos) => (
      <Handle key={pos} id={pos} type="source" position={pos} className="handle" />
    ))}
  </>
)

const toggle = (e: El) => update((p) => patchEls(p, [e.id], { expanded: !e.expanded }))

const WidthControl = ({ el, min }: { el: El; min: number }) => (
  <NodeResizeControl position="right" variant={ResizeControlVariant.Line} resizeDirection="horizontal" minWidth={min}
    className="rz-line" onResizeEnd={(_, p) => resize(el.id, p, false)} />
)

const Tags = ({ tags }: { tags?: string[] }) =>
  tags?.length ? <div className="card-tags">{tags.map((t) => <span key={t} className="tag">{t}</span>)}</div> : null

export const SceneNode = memo(({ data, selected }: NodeProps) => {
  const el = data as unknown as El
  const t = useT()
  return (
    <div className={`card scene c-${el.color} ${el.expanded ? 'open' : ''}`}>
      {selected && <WidthControl el={el} min={160} />}
      <div className="card-head">
        {el.num && <span className="num">{el.num}</span>}
        <span className="slug">{el.slug || <span className="ph">{t('card.noSlug')}</span>}</span>
        {el.role && <span className="role-badge">{t(`role.${el.role}`)}</span>}
        {el.body && (
          <button className="nodrag tiny-btn" title={el.expanded ? t('card.collapse') : t('card.expand')} onClick={() => toggle(el)}>
            {el.expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        )}
      </div>
      {el.title && <div className="card-title">{el.title}</div>}
      {el.expanded && el.body && <div className="card-body">{el.body}</div>}
      {!el.expanded && el.body && <div className="card-more" />}
      <Tags tags={el.tags} />
      <Handles />
    </div>
  )
})

export const BeatNode = memo(({ data, selected }: NodeProps) => {
  const el = data as unknown as El
  const t = useT()
  return (
    <div className={`card beat c-${el.color}`}>
      {selected && <WidthControl el={el} min={120} />}
      <div className="card-head">
        <span className="beat-mark">◆</span>
        <span className="card-title">{el.title || <span className="ph">{t('card.beat')}</span>}</span>
        {el.role && <span className="role-badge">{t(`role.${el.role}`)}</span>}
        {el.body && (
          <button className="nodrag tiny-btn" onClick={() => toggle(el)}>{el.expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>
        )}
      </div>
      {el.expanded && el.body && <div className="card-body">{el.body}</div>}
      <Tags tags={el.tags} />
      <Handles />
    </div>
  )
})

export const NoteNode = memo(({ data, selected }: NodeProps) => {
  const el = data as unknown as El
  const t = useT()
  return (
    <div className={`note c-${el.color}`}>
      <NodeResizer isVisible={selected} minWidth={100} minHeight={60} onResizeEnd={(_, p) => resize(el.id, p, true)} />
      <div className="note-body">{el.body || <span className="ph">{t('card.note')}</span>}</div>
      <Handles />
    </div>
  )
})

export const HeadingNode = memo(({ data, selected }: NodeProps) => {
  const el = data as unknown as El
  const t = useT()
  return (
    <div className={`heading c-${el.color}`}>
      {selected && <WidthControl el={el} min={80} />}
      {el.title || <span className="ph">{t('card.heading')}</span>}
      <Handles />
    </div>
  )
})

export const FrameNode = memo(({ data, selected }: NodeProps) => {
  const el = data as unknown as El
  const t = useT()
  return (
    <div className={`frame c-${el.color}`}>
      <NodeResizer isVisible={selected} minWidth={160} minHeight={100} onResizeEnd={(_, p) => resize(el.id, p, true)} />
      <div className="frame-title">{el.title || t('card.frame')}</div>
    </div>
  )
})

export const DividerNode = memo(({ data, selected }: NodeProps) => {
  const el = data as unknown as El
  return (
    <div className={`divider c-${el.color}`}>
      <NodeResizer isVisible={selected} minWidth={4} minHeight={4} onResizeEnd={(_, p) => resize(el.id, p, true)} />
      {el.title && <span className="divider-label">{el.title}</span>}
    </div>
  )
})

export const LaneNode = memo(({ data }: NodeProps) => {
  const { ep, count } = data as unknown as { ep: Episode; count: number }
  return (
    <div className="lane">
      <button className="lane-title" onClick={() => setBoard(ep.id)} title={ep.name}>
        <span>{ep.name}</span><span className="muted">{count}</span>
      </button>
    </div>
  )
})

export const LaneCardNode = memo(({ data }: NodeProps) => {
  const el = data as unknown as El
  return (
    <div className={`card lane-card c-${el.color} ${el.type}`}>
      <div className="card-head">
        {el.type === 'beat' ? <span className="beat-mark">◆</span> : el.num && <span className="num">{el.num}</span>}
        <span className="slug">{el.type === 'beat' ? el.title : el.slug}</span>
      </div>
      {el.type === 'scene' && el.title && <div className="card-title clamp">{el.title}</div>}
    </div>
  )
})

export const nodeTypes = {
  scene: SceneNode, beat: BeatNode, note: NoteNode, heading: HeadingNode, frame: FrameNode, divider: DividerNode,
  lane: LaneNode, laneCard: LaneCardNode,
}
