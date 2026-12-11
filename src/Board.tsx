import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Background, BackgroundVariant, ConnectionMode, MarkerType, MiniMap, Panel, ReactFlow, useReactFlow, useViewport, ViewportPortal,
  type Connection, type Edge, type Node, type OnEdgesChange, type OnNodesChange, type OnSelectionChangeParams, type Viewport,
} from '@xyflow/react'
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalSpaceAround,
  AlignStartHorizontal, AlignStartVertical, AlignVerticalSpaceAround, ArrowRightLeft, ChevronsDownUp, ChevronsUpDown,
  Copy, CopyPlus, Diamond, Flag, Frame, Grid3x3, Heading, Map as MapIcon, Maximize, Minus, Palette, Plus, RectangleHorizontal,
  SeparatorHorizontal, SquareDashedMousePointer, StickyNote, Trash2,
} from 'lucide-react'
import { nodeTypes } from './nodes'
import { addEls, allBoards, cloneEls, copyEls, frameAround, putInFrame, moveCard, moveEls, newEl, nextOrder, patchEls, removeEls, storyEls, SIZES } from './model'
import { update, useStore } from './store'
import { useT } from './i18n'
import { swatch } from './colors'
import { RolePicker } from './Panel'
import { smartSnap, type Guide } from './guides'
import { COLORS, isStory, type ColorKey, type El, type ElType, type Link, type Project } from './types'

const LANE_W = 250, LANE_STEP = 280, CARD_H = 76, CARD_STEP = 88, LANE_TOP = 52
const Z: Record<string, number> = { frame: 0, lane: 0, divider: 1 }
const FIXED_H = new Set<ElType>(['note', 'frame', 'divider'])
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

const isTouch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0

