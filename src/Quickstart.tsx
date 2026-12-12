import { useState } from 'react'
import { setGuide, useStore } from './store'
import { useT } from './i18n'

type Step = { kicker: string; title: string; text: string; items: [string, string][] }

const ES: Step[] = [
  { kicker: 'Bienvenida', title: 'Tu sala de guionistas', text: 'Beatroom es una pizarra para ordenar las escenas de una película o una serie. Escribes tarjetas, las mueves, las agrupas por actos y de ahí salen la escaleta y la curva de tensión.', items: [
    ['Privacidad', 'Todo se guarda en este navegador. Tus guiones no salen del dispositivo: no hay cuentas ni servidores.'],
    ['Copias', 'Pulsa «Copia de seguridad» en el inicio de vez en cuando. Si borras los datos del navegador, los proyectos se pierden.'],
  ] },
  { kicker: 'Inicio', title: 'Proyectos', text: 'La pantalla de inicio reúne todos tus proyectos.', items: [
    ['Nuevo proyecto', 'Elige película o serie y una plantilla de partida, por ejemplo tres actos.'],
    ['Importar', 'Abre un archivo .json exportado desde Beatroom.'],
    ['Demostración', 'Crea un proyecto de ejemplo para probar sin miedo.'],
    ['Lista', 'Al pasar el ratón por un proyecto puedes renombrarlo, duplicarlo, exportarlo o borrarlo.'],
  ] },
  { kicker: 'Pizarra', title: 'Crear y moverse', text: 'La pizarra es infinita. La barra de arriba crea elementos y la de abajo controla el zoom.', items: [
    ['Barra superior', 'Escena, beat, nota adhesiva, encabezado de texto, contenedor (acto) y separador.'],
    ['Doble clic', 'En un hueco vacío crea una tarjeta nueva. La tecla N hace lo mismo.'],
    ['Moverse', 'Clic derecho o Espacio + arrastrar desplaza. ⌘/Ctrl + rueda o pellizcar hace zoom. F encuadra todo.'],
    ['Seleccionar', 'Arrastra en vacío para seleccionar un área. Mayús + clic añade tarjetas a la selección.'],
  ] },
  { kicker: 'Tarjetas', title: 'Editar una escena', text: 'Haz doble clic en una tarjeta para abrir el panel de la derecha.', items: [
    ['Panel', 'Encabezado (INT./EXT.), título, desarrollo, color y etiquetas.'],
    ['Color', 'Cada color es una trama. Ponles nombre en la barra izquierda.'],
    ['Función', 'Marca si la escena es el detonante, el punto medio, el clímax… Así se dibuja la Estructura.'],
    ['Flechas', 'Arrastra desde los puntos del borde de una tarjeta hasta otra para conectarlas.'],
    ['Notas', 'Las notas adhesivas son apuntes sueltos: no cuentan como trama ni como escena.'],
  ] },
  { kicker: 'Actos', title: 'Contenedores', text: 'Un acto, una secuencia o el teaser es un contenedor: un recuadro con título. Lo que hay dentro pertenece a ese bloque y sale en ese orden en la escaleta.', items: [
    ['Crear', 'Con el botón Contenedor de la barra superior, o selecciona tarjetas y usa «Acto / contenedor › Crear contenedor alrededor».'],
    ['Meter tarjetas', 'Arrástralas dentro, o elige el acto en el campo «Acto / bloque» del panel.'],
    ['Barra de selección', 'Con varias tarjetas seleccionadas: color, alinear, función, acto, mover a otro episodio, duplicar y borrar.'],
    ['Guías', 'Al arrastrar aparecen líneas para alinear y repartir. Mantén Alt (⌥) para mover sin ajuste.'],
  ] },
  { kicker: 'Barra izquierda', title: 'Vistas y filtros', text: 'La barra izquierda cambia de vista y filtra lo que ves en la pizarra.', items: [
    ['Vistas', 'Pizarra, Escaleta y Estructura.'],
    ['Colores y tramas', 'Escribe qué significa cada color. Pulsa una muestra para resaltar solo esas tarjetas.'],
    ['Etiquetas', 'Pulsa una etiqueta para filtrar por personaje, tema o lo que quieras.'],
    ['Series', 'Temporadas y episodios, cada uno con su propia pizarra.'],
    ['Espacio', '⌘/Ctrl + \\ oculta la barra. ⌘/Ctrl + . activa el modo concentración.'],
  ] },
  { kicker: 'Escaleta y estructura', title: 'Leer la historia', text: 'Las otras dos vistas leen la misma pizarra: no hay nada que copiar.', items: [
    ['Escaleta', 'Las escenas en orden, acto por acto. Arrástralas para reordenar. Exporta a TXT, Markdown o PDF.'],
    ['Importar escaleta', 'En la Escaleta, pega un texto con # para cada acto y una línea por escena.'],
    ['Estructura', 'La curva de tensión sale de las funciones que marques. Pulsa un punto para ajustar su tensión. Descarga en PNG o PDF.'],
  ] },
  { kicker: 'Atajos e iPad', title: 'Más rápido', text: 'Los atajos no actúan mientras escribes dentro de una tarjeta.', items: [
    ['iPad', 'Un dedo desplaza, pellizcar hace zoom, doble toque crea o edita. El botón de selección por área permite seleccionar con el dedo.'],
    ['Atajos', '⌘/Ctrl + Z deshace, ⌘/Ctrl + D duplica, Supr borra. La lista completa está en el botón del teclado o con la tecla ?.'],
    ['Esta guía', 'Vuelve a abrirla con el botón del libro, junto al tema y el idioma.'],
  ] },
]

