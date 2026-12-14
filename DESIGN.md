---
name: RiceWare.AI
description: Editorial oscuro, medusa bioluminiscente pequeña e iluminación escarlata.
colors:
  background: "#050506"
  surface: "#191819"
  surface-raised: "#242224"
  text: "#f5f4f3"
  muted: "#b5adb0"
  scarlet: "#ff3b32"
  scarlet-button: "#d92a22"
  motion-scarlet: "#ff3048"
  motion-white: "#f5f5f5"
  motion-control-surface: "#29090e"
  border: "#3b2a2d"
  marquee-glow: "#370a0e20"
  marquee-label: "#dedbdb"
  project-green: "#80dba2"
  project-green-glow: "#0a4b2b"
  project-sky: "#85d7fb"
  project-sky-glow: "#0a405b"
typography:
  display:
    fontFamily: "Inter Variable, sans-serif"
    fontWeight: 350
    lineHeight: 1.015
    letterSpacing: "-0.063em"
  body:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "15px"
    fontWeight: 400
  marquee-title:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "clamp(25px, 2.3vw, 34px)"
    fontWeight: 350
    lineHeight: 1.2
  marquee-label:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "19px"
    fontWeight: 450
  small:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "11px"
  micro:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "10px"
rounded:
  card: "20px"
  pill: "100px"
components:
  button-primary:
    backgroundColor: "{colors.scarlet-button}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    height: "46px"
    padding: "13px 22px"
---

# Sistema visual de RiceWare.AI

## Overview

Dirección vinculante: las dos láminas en `referencias/` y el contexto del proyecto. Página editorial de agencia, con amplios espacios negros y una medusa pequeña como objeto luminoso. La estructura se adapta a la pantalla conservando la jerarquía, no sustituyéndola por una landing genérica. La captura es una referencia; todo el texto del sitio y sus controles son HTML.

## Colors

Negro casi absoluto como campo principal; carbón para el bento y las tarjetas de presentación. Escarlata para palabras clave, estado activo, foco y acciones. Las tarjetas flotantes incorporan contornos vino y degradados discretos. El rojo de botones y navegación es más oscuro que el acento para dar contraste al texto pequeño.

## Typography

Inter Variable autocontenida en el proyecto. Los titulares tienen peso 350, tracking cerrado y saltos explícitos. El hero de escritorio usa `clamp(54px, 5.45vw, 81px)`; el móvil `clamp(39px, 10.5vw, 64px)`. Los títulos de sección comparten ritmo y contraste blanco/gris; el rojo nunca se usa como un degradado dentro del texto.

## Layout

Contenedor máximo de 1328px con gutters entre 24 y 64px; 22px en móvil. Cabecera de 94px en escritorio. Hero asimétrico: texto izquierdo, medusa central de 338px de caja transparente (cabeza aproximada de 190px), dos tarjetas derechas de 240px y tres beneficios bajo el texto. Statement posterior alineado a la derecha.

A 1000–1199px se compactan las zonas. Por debajo de 1000px, las tarjetas laterales pasan a una franja inferior. Por debajo de 700px, se apilan titular, acciones, medusa, beneficios y tarjetas. La altura crece con el contenido, evitando superposición. Servicios mantiene su asimetría; el proceso usa cuatro columnas, dos en móvil. Contacto pasa de dos columnas a una por debajo de 1000px.

## Elevation & Depth

Contornos finos, gradientes de carbón/vino y sombras suaves dan profundidad. El halo escarlata se concentra en medusa y CTA. La trama local tiene opacidad 0.075 y máscara de desvanecimiento. No hay borde exterior rojo ni WebGL. El video de medusa tiene fondo negro integrado mediante mezcla `screen`.

## Shapes

Navegación y botones en cápsula. Tarjetas de 14–25px de radio según escala. Controles del formulario con 10–12px y contornos vino; fondo oscuro y etiquetas visibles. Proyecto destacado dentro de marco claro de 5px y ficha inferior clara, siguiendo el lenguaje de la referencia.

## Components

