# Beat Room

Pizarra digital para estructurar películas y series como en una *writers' room*: tarjetas de escena sobre un lienzo infinito, tramas por colores, temporadas y episodios, y una escaleta que comparte los mismos datos que la pizarra.

Funciona entera en el navegador. No hay cuentas, servidores ni base de datos remota: los proyectos se guardan en IndexedDB, en tu equipo.

## Qué hace

**Guía rápida.** La primera vez que se abre la app aparece una guía de ocho pantallas que explica cada parte. Se vuelve a abrir con el botón del libro, junto al tema y el idioma.

**Proyectos.** Crear, abrir, renombrar, duplicar, eliminar, importar y exportar (JSON). Lista de recientes. «Copia de seguridad» descarga todos los proyectos en un solo archivo, que se puede volver a importar. Al importar nunca se sobrescribe nada: si el id ya existe, entra como copia.

**Dos formatos.**
- *Largometraje*: una pizarra infinita que organizas como quieras (actos, secuencias, bloques… con contenedores).
- *Serie*: temporadas y episodios (añadir, renombrar con doble clic, reordenar, eliminar). Cada episodio tiene su pizarra. La pizarra de temporada muestra una columna por episodio con sus tarjetas, en orden narrativo: arrastrar una tarjeta a otra columna la mueve a ese episodio (es la misma tarjeta, no una copia). También se puede mover o copiar una selección a cualquier episodio desde la barra de herramientas o desde el panel de edición.

**Pizarra.** Desplazamiento y zoom sin límites (ratón, trackpad, pellizco), selección por área, mover grupos, copiar/pegar/duplicar, deshacer/rehacer (200 pasos), alinear y distribuir, ajuste a cuadrícula, encuadrar todo, minimapa. Doble clic en vacío crea una escena.

**Elementos.** Escenas (nº opcional, encabezado tipo `INT. DESPACHO – DÍA`, título, contenido sin límite, color, etiquetas), beats, notas adhesivas, encabezados de texto, contenedores, separadores y flechas entre elementos (arrastra desde los puntos que aparecen al pasar el ratón). Al mover un contenedor se mueve lo que tiene dentro (todo elemento cuyo centro esté dentro del marco).

**Actos y bloques.** Un acto, una secuencia o el teaser es un contenedor con título. Se crea con el botón «Contenedor» de la barra, o seleccionando tarjetas y usando «Acto / contenedor › Crear contenedor alrededor». Una tarjeta pertenece al acto en cuyo recuadro está. Para mandarla a otro, arrástrala dentro, usa el campo «Acto / bloque» del panel o, con varias seleccionadas, «Acto / contenedor › Mover a…»: se colocan en el primer hueco libre (el contenedor crece si hace falta) y pasan al final de ese acto en la escaleta.

**Guías inteligentes.** Al arrastrar, la tarjeta (o la selección) se ajusta a los bordes y centros de los demás elementos y al mismo espaciado que ya hay entre ellos, con líneas guía rosas, como en Illustrator o Figma. Mantén Alt (⌥) para moverla libremente.

**Notas.** Las notas adhesivas son apuntes: su color es solo visual, no cuentan en la leyenda de tramas y se atenúan al filtrar por color o etiqueta.

**Tres vistas de tarjeta.** Compacta (encabezado y título), desplegada (con contenido) y edición en un panel lateral amplio. Desplegar/contraer una o todas.

**Colores y tramas.** Leyenda editable (por defecto: Trama A, B, C, romántica, arco de personaje, pendiente). Pulsar una muestra de color o una etiqueta resalta esas tarjetas y atenúa el resto, sin quitarlas.

**Plantillas opcionales.** Tres actos, cinco actos, escaleta por secuencias, temporada por episodios, y episodios con tramas horizontales. También se puede empezar en blanco.

**Escaleta.** Lista en orden narrativo con el contenido completo. Se reordena arrastrando (también entre episodios en la vista de temporada). El orden se guarda explícitamente en cada tarjeta; «Ordenar según la pizarra» lo recalcula a partir de la posición (por filas o por columnas). «Numerar escenas» escribe los números según ese orden. Exporta a TXT, Markdown y PDF (el PDF usa el diálogo de impresión del navegador: «Guardar como PDF»).

