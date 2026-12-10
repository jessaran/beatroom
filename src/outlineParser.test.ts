import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { applyOutline, parseOutline } from './outlineParser'
import { createProject, demoProject, storyEls } from './model'
import { outlineMarkdown, outlineText } from './exporters'
import { translate } from './i18n'
import { MAIN } from './types'

const t = (k: string, v?: Record<string, string | number>) => translate('es', k, v)

describe('parseOutline', () => {
  it('reads the format we ask ChatGPT for', () => {
    const text = `# Acto 1
## 1. INT. CASA – NOCHE — La llegada
Ana entra empapada.
Nadie la mira.
Etiquetas: Ana, trama A

## 2. EXT. CALLE – DÍA
Ana corre.

◆ Detonante
# Acto 2
## Escena 3: Ana vuelve
Color: Trama A`
    const s = parseOutline(text, createProject('x', 'film', 'empty', t).legend)
    expect(s.map((x) => x.title)).toEqual(['Acto 1', 'Acto 2'])
    expect(s[0].cards).toHaveLength(3)
    expect(s[0].cards[0]).toEqual({ type: 'scene', num: '1', slug: 'INT. CASA – NOCHE', title: 'La llegada', body: 'Ana entra empapada.\nNadie la mira.', tags: ['Ana', 'trama A'] })
    expect(s[0].cards[1]).toMatchObject({ num: '2', slug: 'EXT. CALLE – DÍA', body: 'Ana corre.' })
    expect(s[0].cards[2]).toEqual({ type: 'beat', title: 'Detonante' })
    expect(s[1].cards[0]).toMatchObject({ num: '3', title: 'Ana vuelve', color: 'yellow' })
  })

  it('round-trips our own TXT and Markdown exports', () => {
    const demo = demoProject(t)
    const orig = storyEls(demo, MAIN)
    for (const text of [outlineText(demo, MAIN, t), outlineMarkdown(demo, MAIN, t)]) {
      const cards = parseOutline(text, demo.legend).flatMap((s) => s.cards)
      expect(cards.map((c) => [c.slug, c.title, c.body, c.tags])).toEqual(orig.map((e) => [e.slug, e.title, e.body, e.tags]))
    }
  })

  it('falls back to one scene per paragraph for free text', () => {
    const s = parseOutline('Ana llega al pueblo\nLlueve.\n\nAna conoce a Luis', createProject('x', 'film', 'empty', t).legend)
    expect(s[0].cards.map((c) => [c.title, c.body])).toEqual([['Ana llega al pueblo', 'Llueve.'], ['Ana conoce a Luis', undefined]])
  })
})

describe('applyOutline', () => {
  it('makes frames on a film board and episodes on a season board', () => {
    const text = '# Ep A\n1. INT. A – DÍA\n2. INT. B – DÍA\n# Ep B\n1. EXT. C – NOCHE'
    const film = createProject('f', 'film', 'empty', t)
    const f = applyOutline(film, MAIN, parseOutline(text, film.legend), t)
    expect(f.els.filter((e) => e.type === 'frame').map((e) => e.title)).toEqual(['Ep A', 'Ep B'])
    expect(storyEls(f, MAIN).map((e) => e.slug)).toEqual(['INT. A – DÍA', 'INT. B – DÍA', 'EXT. C – NOCHE'])

    const series = createProject('s', 'series', 'empty', t)
    const season = series.seasons[0].id
    const s = applyOutline(series, season, parseOutline(text, series.legend), t)
    const eps = s.seasons[0].episodes
    expect(eps.map((e) => e.name)).toEqual(['Episodio 1', 'Ep A', 'Ep B'])
    expect(storyEls(s, eps[1].id)).toHaveLength(2)
    expect(storyEls(s, eps[2].id)).toHaveLength(1)
  })
})
