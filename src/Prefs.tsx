import { BookOpen, Monitor, Moon, Sun } from 'lucide-react'
import { setGuide, setLang, setTheme, useStore, type Theme } from './store'
import { useT } from './i18n'

const NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }

/** Language + theme switches, shared by the home screen and the editor sidebar. */
export function Prefs() {
  const t = useT()
  const lang = useStore((s) => s.lang)
  const theme = useStore((s) => s.theme)
  const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor
  return (
    <div className="prefs">
      <button className="icon-btn" title={t('guide.open')} onClick={() => setGuide(true)}><BookOpen size={16} /></button>
      <button className="icon-btn" title={`${t('prefs.theme')}: ${t(`prefs.${theme}`)}`} onClick={() => setTheme(NEXT[theme])}><Icon size={16} /></button>
      <button className="icon-btn lang-btn" title={t('prefs.lang')} onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>{lang.toUpperCase()}</button>
    </div>
  )
}