**Estructura.** Mapa de la tensión dramática en orden narrativo. Cada escena o beat puede llevar una función dramática, aparte de sus etiquetas: se marca en el panel lateral o, para varias tarjetas a la vez, con el botón de la bandera en la barra de selección de la pizarra. En película: detonante, primer punto de giro, punto de giro, revelación, punto medio, crisis, segundo punto de giro, clímax y resolución. En series (piloto o episodio): teaser, detonante, final de acto, punto de giro, revelación, punto medio, clímax, cliffhanger y tag. La función aparece como distintivo en la tarjeta y en la escaleta, y la vista Estructura muestra qué funciones clave faltan por marcar. La curva se genera sola: los puntos marcados son picos que van subiendo a lo largo de la historia (la crisis es un valle, el teaser engancha arriba, el cliffhanger cierra en alto), el clímax es el máximo, y entre picos la tensión baja y vuelve a crecer. Si un tramo no te convence, fija a mano la tensión de esa tarjeta (0-10). Debajo del eje aparecen los actos (los contenedores donde están las tarjetas) o, en la pizarra de una temporada, los episodios. Pulsando un punto se edita la escena. Se exporta a PNG y a PDF.

**Importar una escaleta en texto.** En la vista Escaleta, «Importar escaleta» acepta texto pegado o un archivo `.txt`/`.md` y crea las tarjetas en el mismo orden, a la derecha de lo que ya haya. Los títulos con `#` (actos, secuencias) se convierten en contenedores; en la pizarra de una temporada, cada `#` se convierte en un episodio nuevo. Entiende escenas con encabezado `INT./EXT.`, numeradas («12.», «Escena 12:»), beats (`◆ Nombre`), líneas `Etiquetas: a, b` y también las exportaciones TXT y MD de la propia app. Si no reconoce ninguna escena, toma cada párrafo como una. El botón «Copiar instrucciones para ChatGPT» copia un texto que puedes pegar en ChatGPT junto a tu escaleta: lo que te devuelva se pega directamente aquí.

Formato:

```
# Acto 1
## 1. INT. CASA DE ANA – NOCHE — La llegada
Ana entra empapada. Nadie la mira.
Etiquetas: Ana, trama A

◆ Detonante
```

**Interfaz.** Español e inglés, modo claro/oscuro/sistema, barra lateral plegable, modo concentración que oculta toda la interfaz.

**Demo.** La primera vez se crea «El faro de las once (demo)», un proyecto ficticio. Se puede borrar sin afectar a nada; el botón «Proyecto de demostración» crea otro cuando quieras.

## Atajos

| Atajo | Acción |
|---|---|
| ⌘/Ctrl + Z · ⌘/Ctrl + ⇧ + Z (o Ctrl + Y) | Deshacer · rehacer |
| ⌘/Ctrl + C · V · X | Copiar · pegar (en la posición del ratón) · cortar |
| ⌘/Ctrl + D | Duplicar |
| ⌘/Ctrl + A | Seleccionar todo |
| Supr / ⌫ | Eliminar selección |
| Arrastrar con el botón derecho, Espacio + arrastrar, botón central | Desplazar la pizarra |
| Alt (⌥) mientras arrastras | Mover sin guías inteligentes |
| iPad: un dedo / pellizcar / doble toque | Desplazar / zoom / crear o editar tarjeta. El botón «Seleccionar por área» activa la selección con el dedo |
| Rueda / dos dedos | Desplazar · con ⌘/Ctrl o pellizco: zoom |
| Arrastrar en vacío · ⇧/⌘ + clic | Selección por área · añadir a la selección |
| N | Nueva escena |
| F | Encuadrar todo |
| Esc | Cerrar panel / quitar selección |
| ⌘/Ctrl + . | Modo concentración |
| ⌘/Ctrl + \ | Mostrar/ocultar barra lateral |
| ? | Lista de atajos |

Los atajos no actúan mientras escribes en un campo.

## Ejecutar en local

Requiere Node 20.19 o superior (probado con Node 24).

```bash
npm install
```

```bash
npm run dev
```