- `SiteHeader`: barra de ancho completo `position: sticky` en el borde superior durante el scroll, enlaces primarios, ruta activa y menú móvil que cierra con Escape y devuelve foco al control. Las anclas reservan el alto de la cabecera.
- `HeroJellyfish` / `JellyfishVideo`: MP4 local del usuario, decorativo y sin audio, en bucle. El encuadre vertical orienta la medusa diagonal del video dentro del espacio existente. Un fotograma WebP del clip actúa como respaldo y como presentación con movimiento reducido; en este último caso no se descarga el MP4. Sin control visible; pausa fuera de pantalla y en pestañas ocultas.
- `FloatingInfoCard` / `BenefitCard`: ventajas sin cifras ficticias; títulos ajustados para no recortarse en móvil.
- `ServicesBento`: acordeón real de cuatro servicios; botones con `aria-expanded`, paneles asociados y chips del servicio activo.
- `RequirementsWizard`: tres pasos —proyecto, funcionalidades y contacto— y vista de resumen. Preguntas basadas en reglas, errores asociados y foco en el primer error. Persistencia en sesión, consentimiento, edición y exportación.
- `ProjectShowcase` / `ProjectCarousel`: carrusel manual y automático con AgroCamp y JyroCam como proyectos realizados, seguido del concepto RiceSpace. Rota cada 5 segundos y una barra fina muestra el progreso hacia el siguiente proyecto. La pausa accesible detiene y reanuda; hover y foco también suspenden el temporizador, y movimiento reducido desactiva la rotación. Mantiene marco claro, perspectiva, ficha inferior y contornos finos. AgroCamp usa iluminación verde; JyroCam, celeste; RiceSpace conserva el escarlata. Las capturas reales tienen radio de 12px, proporción intacta y ajuste `contain`. Flechas, indicadores y teclado cambian las diapositivas; el estado se anuncia con una región viva discreta.
- `LogoMarquee`: sección de ancho completo después del hero y antes del statement centrado, con dos filas de tecnologías verificadas. Iconos y nombres en gris, sin cajas individuales, máscara lateral y pistas lineales en sentidos opuestos. Grupos duplicados decorativos; solo el bloque de filas de logos pausa al hover cuando es compatible, no el título ni la descripción; sin controles visibles. La duración depende del inventario para conservar una velocidad suave; con movimiento reducido se muestran todas las tecnologías en una grilla estática.
- `ActionLink`: dos variantes de cápsula con flecha; feedback de presión y hover restringido a dispositivos de puntero fino.

Entrada del H1 por líneas, desplazamiento de 14px y escalonado de 110ms. La medusa se anima con el video proporcionado y las tarjetas responden al hover. `prefers-reduced-motion` sustituye el video por su fotograma y desactiva la entrada y los desplazamientos. Foco visible y selección tematizados.

- `ScrambleHover` y `GlobalTextScramble`: el mouse mezcla la letra bajo el cursor y hasta cuatro letras o números a cada lado en la misma línea del tramo de texto. La secuencia reconstruye el original de izquierda a derecha en unos 320 ms y conserva el acento hasta que sale del carácter. Los espacios y la puntuación no se sustituyen. El asistente de contacto completo queda excluido con `data-scramble-exclude`. El texto conserva su color heredado en reposo; el estado activo usa escarlata (`#FF3048`), blanco (`#F5F5F5`) o escarlata oscuro (`#B71734`) sobre superficies claras. Los controles conservan el feedback con foco de teclado; con movimiento reducido solo cambia el color.
- `CursorAura`: una única instancia decorativa para mouse en el layout. Anillo de 56 px, halo de 224 px y estela de 136 px con seguimiento independiente. Los textos de base roja invierten el aura a blanco. Se oculta con movimiento reducido, colores forzados, transición de navegación o diálogo modal.

## Do's and Don'ts

- Mantener negro amplio, escalas editoriales y medusa pequeña entre texto y tarjetas.
- Usar los assets locales; no usar una captura de la página como implementación.
- Conservar etiquetas originales solo cuando aporten información o pertenezcan al encargo; evitar nuevas etiquetas decorativas sobre cada titular.
- No reemplazar la medusa por pulpo, robot o esfera ni tapar el H1.
- No inventar cifras, clientes, casos, enlaces sociales ni confirmaciones de envío.
- No anunciar IA activa: el flujo actual es un cuestionario basado en reglas.
- Verificar capturas y recortes internos además de la ausencia de scroll horizontal.
