import { useMemo, useRef, useState } from 'react'
import { ImageDown, Printer } from 'lucide-react'
import { boardName } from './model'
import { useStore } from './store'
import { useT } from './i18n'
import { fileSafe } from './db'
import { structureOf, tensionCurve } from './tension'
import { FILM_GUIDE, SERIES_GUIDE, type El } from './types'

const W = 1200, H = 640
const L = 70, R = 50, TOP = 170, BOTTOM = H - 160
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
const label = (e: El) => e.title || e.slug || ''

/** Smooth path through the points (Catmull-Rom converted to cubic Béziers). */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0]},${Math.min(BOTTOM, c1[1])} ${c2[0]},${Math.min(BOTTOM, c2[1])} ${p2[0]},${p2[1]}`
  }
  return d
}

/** Structure map: the tension curve of the story, generated from the dramatic functions marked on the cards. */
export function Structure() {
  const t = useT()
  const project = useStore((s) => s.project)!
  const board = useStore((s) => s.board)
  const editing = useStore((s) => s.editing)
  const [showAll, setShowAll] = useState(true)
  const svg = useRef<SVGSVGElement>(null)
  const { items, spans } = useMemo(() => structureOf(project, board), [project, board])
  const values = useMemo(() => tensionCurve(items), [items])
  const n = items.length
  const x = (i: number) => L + (n > 1 ? (i / (n - 1)) * (W - L - R) : (W - L - R) / 2)
  const y = (v: number) => BOTTOM - v * (BOTTOM - TOP)
  const pts = values.map((v, i) => [x(i), y(v)] as [number, number])
  const marked = items.some((e) => e.role)
  const name = boardName(project, board)

  // anchor labels: each goes as close above its point as it can without covering another label
  const anchors: { i: number; ly: number; bx: number; w: number; title: string; kind: string }[] = []
  items.forEach((e, i) => {
    if (!e.role) return
    const px = pts[i][0]
    const title = clip(label(e).toUpperCase(), 24) || '—'
    const kind = t(`role.${e.role}`).toUpperCase() + (e.num ? ` · ${e.num}` : '')
    const w = Math.max(title.length * 11, kind.length * 8.2, 80) + 20
    const bx = Math.min(W - 6 - w, Math.max(6, px - w / 2))
    const free = (ly: number) => anchors.every((a) => bx > a.bx + a.w + 8 || bx + w < a.bx - 8 || Math.abs(ly - a.ly) >= 58)
    const pref = Math.max(54, pts[i][1] - 60)
    const rows = [...Array(12)].map((_, k) => pref - 58 * k).filter((y) => y >= 54)
    const ly = rows.find(free) ?? [...Array(8)].map((_, k) => pref + 58 * (k + 1)).find(free) ?? pref
    anchors.push({ i, ly, bx, w, title, kind })
  })
  const step = Math.max(1, Math.ceil(n / 14))

  const exportPng = async () => {
    const node = svg.current
    if (!node) return
    const clone = node.cloneNode(true) as SVGSVGElement
    const css = getComputedStyle(node)
    // resolve theme variables so the image renders outside the page
    clone.querySelectorAll('*').forEach((el) => {
      for (const a of ['fill', 'stroke', 'color']) {
        const v = el.getAttribute(a)
        if (v?.startsWith('var(')) el.setAttribute(a, css.getPropertyValue(v.slice(4, -1)).trim())
      }
    })
    clone.setAttribute('font-family', getComputedStyle(document.body).fontFamily)
    clone.insertAdjacentHTML('afterbegin', `<rect width="${W}" height="${H}" fill="${css.getPropertyValue('--panel').trim()}"/>`)
    const img = new Image()
    img.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }))
    await img.decode()
    const c = document.createElement('canvas')
    c.width = W * 2; c.height = H * 2
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(img.src)
    c.toBlob((b) => {
      if (!b) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = `${fileSafe(name)} - ${t('view.structure')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    })
  }

  return (
    <div className="outline structure">
      <header className="outline-head no-print">
        <h1>{name} <span className="muted small">{t('view.structure')}</span></h1>
        <div className="outline-tools">
          <label className="check small"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> {t('structure.allScenes')}</label>
          <span className="sep" />
          <button className="btn tiny" onClick={exportPng} disabled={n < 2}><ImageDown size={14} /> PNG</button>
          <button className="btn tiny" onClick={() => window.print()} disabled={n < 2}><Printer size={14} /> PDF</button>
        </div>
      </header>
      <div className="print-title print-only"><h1>{project.name} · {name}</h1></div>
      {n < 2 ? (
        <p className="muted structure-hint">{t('structure.empty')}</p>
      ) : (
        <>
          <div className="role-guide no-print" title={t('role.guideHint')}>
            <span className="muted small">{t('role.guide')}:</span>
            {(project.mode === 'film' ? FILM_GUIDE : SERIES_GUIDE).map((r) => {
              const has = items.some((e) => e.role === r)
              return <span key={r} className={`chip ${has ? 'on' : 'missing'}`}>{has ? '✓ ' : ''}{t(`role.${r}`)}</span>
            })}
          </div>
          {!marked && <p className="muted small structure-hint no-print">{t('structure.hint')}</p>}
          <div className="structure-chart">
            <svg ref={svg} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" role="img" aria-label={t('view.structure')}>
              <defs>
                <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="10" stroke="var(--accent)" strokeWidth="1" strokeOpacity=".18" />
                </pattern>
              </defs>

              {/* axes */}
              <text x={L - 6} y={TOP - 34} fontSize="12" letterSpacing="3" fill="var(--muted)" fontWeight="600">{t('structure.tension').toUpperCase()}</text>
              <path d={`M${L - 20},${TOP - 20} L${L - 20},${BOTTOM + 14} L${W - 12},${BOTTOM + 14}`} fill="none" stroke="var(--text)" strokeWidth="1.6" />
              <path d={`M${L - 27},${TOP - 10} L${L - 20},${TOP - 22} L${L - 13},${TOP - 10}`} fill="none" stroke="var(--text)" strokeWidth="1.6" />

              {/* anchor guides */}
              {anchors.map(({ i }) => (
                <line key={`g${i}`} x1={x(i)} x2={x(i)} y1={pts[i][1]} y2={BOTTOM + 14} stroke="var(--muted)" strokeDasharray="5 5" strokeOpacity=".7" />
              ))}

              {/* curve */}
              <path d={`${smooth(pts)} L${x(n - 1)},${BOTTOM + 14} L${x(0)},${BOTTOM + 14} Z`} fill="url(#hatch)" />
              <path d={smooth(pts)} fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />

              {/* points */}
              {items.map((e, i) => {
                const [px, py] = pts[i]
                const above = i % 2 === 0
                return (
                  <g key={e.id} className="st-point" onClick={() => useStore.setState({ editing: e.id })}>
                    <title>{[e.num, e.slug, e.title].filter(Boolean).join(' · ')}</title>
                    <circle cx={px} cy={py} r="14" fill="transparent" />
                    {e.role ? (
                      <>
                        <circle cx={px} cy={py} r="17" fill="none" stroke="var(--accent)" strokeWidth="2" />
                        <circle cx={px} cy={py} r="8" fill="var(--accent)" />
                      </>
                    ) : (
                      <circle cx={px} cy={py} r={editing === e.id ? 7 : 5} fill={editing === e.id ? 'var(--accent)' : 'var(--text)'} />
                    )}
                    {showAll && !e.role && n <= 60 && label(e) && (
                      <text x={px} y={above ? py - 15 : py + 27} fontSize="13" textAnchor="middle" fill="var(--muted)" stroke="var(--panel)" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">{clip(label(e), 24)}</text>
                    )}
                  </g>
                )
              })}

              {/* anchor labels */}
              {anchors.map(({ i, ly, bx, w, title, kind }) => {
                const [px, py] = pts[i]
                return (
                  <g key={`a${i}`} className="st-point" onClick={() => useStore.setState({ editing: items[i].id })}>
                    <line x1={px} x2={px} y1={ly + 4} y2={py - 18} stroke="var(--muted)" strokeOpacity=".7" />
                    <text x={bx + 10} y={ly - 36} fontSize="10.5" letterSpacing="1.5" fontWeight="600" fill="var(--accent)"
                      stroke="var(--panel)" strokeWidth="4" paintOrder="stroke">{kind}</text>
                    <rect x={bx} y={ly - 28} width={w} height="32" rx="3" fill="var(--accent-soft)" />
                    <text x={bx + 10} y={ly - 6} fontSize="18" fontWeight="750" fill="var(--accent)">{title}</text>
                  </g>
                )
              })}

              {/* scene ticks */}
              {items.map((e, i) => (i % step === 0 || i === n - 1) && (
                <g key={`t${i}`}>
                  <line x1={x(i)} x2={x(i)} y1={BOTTOM + 8} y2={BOTTOM + 20} stroke="var(--text)" strokeWidth="1.6" />
                  <text x={x(i)} y={BOTTOM + 42} fontSize="12" textAnchor="middle" fill="var(--muted)">{e.num || i + 1}</text>
                </g>
              ))}
              <text x={W - 12} y={BOTTOM + 64} fontSize="11" letterSpacing="2" textAnchor="end" fill="var(--muted)">{t('structure.scenes').toUpperCase()}</text>

              {/* act / episode brackets */}
              {spans.map((s, k) => {
                const half = n > 1 ? (W - L - R) / (n - 1) / 2 - 4 : 20
                const x1 = Math.max(L - 10, x(s.from) - half), x2 = Math.min(W - 20, x(s.to) + half)
                const by = BOTTOM + 84
                return (
                  <g key={`s${k}`}>
                    <path d={`M${x1},${by - 8} L${x1},${by} L${x2},${by} L${x2},${by - 8}`} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
                    <text x={(x1 + x2) / 2} y={by + 32} fontSize="15" letterSpacing="4" fontWeight="700" textAnchor="middle" fill="var(--text)">{clip(s.title.toUpperCase(), Math.max(6, Math.floor((x2 - x1) / 16)))}</text>
                    <text x={(x1 + x2) / 2} y={by + 54} fontSize="12" textAnchor="middle" fill="var(--muted)">{t('outline.count', { n: s.to - s.from + 1 })}</text>
                  </g>
                )
              })}
            </svg>
          </div>
          <p className="muted small structure-hint no-print">{t('structure.help')}</p>
        </>
      )}
    </div>
  )
}