Abre la URL que muestra la terminal (normalmente http://localhost:5173).

Otros comandos:

```bash
npm test
```

```bash
npm run build
```

```bash
npm run preview
```

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube este proyecto a la rama `main`.
2. En el repositorio: *Settings → Pages → Build and deployment → Source:* **GitHub Actions**.
3. Cada `push` a `main` ejecuta `.github/workflows/deploy.yml`: instala, pasa los tests, compila y publica `dist/`.

La app queda en `https://<usuario>.github.io/<repositorio>/`. No hay que configurar la subruta: la build usa rutas relativas (`base: './'` en `vite.config.ts`) y la navegación va por `#`, así que funciona con cualquier nombre de repositorio y al recargar.

## Datos y privacidad

- Todo se guarda en IndexedDB del navegador (base `beatroom`), con autoguardado medio segundo después de cada cambio y al cerrar la pestaña. El indicador de la esquina inferior muestra «Guardando…», «Guardado» o «Error al guardar».
- Los datos son de cada navegador y cada dirección: lo que hagas en `localhost` no aparece en la versión publicada, y borrar los datos del sitio en el navegador borra los proyectos. **Haz copias de seguridad.**
- La app no hace ninguna petición de red con tus contenidos. No hay analítica ni fuentes externas (Archivo y Kalam van incluidas en la build).
- La versión publicada lleva una Content-Security-Policy (`vite.config.ts`) que impide cargar o enviar nada a otro dominio, y `referrer: no-referrer` para los enlaces externos.
- Al primer clic, la app pide al navegador almacenamiento persistente (`navigator.storage.persist()`), para que no borre los proyectos si se queda sin espacio.
- El aviso legal y de privacidad está en el pie de la portada (`src/Legal.tsx`).
- El `.gitignore` excluye `*.beatroom.json` y `beatroom-backup-*.json` para que tus exportaciones no acaben en el repositorio por accidente.

### Formato de archivo

```json
{ "kind": "beatroom-project", "schema": 1, "project": { … } }
{ "kind": "beatroom-backup",  "schema": 1, "projects": [ … ] }
```

Al importar se valida la estructura, se limpian valores desconocidos (colores, tipos) y se descartan flechas que apunten a tarjetas inexistentes. Un archivo con `schema` mayor que el de la app se rechaza con un aviso. Para cambiar el esquema en el futuro: subir `SCHEMA` en `src/types.ts` y añadir el paso en `migrate()` de `src/db.ts`.

## Arquitectura

React 19 + TypeScript + Vite. Sin router ni backend.

| Archivo | Qué contiene |
|---|---|
| `src/types.ts` | Modelo de datos (proyecto, elementos, flechas, temporadas) |
| `src/model.ts` | Funciones puras: crear, mover, copiar, ordenar, plantillas, demo |
| `src/store.ts` | Estado (Zustand), historial de deshacer y autoguardado |
| `src/db.ts` | IndexedDB (Dexie), validación, importación y exportación |
| `src/Board.tsx`, `src/nodes.tsx` | Pizarra (React Flow) y tipos de tarjeta |
| `src/Outline.tsx`, `src/exporters.ts` | Escaleta y exportación TXT/MD |
| `src/Structure.tsx`, `src/tension.ts` | Mapa de estructura y cálculo de la curva de tensión |
| `src/outlineParser.ts`, `src/ImportOutline.tsx` | Importar una escaleta en texto |
| `src/Panel.tsx`, `src/Sidebar.tsx`, `src/Editor.tsx`, `src/Home.tsx` | Interfaz |
| `src/i18n.ts` | Textos en español e inglés (incluida la demo) |

Cada elemento guarda su pizarra (`board`), posición, tamaño y, si es escena o beat, su `order` narrativo. La pizarra de temporada no guarda copias: dibuja las tarjetas de los episodios a partir de esos mismos datos. El historial de deshacer guarda referencias a estados inmutables, así que no copia el proyecto en cada paso.

## Librerías

Todas con licencia MIT o Apache-2.0, sin servicios de pago:
[React Flow / @xyflow/react](https://reactflow.dev) (lienzo; el pequeño enlace «React Flow» de la esquina se mantiene, como pide el proyecto a quien no usa su versión Pro), [Zustand](https://github.com/pmndrs/zustand), [Dexie](https://dexie.org), [Lucide](https://lucide.dev), y Vite/Vitest para desarrollo. Los estilos son CSS propio, sin Tailwind ni biblioteca de componentes.

## Pruebas hechas

- Tests unitarios (`npm test`): orden desde la distribución visual, mover tarjetas entre episodios sin duplicar, copias con flechas, validación y rechazo de archivos.
- En navegador: proyecto de 220 tarjetas y serie de 2 temporadas × 6 episodios × 10 tarjetas importados como copia de seguridad; arrastre de las 220 tarjetas a la vez a ~60 fps; deshacer; guardado y restauración tras recargar al instante; mover tarjetas entre columnas de temporada; reordenar y exportar la escaleta; plantillas; build de producción servida desde una subruta.

## Límites conocidos

- Sin sincronización ni colaboración en tiempo real (por diseño: todo es local).
- El PDF sale del diálogo de impresión del navegador.
- Las flechas no llevan texto.
- Un contenedor arrastra lo que tiene dentro al moverlo; no hay pertenencia fija, así que si sacas una tarjeta del marco, deja de moverse con él.

## Licencia

MIT. Ver [LICENSE](LICENSE). © 2026 Jess Aran · [jessaran.com](https://jessaran.com)
