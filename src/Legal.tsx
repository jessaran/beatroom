import { useState } from 'react'
import { useStore } from './store'

const SITE = 'https://jessaran.com'
const REPO = 'https://github.com/jessaran/beatroom'
const GH_PRIVACY = 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement'
const UPDATED = { es: '12 de diciembre de 2026', en: '12 December 2026' }

type Section = [string, string[]]

const ES: Section[] = [
  ['Quién está detrás', ['Beatroom es un proyecto personal y gratuito de Jess Aran, guionista y directora. Puedes contactar conmigo a través de jessaran.com.']],
  ['Uso y licencia', [
    'Beatroom es gratis, sin anuncios ni suscripciones, y puedes usarlo para proyectos personales o profesionales.',
    'El código es abierto y se publica con licencia MIT: puedes leerlo, copiarlo y modificarlo respetando esa licencia.',
    'Lo que escribes es tuyo. Beatroom no reclama ningún derecho sobre tus guiones, escaletas ni ideas.',
  ]],
  ['Tus datos', [
    'Beatroom no tiene cuentas, servidores propios, analítica, publicidad ni cookies. No recogemos, vemos ni guardamos nada de lo que escribes.',
    'Tus proyectos se guardan solo en este navegador (IndexedDB), y tus preferencias de idioma, tema y guía en su almacenamiento local. Es almacenamiento técnico necesario para que la app funcione y nunca sale de tu dispositivo.',
    'La app no se conecta a servicios externos: las fuentes y todo el código van incluidos.',
    'La web está alojada en GitHub Pages. Como cualquier servidor, GitHub puede registrar datos técnicos de la visita, como la dirección IP, por motivos de seguridad. Lo regula la declaración de privacidad de GitHub.',
  ]],
  ['Copias de seguridad', [
    'Como tus proyectos solo existen en tu dispositivo, nadie más puede recuperarlos. Si los pierdes, no hay copia en ningún otro sitio.',
    'Se pierden si borras los datos del navegador o del sitio, si usas una ventana privada, si cambias de navegador o de dispositivo, o si el navegador libera espacio por su cuenta. En Safari (iPhone, iPad y Mac), si no abres la web durante varios días, el navegador puede borrar sus datos; añadirla a la pantalla de inicio reduce ese riesgo.',
    'Pulsa «Copia de seguridad» en el inicio con frecuencia y guarda el archivo en un lugar seguro. Hacer copias es responsabilidad tuya.',
  ]],
  ['Sin garantías', [
    'Beatroom se ofrece «tal cual», sin garantías de ningún tipo, ni de funcionamiento continuo ni de ausencia de errores.',
    'En la medida en que la ley lo permita, no me hago responsable de la pérdida de datos ni de los daños que puedan derivarse del uso de la app o de la imposibilidad de usarla.',
  ]],
  ['Uso responsable', ['Eres responsable de lo que escribes e importas en Beatroom y de respetar los derechos de terceros sobre ese material.']],
  ['Enlaces y cambios', [
    'Los enlaces a otras webs, como jessaran.com o GitHub, llevan a sitios con sus propias condiciones.',
    'Este aviso puede actualizarse. Se rige por la legislación española.',
  ]],
]

const EN: Section[] = [
  ['Who is behind it', ['Beatroom is a free personal project by Jess Aran, screenwriter and director. You can contact me through jessaran.com.']],
  ['Use and licence', [
    'Beatroom is free, with no ads or subscriptions, and you can use it for personal or professional projects.',
    'The code is open source under the MIT licence: you can read, copy and modify it under that licence.',
    'What you write is yours. Beatroom claims no rights over your scripts, outlines or ideas.',
  ]],
  ['Your data', [
    'Beatroom has no accounts, own servers, analytics, ads or cookies. Nothing you write is collected, seen or stored by us.',
    'Your projects are stored only in this browser (IndexedDB), and your language, theme and guide preferences in its local storage. This is technical storage the app needs to work, and it never leaves your device.',
    'The app does not connect to external services: fonts and all code are bundled.',
    'The site is hosted on GitHub Pages. Like any server, GitHub may log technical data about visits, such as the IP address, for security. This is covered by GitHub’s privacy statement.',
  ]],
  ['Backups', [
    'Because your projects only exist on your device, nobody else can recover them. If you lose them, there is no copy anywhere else.',
    'They are lost if you clear the browser’s or the site’s data, use a private window, switch browser or device, or the browser frees space on its own. In Safari (iPhone, iPad and Mac), if you don’t open the site for several days, the browser may delete its data; adding it to the home screen lowers that risk.',
    'Click “Backup” on the home screen often and keep the file somewhere safe. Making backups is your responsibility.',
  ]],
  ['No warranty', [
    'Beatroom is provided “as is”, without warranties of any kind, including uninterrupted or error-free operation.',
    'To the extent permitted by law, I am not liable for data loss or for damages arising from using the app or being unable to use it.',
  ]],
  ['Responsible use', ['You are responsible for what you write and import into Beatroom and for respecting third-party rights over that material.']],
  ['Links and changes', [
    'Links to other sites, such as jessaran.com or GitHub, lead to sites with their own terms.',
    'This notice may be updated. It is governed by Spanish law.',
  ]],
]

