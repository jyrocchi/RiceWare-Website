# RiceWare.AI — Aha Card Transition V2 (HD + lanzamiento continuo)

## Tarea
Actualizar exclusivamente la transición de navegación Aha ya implementada. Mantener intactos el header, las páginas, las animaciones de fondo, los recursos originales y el sistema de navegación. Ajustar la animación para que dure ~1650 ms, no tenga rebote ni corrección secundaria y utilice una COPIA HD con nombres diferentes de los assets que ya usa otra animación.

## Carpetas y assets
Proyecto en Windows: `C:\Users\PC\Desktop\aqui todo\backtolife`.
Carpeta de assets web: `public/assets/aha-cards/`.

He preparado las siguientes cuatro imágenes HD (3072 × 4608 px) para esta transición, sin reemplazar originales:
- Inicio (A): `aha-transition-A-hd.webp` → `/assets/aha-cards/aha-transition-A-hd.webp`
- Nosotros (10): `aha-transition-10-hd.webp` → `/assets/aha-cards/aha-transition-10-hd.webp`
- Servicios (J): `aha-transition-J-hd.webp` → `/assets/aha-cards/aha-transition-J-hd.webp`
- Proyectos (K): `aha-transition-K-hd.webp` → `/assets/aha-cards/aha-transition-K-hd.webp`
- Contacto (reverso): conservar `/assets/aha-cards/aha-back.png` de momento. Si se requiere aislarlo también, crear una COPIA local `aha-transition-back.png` a partir de `aha-back.png` (no aumentar artificialmente su resolución sin el archivo original); modificar únicamente la referencia utilizada por la transición.

**No renombrar, mover, borrar ni sobrescribir** `aha-A.webp`, `aha-10.webp`, `aha-J.webp`, `aha-K.webp`, `aha-back.png`. Otra animación depende de estos archivos. No duplicar las cuatro cartas HD en otras rutas. En código, usar URLs relativas a `/assets/`, nunca rutas Windows como `src`.

Ejemplo de configuración (adaptar los nombres de propiedades y destinos a la arquitectura real):

```ts
export const ahaTransitionCards = {
  inicio: '/assets/aha-cards/aha-transition-A-hd.webp',
  nosotros: '/assets/aha-cards/aha-transition-10-hd.webp',
  servicios: '/assets/aha-cards/aha-transition-J-hd.webp',
  proyectos: '/assets/aha-cards/aha-transition-K-hd.webp',
  contacto: '/assets/aha-cards/aha-back.png',
} as const;
```

## Sitio y navegación
El navbar actual contiene `Inicio | Nosotros | Servicios | Proyectos | Contacto`. Las cuatro primeras son secciones de la página principal; Contacto es una segunda página. Detectar rutas, framework, componentes y IDs reales. Respetar acceso directo a URL, hash, indicador activo, Back/Forward, navegación desde Contacto y altura del header fijo. No crear un navbar de cartas.

## Nueva animación cinematográfica — 1650 ms
1. **0–750 ms — lanzamiento + realineación en UN solo movimiento:** carta entra desde encima del viewport, cerca de la opción pulsada, y cae hacia el centro. Inicia inclinada con rotaciones X/Y/Z y llega al punto final con X/Y/Z = 0. Desplazamiento y realineación deben ocurrir simultáneamente, calculando las coordenadas objetivo ANTES del movimiento. Sin overshoot.
2. **750–850 ms — micro pausa:** carta centrada, quieta y de frente durante ~100 ms, sin rebote ni reposicionamiento.
3. **850–1250 ms — zoom:** la carta se aproxima progresivamente a la cámara desde exactamente la posición/transformación final del lanzamiento. Zoom acelerado y suave, brillo escarlata creciente, mantener proporciones. No volver a definir x/y ni transform-origin al comenzar.
4. **1250–1430 ms — cobertura + navegación:** overlay rojo oscuro cubre por completo el viewport, especialmente áreas que la carta no cubra. Cambiar sección/página solo cuando el destino pueda revelarse sin saltos; dentro de la página, scroll instantáneo oculto y corregido por altura del header.
5. **1430–1650 ms — revelación:** desvanecer brillo y overlay; revelar destino y eliminar interacciones temporales. Si la página tarda en estar lista, mantener cobertura de forma segura en vez de revelar una pantalla intermedia.

La duración visual aproximada es 1650 ms en condiciones normales. Hacerla configurable; mantener el resplandor escarlata y la rotación 3D.

## Eliminar rebote / retroceso por completo
Inspeccionar el timeline actual y detectar el origen exacto del pequeño rebote al final de la caída. Revisar:
- ease `back`, `elastic`, `bounce` o springs con overshoot;
- dos tweens consecutivos que primero caen y luego corrigen x/y/rotación;
- cambios de `transform-origin`, `scale`, `translate`, `top/left` o unidades entre fases;
- CSS transitions que compiten con GSAP;
- renders de React que resetean transforms o cambios de layout;
- movimientos extra de centrado después de llegar al destino.

Unificar desplazamiento y corrección angular en el mismo tramo de timeline. Si se usa GSAP, preferir `power2.inOut` o equivalente sin overshoot en caída y `sine.inOut` en rotación; para zoom usar `power2.in`/`power3.in`. No usar tweens de corrección después de la caída. Mantener el mismo centro visual, origen de transformación y sistema de coordenadas al pasar al zoom. Coordinar todos los ejes con posiciones de timeline explícitas.

## Rendimiento y accesibilidad
- Precargar preferentemente solo la carta seleccionada antes de iniciar, para no descargar 4 imágenes HD innecesariamente al cargar el sitio; precache opcional en idle según el proyecto. Verificar archivos y errores de carga.
- Animar `transform` y `opacity`; evitar animar tamaño, top/left o filtros costosos a pantalla completa.
- Overlay global por encima de la UI, usando portal y layout persistente en SPA para sobrevivir a cambios de rutas.
- Evitar transiciones simultáneas / doble clic, resetear estados y liberar timeline al finalizar o fallar.
- Respetar `prefers-reduced-motion` con navegación inmediata o fade mínimo.
- Mantener enlaces reales, teclado, foco, historial, navegación directa, mobile y botón Atrás.
- Si el sitio hace recarga completa al ir a Contacto, no prometer continuidad del overlay sin coordinar la salida/entrada; adaptar según el router real.

## Pruebas de aceptación
1. Inicio → Nosotros → Servicios → Proyectos → Inicio: cada sección utiliza su imagen HD nueva y termina correctamente.
2. Principal → Contacto y Contacto → cualquiera de las secciones de Principal: sin pantalla en blanco ni scroll visible.
3. Al final de los primeros 750 ms, la carta está CENTRADA y ALINEADA, sin sobrepasar el centro ni regresar un píxel hacia atrás.
4. Del segundo 0.75 al 0.85, no hay movimiento de corrección.
5. El zoom comienza desde las mismas coordenadas/rotaciones, sin salto perceptible.
6. El navbar, el fondo animado, la medusa y los assets originales siguen intactos.
7. Mobile, teclado, reduced motion, doble clic y Back/Forward funcionan.
8. Ejecutar build, lint y pruebas que existan; reportar cualquier falla.

## Entrega
Implementar en el proyecto real, no solo proponer código. Al concluir, indicar archivos modificados, origen del rebote, cómo se eliminó, timings finales, rutas públicas HD cargadas y resultado de pruebas. No modificar otra animación ni borrar los assets antiguos.