export const isTyping = (e: Event) => {
  const el = e.target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

let clipboard: { els: El[]; links: Link[] } | null = null
const viewports = new Map<string, Viewport>()

function matches(e: El, f: { colors: ColorKey[]; tags: string[] }) {
  if (e.type === 'note') return !f.colors.length && !f.tags.length // a note's colour is decoration, not a plot
  if (!isStory(e.type)) return true
  return (!f.colors.length || f.colors.includes(e.color)) && (!f.tags.length || !!e.tags?.some((t) => f.tags.includes(t)))
}

/** Pure: project + board → React Flow nodes. Season boards add one lane per episode. */
function buildNodes(p: Project, board: string, filter: { colors: ColorKey[]; tags: string[] }): Node[] {
  const dim = (e: El) => (matches(e, filter) ? '' : 'dim')
  const own = p.els.filter((e) => e.board === board).sort((a, b) => (Z[a.type] ?? 2) - (Z[b.type] ?? 2))
  const nodes: Node[] = own.map((e) => ({
    id: e.id, type: e.type, position: { x: e.x, y: e.y }, data: e as any,
    width: e.w, ...(FIXED_H.has(e.type) ? { height: e.h } : {}),
    zIndex: (Z[e.type] ?? 2) + (e.expanded ? 1 : 0), className: dim(e), // desplegada encima de sus vecinas
    ...(e.type === 'frame' ? { dragHandle: '.frame-title' } : {}),
  }))
  const season = p.seasons.find((s) => s.id === board)
  season?.episodes.forEach((ep, i) => {
    const cards = storyEls(p, ep.id)
    const x = i * LANE_STEP
    nodes.unshift({
      id: `lane:${ep.id}`, type: 'lane', position: { x, y: 0 }, data: { ep, count: cards.length },
      width: LANE_W, height: Math.max(240, LANE_TOP + cards.length * CARD_STEP + 16),
      draggable: false, selectable: false, connectable: false, zIndex: 0,
    })
    cards.forEach((e, k) => nodes.push({
      id: e.id, type: 'laneCard', position: { x: x + 12, y: LANE_TOP + k * CARD_STEP }, data: e as any,
      width: LANE_W - 24, height: CARD_H, zIndex: 3, connectable: false, className: dim(e),
    }))
  })
  return nodes
}

const boxOf = (n: Node) => ({ x: n.position.x, y: n.position.y, w: n.measured?.width ?? n.width ?? 0, h: n.measured?.height ?? n.height ?? 0 })

export function Board() {
  const t = useT()
  const project = useStore((s) => s.project)!
  const board = useStore((s) => s.board)
  const filter = useStore((s) => s.filter)
  const focus = useStore((s) => s.focus)
  const selection = useStore((s) => s.selection)
  const rf = useReactFlow()
  const [nodes, setNodes] = useState<Node[]>([])
  const [edges, setEdges] = useState<Edge[]>([])
  const nodesRef = useRef(nodes)
  nodesRef.current = nodes
  const edgesRef = useRef(edges)
  edgesRef.current = edges
  const wrap = useRef<HTMLDivElement>(null)
  const mouse = useRef<{ x: number; y: number } | null>(null)
  const [boxSelect, setBoxSelect] = useState(false)
  const lastTap = useRef({ t: 0, x: 0, y: 0, target: null as Element | null })
  const frameDrag = useRef(new Map<string, { start: { x: number; y: number }; kids: Map<string, { x: number; y: number }> }>())
  const isSeason = project.seasons.some((s) => s.id === board)

  // ---- project → nodes/edges (keeping RF-owned state such as selection and measured sizes) ----
  useEffect(() => {
    const pending = useStore.getState().pending
    if (pending) useStore.setState({ pending: null })
    const sel = pending && new Set(pending)
    setNodes((prev) => {
      const old = new Map(prev.map((n) => [n.id, n]))
      return buildNodes(project, board, filter).map((n) => {
        const o = old.get(n.id)
        const selected = sel ? sel.has(n.id) : !!o?.selected
        if (o && o.data === n.data && o.type === n.type && o.className === n.className && o.selected === selected &&
          o.position.x === n.position.x && o.position.y === n.position.y && !o.resizing) return o
        return { ...n, selected, measured: o && o.type === n.type ? o.measured : undefined }
      })
    })
    setEdges((prev) => {
      const old = new Map(prev.map((e) => [e.id, e]))
      return project.links.filter((l) => l.board === board).map((l) => {
        const o = old.get(l.id)
        if (o && o.data === (l as any)) return o
        return { id: l.id, source: l.source, target: l.target, sourceHandle: l.sourceHandle, targetHandle: l.targetHandle, data: l as any, selected: o?.selected, markerEnd: { type: MarkerType.ArrowClosed } }
      })
    })
  }, [project.els, project.links, project.seasons, board, filter])

  // ---- viewport per board ----
  useEffect(() => {
    const v = viewports.get(board)
    // fit twice: right after the first render, and again once nodes have been measured
    const ids = [60, 350].map((ms) => setTimeout(() => (v ? rf.setViewport(v) : rf.fitView({ padding: '64px', maxZoom: 1 })), ms))
    return () => ids.forEach(clearTimeout)
  }, [board])

  const onNodesChange: OnNodesChange = useCallback((c) => setNodes((ns) => c.applyTo(ns)), [])
  const onEdgesChange: OnEdgesChange = useCallback((c) => setEdges((es) => c.applyTo(es)), [])
  const onSelectionChange = useCallback(({ nodes }: OnSelectionChangeParams) => {
    useStore.setState({ selection: nodes.map((n) => n.id) })
  }, [])

  const onConnect = useCallback((c: Connection) => {
    if (c.source === c.target) return
    const { board } = useStore.getState()
    update((p) => ({ ...p, links: [...p.links, { id: crypto.randomUUID(), board, source: c.source, target: c.target, sourceHandle: c.sourceHandle, targetHandle: c.targetHandle }] }))
  }, [])

  // ---- dragging: frames carry the elements whose centre lies inside them ----
  const onDragStart = useCallback((_: unknown, dragged: Node[]) => {
    const ids = new Set(dragged.map((n) => n.id))
    const map = frameDrag.current
    map.clear()
    for (const f of dragged) {
      if (f.type !== 'frame') continue
      const fb = boxOf(f)
      const kids = new Map<string, { x: number; y: number }>()
      for (const n of nodesRef.current) {
        if (ids.has(n.id) || n.type === 'lane' || n.type === 'laneCard') continue
        const b = boxOf(n)
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2
        if (cx > fb.x && cx < fb.x + fb.w && cy > fb.y && cy < fb.y + fb.h) kids.set(n.id, { ...n.position })
      }
      map.set(f.id, { start: { ...f.position }, kids })
    }
  }, [])

  const kidMoves = (dragged: Node[]) => {
    const moves = new Map<string, { x: number; y: number }>()
    for (const f of dragged) {
      const info = frameDrag.current.get(f.id)
      if (!info) continue
      const dx = f.position.x - info.start.x, dy = f.position.y - info.start.y
      info.kids.forEach((p, id) => moves.set(id, { x: p.x + dx, y: p.y + dy }))
    }
    return moves
  }

  // smart guides: the dragged group snaps to other elements' edges, centres and spacing (hold Alt to move freely)
  const [guides, setGuides] = useState<Guide[]>([])
  const snapped = (e: { altKey?: boolean } | null, dragged: Node[]) => {
    if (e?.altKey || dragged.some((n) => n.type === 'laneCard' || n.type === 'lane')) return { nodes: dragged, guides: [] }
    const skip = new Set(dragged.map((n) => n.id))
    frameDrag.current.forEach((f) => f.kids.forEach((_, id) => skip.add(id)))
    const bs = dragged.map(boxOf)
    const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y))
    const b = { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }
    const others = nodesRef.current.filter((n) => !skip.has(n.id) && n.type !== 'lane' && n.type !== 'laneCard').map((n) => ({ ...boxOf(n), frame: n.type === 'frame' }))
    const r = smartSnap(b, others, Math.min(24, 6 / rf.getZoom())) // ~6 screen px, capped so a zoomed-out board doesn't jump
    return { nodes: dragged.map((n) => ({ ...n, position: { x: n.position.x + r.dx, y: n.position.y + r.dy } })), guides: r.guides }
  }

  const onDrag = useCallback((e: { altKey?: boolean } | null, raw: Node[]) => {
    const { nodes: dragged, guides } = snapped(e, raw)
    setGuides(guides)
    const moves = kidMoves(dragged)
    dragged.forEach((n, i) => { if (n.position !== raw[i].position) moves.set(n.id, n.position) })
    if (moves.size) setNodes((ns) => ns.map((n) => (moves.has(n.id) ? { ...n, position: moves.get(n.id)! } : n)))
  }, [])

  const onDragStop = useCallback((e: { altKey?: boolean } | null, raw: Node[]) => {
    const dragged = snapped(e, raw).nodes
    setGuides([])
    const moves = kidMoves(dragged)
    frameDrag.current.clear()
    const lane = dragged.filter((n) => n.type === 'laneCard').sort((a, b) => a.position.y - b.position.y)
    for (const n of dragged) if (n.type !== 'laneCard') moves.set(n.id, n.position)
    update((p) => {
      if (moves.size) p = patchEls(p, moves.keys(), (e) => ({ x: Math.round(moves.get(e.id)!.x), y: Math.round(moves.get(e.id)!.y) }))
      const eps = p.seasons.find((s) => s.id === useStore.getState().board)?.episodes ?? []
      for (const n of lane) {
        const i = Math.max(0, Math.min(eps.length - 1, Math.round((n.position.x - 12) / LANE_STEP)))
        const k = Math.max(0, Math.round((n.position.y - LANE_TOP) / CARD_STEP))
        p = moveCard(p, n.id, eps[i].id, k)
      }
      return p
    })
  }, [])

  // ---- actions ----
  const posAt = () => {
    const r = wrap.current!.getBoundingClientRect()
    const m = mouse.current
    const inside = m && m.x > r.left && m.x < r.right && m.y > r.top && m.y < r.bottom
    return rf.screenToFlowPosition(inside ? m : { x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  const add = (type: ElType, at = posAt()) => {
    const s = SIZES[type]
    const { project: p, board } = useStore.getState()
    const el = newEl(type, board, Math.round(at.x - s.w / 2), Math.round(at.y - (s.h ?? 60) / 2), isStory(type) ? { order: nextOrder(p!, board) } : {})
    useStore.setState({ pending: [el.id], ...(type === 'frame' || type === 'divider' ? {} : { editing: el.id }) })
    update((p) => addEls(p, [el]))
  }

  const selected = () => nodesRef.current.filter((n) => n.selected && n.type !== 'lane').map((n) => n.id)

  const copy = () => {
    const ids = new Set(selected())
    const p = useStore.getState().project!
    if (!ids.size) return
    clipboard = { els: p.els.filter((e) => ids.has(e.id)), links: p.links.filter((l) => ids.has(l.source) && ids.has(l.target)) }
  }

  const paste = (at?: { x: number; y: number }) => {
    if (!clipboard?.els.length) return
    const target = at ?? posAt()
    const minX = Math.min(...clipboard.els.map((e) => e.x)), minY = Math.min(...clipboard.els.map((e) => e.y))
    const { board } = useStore.getState()
    update((p) => {
      const r = cloneEls(p, clipboard!.els, clipboard!.links, board, Math.round(target.x - minX), Math.round(target.y - minY))
      useStore.setState({ pending: r.ids })
      return r.project
    })
  }

  const duplicate = () => {
    const ids = new Set(selected())
    if (!ids.size) return
    const { board } = useStore.getState()
    update((p) => {
      const r = cloneEls(p, p.els.filter((e) => ids.has(e.id)), p.links, board, 30, 30)
      useStore.setState({ pending: r.ids })
      return r.project
    })
  }

  const remove = () => {
    const ids = selected()
    const linkIds = edgesRef.current.filter((e) => e.selected).map((e) => e.id)
    if (!ids.length && !linkIds.length) return
    const { editing } = useStore.getState()
    if (editing && ids.includes(editing)) useStore.setState({ editing: null })
    update((p) => removeEls(p, ids, linkIds))
  }

  const setAll = (expanded: boolean) => {
    const { board } = useStore.getState()
    update((p) => patchEls(p, p.els.filter((e) => e.board === board && isStory(e.type)).map((e) => e.id), { expanded }))
  }

  const align = (kind: string) => {
    const sel = nodesRef.current.filter((n) => n.selected && n.type !== 'lane' && n.type !== 'laneCard').map((n) => ({ id: n.id, ...boxOf(n) }))
    if (sel.length < 2) return
    const minX = Math.min(...sel.map((b) => b.x)), maxX = Math.max(...sel.map((b) => b.x + b.w))
    const minY = Math.min(...sel.map((b) => b.y)), maxY = Math.max(...sel.map((b) => b.y + b.h))
    const pos = new Map<string, { x?: number; y?: number }>()
    if (kind === 'distH' || kind === 'distV') {
      const h = kind === 'distH'
      const s = [...sel].sort((a, b) => (h ? a.x - b.x : a.y - b.y))
      const total = s.reduce((n, b) => n + (h ? b.w : b.h), 0)
      const gap = ((h ? maxX - minX : maxY - minY) - total) / Math.max(1, s.length - 1)
      let cur = h ? minX : minY
      for (const b of s) { pos.set(b.id, h ? { x: cur } : { y: cur }); cur += (h ? b.w : b.h) + gap }
    } else {
      for (const b of sel) pos.set(b.id, {
        left: { x: minX }, centerH: { x: (minX + maxX) / 2 - b.w / 2 }, right: { x: maxX - b.w },
        top: { y: minY }, centerV: { y: (minY + maxY) / 2 - b.h / 2 }, bottom: { y: maxY - b.h },
      }[kind]!)
    }
    update((p) => patchEls(p, pos.keys(), (e) => {
      const v = pos.get(e.id)!
      return { x: Math.round(v.x ?? e.x), y: Math.round(v.y ?? e.y) }
    }))
  }

  const selectAll = () => setNodes((ns) => ns.map((n) => (n.selectable === false ? n : { ...n, selected: true })))
  const deselect = () => {
    setNodes((ns) => ns.map((n) => (n.selected ? { ...n, selected: false } : n)))
    setEdges((es) => es.map((e) => (e.selected ? { ...e, selected: false } : e)))
  }

  // ---- keyboard ----
  const actions = useRef({ copy, paste, duplicate, remove, selectAll, deselect, add })
  actions.current = { copy, paste, duplicate, remove, selectAll, deselect, add }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useStore.getState()
      if (isTyping(e) || st.view !== 'board' || document.querySelector('.modal-back')) return
      const a = actions.current
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === 'c') a.copy()
      else if (mod && k === 'x') { a.copy(); a.remove() }
      else if (mod && k === 'v') { e.preventDefault(); a.paste() }
      else if (mod && k === 'd') { e.preventDefault(); a.duplicate() }
      else if (mod && k === 'a') { e.preventDefault(); a.selectAll() }
      else if (!mod && (k === 'delete' || k === 'backspace')) { e.preventDefault(); a.remove() }
      else if (k === 'escape') { if (st.editing) useStore.setState({ editing: null }); else a.deselect() }
      else if (!mod && !e.altKey && k === 'n') { e.preventDefault(); a.add('scene') }
      else if (!mod && !e.altKey && k === 'f') { e.preventDefault(); void rf.fitView({ padding: '64px', duration: 300 }) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rf])

  const onDoubleClick = (e: React.MouseEvent) => {
    if (Date.now() - lastTap.current.t < 600) return // ya lo gestionó el doble toque
    if ((e.target as HTMLElement).classList.contains('react-flow__pane')) add('scene', rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }))
  }
  // iPad: Safari no siempre emite dblclick con el dedo, así que detectamos el doble toque.
  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return
    const el = e.target as HTMLElement
    const node = el.closest('.react-flow__node')
    const target = node ?? (el.classList.contains('react-flow__pane') ? el : null)
    const prev = lastTap.current
    const double = target && prev.target === target && e.timeStamp - prev.t < 350 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 30
    lastTap.current = { t: double ? 0 : e.timeStamp, x: e.clientX, y: e.clientY, target: double ? null : target }
    if (!double) return
    lastTap.current.t = Date.now()
    if (node) {
      const id = node.getAttribute('data-id')
      if (id && !node.classList.contains('react-flow__node-lane') && !el.closest('input, textarea, button')) useStore.setState({ editing: id })
    } else add('scene', rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }))
  }

  const settings = project.settings
  const setSetting = (patch: Partial<Project['settings']>) => useStore.setState({ project: { ...project, settings: { ...settings, ...patch } } })
  const selIds = selection.filter((id) => !id.startsWith('lane:'))
  const storySel = project.els.filter((e) => isStory(e.type) && selIds.includes(e.id))
  const boards = useMemo(() => allBoards(project).filter((b) => b.id !== board), [project.seasons, board])

  return (
    <div className="board" ref={wrap} onDoubleClick={onDoubleClick} onContextMenu={(e) => e.preventDefault()} onPointerUp={onPointerUp} onMouseMove={(e) => { mouse.current = { x: e.clientX, y: e.clientY } }}>
      <ReactFlow
        nodes={nodes} edges={edges} nodeTypes={nodeTypes}
        onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect}
        onSelectionChange={onSelectionChange}
        onNodeDragStart={(e, _n, ns) => onDragStart(e, ns)} onNodeDrag={(e, _n, ns) => onDrag(e as any, ns)} onNodeDragStop={(e, _n, ns) => onDragStop(e as any, ns)}
        onSelectionDragStart={onDragStart} onSelectionDrag={onDrag} onSelectionDragStop={onDragStop}
        onNodeDoubleClick={(_, n) => n.type !== 'lane' && useStore.setState({ editing: n.id })}
        onMoveEnd={(_, v) => viewports.set(board, v)}
        connectionMode={ConnectionMode.Loose}
        defaultEdgeOptions={{ markerEnd: { type: MarkerType.ArrowClosed } }}
        selectionOnDrag panOnDrag={boxSelect ? false : [1, 2]} panOnScroll zoomOnPinch zoomOnDoubleClick={false}
        zoomActivationKeyCode={isMac ? 'Meta' : 'Control'} multiSelectionKeyCode={isMac ? ['Meta', 'Shift'] : ['Control', 'Shift']}
        deleteKeyCode={null} selectionKeyCode={null}
        snapToGrid={settings.snap} snapGrid={[20, 20]}
        minZoom={0.05} maxZoom={2.5} zIndexMode="manual" elevateNodesOnSelect={false}
        onlyRenderVisibleElements
      >
        {guides.length > 0 && (
          <ViewportPortal>
            <svg className="guides" width="1" height="1">
              {guides.map((g, i) => <line key={i} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} className={g.gap ? 'gap' : ''} vectorEffect="non-scaling-stroke" />)}
            </svg>
          </ViewportPortal>
        )}
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="var(--dots)" />
        {settings.minimap && !focus && (
          <MiniMap pannable zoomable position="bottom-right" className="minimap"
            nodeColor={(n) => (n.type === 'lane' ? 'transparent' : n.type === 'frame' ? swatch((n.data as any).color) + '88' : swatch((n.data as any).color))}
            nodeStrokeColor="var(--line)" maskColor="var(--minimap-mask)" />
        )}
        {!focus && (
          <Panel position="top-center" className="toolbar">
            <ToolBtn icon={<RectangleHorizontal size={16} />} label={`${t('tool.scene')} (N)`} onClick={() => add('scene')} />
            <ToolBtn icon={<Diamond size={16} />} label={t('tool.beat')} onClick={() => add('beat')} />
            <ToolBtn icon={<StickyNote size={16} />} label={t('tool.note')} onClick={() => add('note')} />
            <ToolBtn icon={<Heading size={16} />} label={t('tool.heading')} onClick={() => add('heading')} />
            <ToolBtn icon={<Frame size={16} />} label={t('tool.frame')} onClick={() => add('frame')} />
            <ToolBtn icon={<SeparatorHorizontal size={16} />} label={t('tool.divider')} onClick={() => add('divider')} />
            <span className="sep" />
            {isTouch && <ToolBtn icon={<SquareDashedMousePointer size={16} />} label={t('tool.boxSelect')} on={boxSelect} onClick={() => setBoxSelect(!boxSelect)} />}
            <ToolBtn icon={<ChevronsUpDown size={16} />} label={t('tool.expandAll')} onClick={() => setAll(true)} />
            <ToolBtn icon={<ChevronsDownUp size={16} />} label={t('tool.collapseAll')} onClick={() => setAll(false)} />
            <ToolBtn icon={<Grid3x3 size={16} />} label={t('tool.snap')} on={settings.snap} onClick={() => setSetting({ snap: !settings.snap })} />
            <ToolBtn icon={<MapIcon size={16} />} label={t('tool.minimap')} on={settings.minimap} onClick={() => setSetting({ minimap: !settings.minimap })} />
            {selIds.length > 0 && (
              <>
                <span className="sep" />
                <span className="sel-count">{t('sel.count', { n: selIds.length })}</span>
                <Menu icon={<Palette size={16} />} label={t('sel.color')}>
                  <div className="swatches">
                    {COLORS.map((c) => (
                      <button key={c} className={`swatch c-${c}`} title={project.legend[c] || c}
                        onClick={() => update((p) => patchEls(p, selIds, { color: c }))} />
                    ))}
                  </div>
                </Menu>
                {selIds.some((id) => project.els.find((e) => e.id === id)?.type !== 'frame') && (
                  <Menu icon={<Frame size={16} />} label={t('frame.menu')}>
                    <div className="menu-list frame-menu">
                      <p className="muted small">{t('frame.hint')}</p>
                      <button className="btn tiny" onClick={() => update((p) => {
                        const r = frameAround(p, selIds)
                        useStore.setState({ editing: r.id })
                        return r.project
                      })}><Frame size={14} /> {t('frame.wrap')}</button>
                      {project.els.filter((e) => e.type === 'frame' && e.board === board).map((f) => (
                        <button key={f.id} className="btn tiny" onClick={() => update((p) => putInFrame(p, selIds, f.id))}>{t('frame.moveTo', { name: f.title || t('tool.frame') })}</button>
                      ))}
                    </div>
                  </Menu>
                )}
                {storySel.length > 0 && (
                  <Menu icon={<Flag size={16} />} label={t('role.label')}>
                    <div className="menu-list role-menu">
                      <RolePicker mode={project.mode} value={storySel.every((e) => e.role === storySel[0].role) ? storySel[0].role : undefined}
                        onChange={(r) => update((p) => patchEls(p, storySel.map((e) => e.id), { role: r }))} />
                    </div>
                  </Menu>
                )}
                {selIds.length > 1 && (
                  <Menu icon={<AlignStartVertical size={16} />} label={t('sel.align')}>
                    <div className="menu-grid">
                      <ToolBtn icon={<AlignStartVertical size={16} />} label={t('align.left')} onClick={() => align('left')} />
                      <ToolBtn icon={<AlignCenterVertical size={16} />} label={t('align.centerH')} onClick={() => align('centerH')} />
                      <ToolBtn icon={<AlignEndVertical size={16} />} label={t('align.right')} onClick={() => align('right')} />
                      <ToolBtn icon={<AlignHorizontalSpaceAround size={16} />} label={t('align.distH')} onClick={() => align('distH')} />
                      <ToolBtn icon={<AlignStartHorizontal size={16} />} label={t('align.top')} onClick={() => align('top')} />
                      <ToolBtn icon={<AlignCenterHorizontal size={16} />} label={t('align.centerV')} onClick={() => align('centerV')} />
                      <ToolBtn icon={<AlignEndHorizontal size={16} />} label={t('align.bottom')} onClick={() => align('bottom')} />
                      <ToolBtn icon={<AlignVerticalSpaceAround size={16} />} label={t('align.distV')} onClick={() => align('distV')} />
                    </div>
                  </Menu>
                )}
                {project.mode === 'series' && (
                  <Menu icon={<ArrowRightLeft size={16} />} label={t('sel.moveCopy')}>
                    <div className="menu-list">
                      {boards.map((b) => (
                        <div key={b.id} className="menu-row">
                          <span>{b.name}</span>
                          <button className="btn tiny" onClick={() => update((p) => moveEls(p, selIds, b.id))}>{t('sel.move')}</button>
                          <button className="btn tiny" onClick={() => update((p) => copyEls(p, selIds, b.id))}>{t('sel.copy')}</button>
                        </div>
                      ))}
                    </div>
                  </Menu>
                )}
                <ToolBtn icon={<CopyPlus size={16} />} label={`${t('sel.duplicate')} (${isMac ? '⌘' : 'Ctrl+'}D)`} onClick={duplicate} />
                <ToolBtn icon={<Copy size={16} />} label={`${t('sel.copyClip')} (${isMac ? '⌘' : 'Ctrl+'}C)`} onClick={copy} />
                <ToolBtn icon={<Trash2 size={16} />} label={t('sel.delete')} onClick={remove} danger />
              </>
            )}
          </Panel>
        )}
        {isSeason && !nodes.some((n) => n.type === 'lane') && (
          <Panel position="top-left" className="hint">{t('board.noEpisodes')}</Panel>
        )}
      </ReactFlow>
    </div>
  )
}

