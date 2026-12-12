import { useEffect, useState } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { getProject } from './db'
import { closeProject, openProject, useStore } from './store'
import { Home } from './Home'
import { Editor } from './Editor'
import { Quickstart } from './Quickstart'

const hashId = () => decodeURIComponent(location.hash.match(/^#\/p\/(.+)$/)?.[1] ?? '')

export function App() {
  const project = useStore((s) => s.project)
  const theme = useStore((s) => s.theme)
  const lang = useStore((s) => s.lang)
  const guide = useStore((s) => s.guide)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? (dark.matches ? 'dark' : 'light') : theme }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [theme])

  useEffect(() => { document.documentElement.lang = lang }, [lang])

  // URL hash ↔ open project, so reload / back button restore where you were.
  useEffect(() => {
    const sync = async () => {
      const id = hashId()
      const cur = useStore.getState().project
      if (id && cur?.id !== id) {
        const p = await getProject(id)
        if (p) openProject(p)
        else location.hash = ''
      } else if (!id && cur) closeProject()
      setLoading(false)
    }
    void sync()
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    if (project && hashId() !== project.id) location.hash = `/p/${encodeURIComponent(project.id)}`
    if (project) document.title = `${project.name} — Beat Room`
    else document.title = 'Beat Room'
  }, [project?.id, project?.name])

  if (loading) return null
  return <>
    {project ? <ReactFlowProvider><Editor key={project.id} /></ReactFlowProvider> : <Home />}
    {guide && <Quickstart />}
  </>
}
