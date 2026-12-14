# RiceWare.AI — Cursor Aura + Text Scramble

Prototipo de interacción inspirado en la idea de un aura alrededor del cursor, adaptado al estilo rojo escarlata y blanco de RiceWare.AI.

## Probar
Abrir `riceware-hover-con-aura.html` en un navegador de escritorio y mover el mouse por títulos, navegación y botones. Los controles de la barra permiten apagar el aura y alternar entre intensidad cinematográfica y sutil.

## Integración (React/Next.js)
Copiar `CursorAura.tsx` y `CursorAura.css` junto a `ScrambleHover.tsx` y `ScrambleHover.css` al proyecto. Instanciar **una sola** vez el aura dentro del layout raíz:

```tsx
import { CursorAura } from "./CursorAura";
import { ScrambleHover } from "./ScrambleHover";

export default function Home() {
  return (
    <>
      <CursorAura scopeSelector="main" />
      <main>
        <h1>
          <ScrambleHover base="white">Soluciones web</ScrambleHover>
          <ScrambleHover base="red">con IA, desde el</ScrambleHover>
        </h1>
      </main>
    </>
  );
}
```

La capa del aura usa `pointer-events: none`, no cubre clicks ni bloquea el texto. Usa `requestAnimationFrame` con interpolaciones separadas para anillo, resplandor y estela; cambia a blanco al pasar por `rw-scramble--red` y a rojo en los demás casos. Mantiene el cursor nativo. No se muestra con entradas táctiles ni en `prefers-reduced-motion: reduce`.

**Personalización**: en `CursorAura.css`, ajustar `width/height` de `.rw-cursor-aura__halo i`, `opacity` y colores, además de coeficientes `0.3 / 0.17 / 0.09` en `CursorAura.tsx` para la inercia. Evitar múltiples listeners al montar un solo componente.

**Nota**: el HTML es una maqueta autónoma de presentación; no altera el sitio público. La imagen de la medusa se solicita desde `https://usdkfm.party/assets/medusa-roja-poster.webp` cuando haya acceso a internet.