export function Zoom({ label }: { label: string }) {
  const { zoom } = useViewport()
  const rf = useReactFlow()
  return (
    <>
      <button className="icon-btn" onClick={() => rf.zoomOut({ duration: 150 })}><Minus size={14} /></button>
      <button className="zoom-val" onClick={() => rf.zoomTo(1, { duration: 200 })}>{Math.round(zoom * 100)}%</button>
      <button className="icon-btn" onClick={() => rf.zoomIn({ duration: 150 })}><Plus size={14} /></button>
      <button className="icon-btn" title={`${label} (F)`} onClick={() => rf.fitView({ padding: '64px', duration: 300 })}><Maximize size={14} /></button>
    </>
  )
}

export function ToolBtn({ icon, label, onClick, on, danger }: { icon: React.ReactNode; label: string; onClick: () => void; on?: boolean; danger?: boolean }) {
  return <button className={`icon-btn ${on ? 'on' : ''} ${danger ? 'danger' : ''}`} title={label} aria-label={label} onClick={onClick}>{icon}</button>
}

export function Menu({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as HTMLElement) && setOpen(false)
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [open])
  return (
    <div className="menu" ref={ref}>
      <button className={`icon-btn ${open ? 'on' : ''}`} title={label} aria-label={label} onClick={() => setOpen(!open)}>{icon}</button>
      {open && <div className="menu-pop" onClick={(e) => (e.target as HTMLElement).closest('button') && setOpen(false)}>{children}</div>}
    </div>
  )
}
