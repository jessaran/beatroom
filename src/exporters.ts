import { outlineGroups, type T } from './model'
import type { El, Project } from './types'

const head = (e: El, i: number) => {
  if (e.type === 'beat') return `◆ ${e.title || ''}`.trim()
  const n = e.num || String(i + 1)
  return [`${n}.`, e.slug, e.title && (e.slug ? `— ${e.title}` : e.title)].filter(Boolean).join(' ')
}

export function outlineText(p: Project, board: string, t: T): string {
  const out = [p.name.toUpperCase(), '']
  for (const g of outlineGroups(p, board)) {
    out.push(`=== ${g.title} ===`, '')
    g.items.forEach((e, i) => {
      out.push(head(e, i))
      if (e.body) out.push(...e.body.split('\n').map((l) => `   ${l}`))
      if (e.tags?.length) out.push(`   [${e.tags.join(', ')}]`)
      out.push('')
    })
    if (!g.items.length) out.push(`(${t('outline.empty')})`, '')
  }
  return out.join('\n')
}

export function outlineMarkdown(p: Project, board: string, t: T): string {
  const out = [`# ${p.name}`, '']
  for (const g of outlineGroups(p, board)) {
    out.push(`## ${g.title}`, '')
    g.items.forEach((e, i) => {
      out.push(`### ${head(e, i)}`, '')
      if (e.body) out.push(e.body, '')
      const meta = [p.legend[e.color] && `${t('panel.color')}: ${p.legend[e.color]}`, e.tags?.length && `${t('panel.tags')}: ${e.tags.join(', ')}`].filter(Boolean)
      if (meta.length) out.push(`*${meta.join(' · ')}*`, '')
    })
    if (!g.items.length) out.push(`*${t('outline.empty')}*`, '')
  }
  return out.join('\n')
}