const FOOT = {
  es: {
    app: 'Sobre Beatroom', appText: 'Gratis, sin anuncios y de código abierto (licencia MIT). Sin cuentas ni servidores: tus guiones no salen de tu dispositivo.', code: 'Código en GitHub',
    me: 'Sobre mí', meText: 'Soy Jess Aran, guionista y directora de ficción para series y cine. Creé la serie infantil Campamento Newton y escribí las series Desaparecido y Bandidos.',
    res: 'Recursos', resText: 'Más herramientas y recursos gratis para guionistas en mi web.',
    warn: 'Beatroom se ofrece tal cual, sin garantías. Haz copias de seguridad: si borras los datos del navegador, pierdes tus proyectos.',
    legal: 'Aviso legal y privacidad', updated: 'Última actualización', close: 'Cerrar',
  },
  en: {
    app: 'About Beatroom', appText: 'Free, ad-free and open source (MIT licence). No accounts or servers: your scripts never leave your device.', code: 'Code on GitHub',
    me: 'About me', meText: 'I’m Jess Aran, a screenwriter and director of fiction series and film. I created the kids’ series Campamento Newton and wrote the series Desaparecido and Bandidos.',
    res: 'Resources', resText: 'More free tools and resources for screenwriters on my website.',
    warn: 'Beatroom is provided as is, without warranty. Make backups: clearing the browser’s data deletes your projects.',
    legal: 'Legal notice & privacy', updated: 'Last updated', close: 'Close',
  },
}

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const

/** Home footer: about the app, about the author, resources and the legal notice. */
export function Footer() {
  const lang = useStore((s) => s.lang)
  const f = FOOT[lang]
  const [open, setOpen] = useState(false)
  return (
    <footer className="site-foot">
      <div className="foot-cols">
        <section><h2 className="section-title">{f.app}</h2><p>{f.appText}</p><a className="foot-link" href={REPO} {...ext}>{f.code} ↗</a></section>
        <section><h2 className="section-title">{f.me}</h2><p>{f.meText}</p></section>
        <section><h2 className="section-title">{f.res}</h2><p>{f.resText}</p><a className="foot-link" href={SITE} {...ext}>jessaran.com ↗</a></section>
      </div>
      <p className="foot-warn">{f.warn}</p>
      <div className="foot-bar">
        <span>© 2026 Jess Aran</span>
        <button className="link" onClick={() => setOpen(true)}>{f.legal}</button>
        <a href={SITE} {...ext}>jessaran.com</a>
      </div>
      {open && <Legal onClose={() => setOpen(false)} />}
    </footer>
  )
}

function Legal({ onClose }: { onClose: () => void }) {
  const lang = useStore((s) => s.lang)
  const f = FOOT[lang]
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal legal" role="dialog" aria-modal="true" aria-labelledby="legal-title" tabIndex={-1} ref={(el) => el?.focus()}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') onClose() }}>
        <h2 id="legal-title">{f.legal}</h2>
        <p className="eyebrow">{f.updated}: {UPDATED[lang]}</p>
        {(lang === 'es' ? ES : EN).map(([title, ps]) => (
          <section key={title}><h3>{title}</h3>{ps.map((p) => <p key={p}>{p}</p>)}</section>
        ))}
        <p className="small"><a href={GH_PRIVACY} {...ext}>GitHub Privacy Statement ↗</a> · <a href={REPO + '/blob/main/LICENSE'} {...ext}>MIT License ↗</a></p>
        <div className="modal-foot"><button className="btn primary" onClick={onClose}>{f.close}</button></div>
      </div>
    </div>
  )
}