const EN: Step[] = [
  { kicker: 'Welcome', title: 'Your writers’ room', text: 'Beatroom is a board for arranging the scenes of a film or a series. You write cards, move them, group them into acts, and the outline and tension curve come out of them.', items: [
    ['Privacy', 'Everything is stored in this browser. Your scripts never leave the device: no accounts, no servers.'],
    ['Backups', 'Click “Backup” on the home screen now and then. Clearing the browser’s data deletes your projects.'],
  ] },
  { kicker: 'Home', title: 'Projects', text: 'The home screen lists all your projects.', items: [
    ['New project', 'Pick film or series and a starting template, such as three acts.'],
    ['Import', 'Opens a .json file exported from Beatroom.'],
    ['Demo', 'Creates a sample project to play with.'],
    ['List', 'Hover a project to rename, duplicate, export or delete it.'],
  ] },
  { kicker: 'Board', title: 'Create and move around', text: 'The board is infinite. The top bar creates things and the bottom bar controls zoom.', items: [
    ['Top bar', 'Scene, beat, sticky note, text heading, frame (act) and divider.'],
    ['Double-click', 'On empty space creates a new card. The N key does the same.'],
    ['Moving', 'Right-click or Space + drag pans. ⌘/Ctrl + wheel or pinch zooms. F fits everything.'],
    ['Selecting', 'Drag on empty space to box-select. Shift + click adds cards to the selection.'],
  ] },
  { kicker: 'Cards', title: 'Edit a scene', text: 'Double-click a card to open the panel on the right.', items: [
    ['Panel', 'Slug line (INT./EXT.), title, body, colour and tags.'],
    ['Colour', 'Each colour is a plot. Name them in the left sidebar.'],
    ['Function', 'Mark whether the scene is the inciting incident, midpoint, climax… This draws the Structure view.'],
    ['Arrows', 'Drag from the dots on a card’s edge to another card to connect them.'],
    ['Notes', 'Sticky notes are loose jottings: they don’t count as a plot or a scene.'],
  ] },
  { kicker: 'Acts', title: 'Frames', text: 'An act, a sequence or the teaser is a frame: a titled box. Whatever sits inside belongs to that block and keeps that order in the outline.', items: [
    ['Create', 'Use the Frame button in the top bar, or select cards and use “Act / frame › Create a frame around it”.'],
    ['Adding cards', 'Drag them inside, or pick the act in the panel’s “Act / block” field.'],
    ['Selection bar', 'With several cards selected: colour, align, function, act, move to another episode, duplicate and delete.'],
    ['Guides', 'Lines appear while dragging to align and space cards. Hold Alt (⌥) to move freely.'],
  ] },
  { kicker: 'Left sidebar', title: 'Views and filters', text: 'The left sidebar switches views and filters what you see on the board.', items: [
    ['Views', 'Board, Outline and Structure.'],
    ['Colours & plots', 'Name what each colour means. Click a swatch to highlight only those cards.'],
    ['Tags', 'Click a tag to filter by character, theme or anything else.'],
    ['Series', 'Seasons and episodes, each with its own board.'],
    ['Room', '⌘/Ctrl + \\ hides the sidebar. ⌘/Ctrl + . turns on focus mode.'],
  ] },
  { kicker: 'Outline & structure', title: 'Read the story', text: 'The other two views read the same board: nothing to copy across.', items: [
    ['Outline', 'Scenes in order, act by act. Drag to reorder. Export to TXT, Markdown or PDF.'],
    ['Import outline', 'In the Outline, paste text with # for each act and one line per scene.'],
    ['Structure', 'The tension curve comes from the functions you mark. Click a point to adjust its tension. Download as PNG or PDF.'],
  ] },
  { kicker: 'Shortcuts & iPad', title: 'Faster', text: 'Shortcuts are ignored while you type inside a card.', items: [
    ['iPad', 'One finger pans, pinch zooms, double-tap creates or edits. The box-select button lets you select with a finger.'],
    ['Shortcuts', '⌘/Ctrl + Z undoes, ⌘/Ctrl + D duplicates, Delete removes. The full list is under the keyboard button or the ? key.'],
    ['This guide', 'Reopen it with the book button, next to theme and language.'],
  ] },
]

/** First-run walkthrough; reopened from the book button in Prefs. */
export function Quickstart() {
  const t = useT()
  const steps = useStore((s) => s.lang) === 'es' ? ES : EN
  const [i, setI] = useState(0)
  const s = steps[i]
  const last = i === steps.length - 1
  const close = () => setGuide(false)
  const onKey = (e: React.KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'Escape') close()
    else if (e.key === 'ArrowRight' && !last) setI(i + 1)
    else if (e.key === 'ArrowLeft' && i) setI(i - 1)
  }
  return (
    <div className="modal-back">
      <div className="modal quickstart" role="dialog" aria-modal="true" aria-labelledby="qs-title" tabIndex={-1} ref={(el) => el?.focus()} onKeyDown={onKey}>
        <p className="eyebrow">{String(i + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')} · {s.kicker}</p>
        <h2 id="qs-title">{s.title}</h2>
        <p className="qs-lead">{s.text}</p>
        <dl className="qs-items">
          {s.items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <div className="qs-progress" aria-hidden>
          {steps.map((_, j) => <button key={j} className={j <= i ? 'on' : ''} tabIndex={-1} onClick={() => setI(j)} />)}
        </div>
        <div className="modal-foot qs-foot">
          {!last && <button className="btn ghost" onClick={close}>{t('guide.skip')}</button>}
          <span className="spacer" />
          {i > 0 && <button className="btn" onClick={() => setI(i - 1)}>{t('guide.prev')}</button>}
          <button className="btn primary" onClick={() => (last ? close() : setI(i + 1))}>{last ? t('guide.done') : t('guide.next')}</button>
        </div>
      </div>
    </div>
  )
}
