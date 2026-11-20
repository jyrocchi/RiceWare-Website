# RiceWare.AI

Sitio de soluciones web con IA, implementado con Next.js App Router, React, TypeScript y Tailwind CSS. Reproduce la dirección editorial negra/escarlata de las referencias incluidas. La medusa utiliza el video local suministrado por el usuario, integrado en el hero, la tarjeta flotante y contacto.

### Animación de medusa

`public/assets/medusa-roja.mp4` es una copia del video original `medusa_roja_animada_1080p_30fps.mp4` (1920×1080, 30 fps, 4 segundos, aproximadamente 790 KB). Se reproduce automáticamente en bucle, sin audio y en línea en móvil. El encuadre CSS mantiene el espacio vertical y la escala del diseño; la mezcla `screen` integra el fondo negro. La reproducción se detiene fuera de pantalla o al ocultar la pestaña, sin controles visibles.

Con `prefers-reduced-motion`, no se monta ni descarga el video: se muestra `medusa-roja-poster.webp`, un fotograma del mismo clip, también usado si falla la reproducción. La procedencia del fotograma está en `public/assets/medusa-roja-poster.origin.json`. El SVG inicial se conserva como recurso del proyecto.

### Fondo de cartas Aha

`src/app/layout.tsx` monta `AhaCardRainBackground` para todo el sitio. Usa Three.js y React Three Fiber en el navegador, con los cuatro anversos y el reverso originales de `public/assets/aha-cards/`. Con movimiento reducido, sin WebGL o si se pierde el contexto gráfico se muestra una composición estática.

En `src/components/background/aha-card-rain-config.ts` puedes ajustar:

- `desktopCount` / `mobileCount`: cantidad de cartas simultáneas (10 / 5).
- `minTravelSeconds` / `maxTravelSeconds`: tiempo de caída a través de la pantalla (12–24 s; un número mayor ralentiza la caída).
- `desktopScale` / `mobileScale`: tamaño de las cartas, y `rotationScale`: velocidad de giro.

### Precarga de la navegación Aha

El código de la transición V2 (Web Animations) está disponible con el header. Después del evento `load`, una cola ociosa prepara el reverso, solicita la otra ruta vía App Router y prepara las cartas ligeras. En escritorio con conexión y memoria suficientes, decodifica la HD de Servicios y descarga las demás en serie. El hover, el foco visible y el toque adelantan la carta correspondiente. La preparación no monta el overlay ni reproduce la animación.

Al activar un enlace, se usa una carta HD lista o su alternativa ligera. Si ninguna está lista, se esperan como máximo 110 ms y luego se navega directamente. En pantallas pequeñas, puntero táctil, memoria limitada o conexión lenta se usan las cartas ligeras originales; con movimiento reducido o activación por teclado la navegación es directa. El gestor mantiene como máximo una HD decodificada en su caché (15 s) y deja que la caché HTTP reutilice las descargas. Las HD y el reverso se sirven con `max-age=3600`, sin `immutable`.

Para repetir el benchmark de producción en PowerShell: `npm run build`, luego `$env:AHA_BENCHMARK='1'; npm test -- tests/aha-warmup.perf.spec.ts`. Registra LCP, Event Timing por interacción, tiempo hasta la primera oportunidad de render del overlay, descargas, decodificación, tareas largas y heap JS. El heap excluye texturas GPU y memoria nativa de imágenes; Event Timing de una prueba local no sustituye INP de campo.

## Ejecutar

Requisitos: Node.js 22 o superior y npm.

```sh
npm install
npm run dev
```

Abrir `http://localhost:3000`. Rutas principales: `/` y `/contacto`.

```sh
npm run build
npm start
```

Inter se sirve localmente desde `@fontsource-variable/inter`: no se solicita a Google Fonts durante la visita ni la compilación.

## Despliegue en Cloudflare

Producción: [riceware.site](https://riceware.site). El Worker `riceware-ai` usa OpenNext y Workers Builds para desplegar los cambios enviados a `main`.

Next.js genera [`/robots.txt`](https://riceware.site/robots.txt) y [`/sitemap.xml`](https://riceware.site/sitemap.xml) con el origen de `NEXT_PUBLIC_SITE_URL` (por defecto, `https://riceware.site`). Tras desplegar, verifica el dominio en [Google Search Console](https://search.google.com/search-console) y envía `sitemap.xml` en la sección **Sitemaps**.

En Cloudflare, usa la raíz del repositorio, `npm run cf:build` para compilar y `npm run cf:deploy` para publicar. Configura `NODE_VERSION=22` y `NEXT_PUBLIC_SITE_URL=https://riceware.site` como variables de compilación. El resultado de cada despliegue se puede consultar en **Workers & Pages → riceware-ai → Builds**.

## Implementado

- Inicio: hero editorial, medusa, tarjetas flotantes, beneficios, presentación, servicios desplegables, cuatro pasos de proceso, carrusel de proyectos realizados y concepto, y CTA.
- Contacto: tres pasos —proyecto, funcionalidades y contacto—, validación accesible, persistencia en `sessionStorage`, consentimiento, resumen editable, copia y descarga TXT.
- API `/api/leads`: validación Zod compartida, comprobación de origen, límite de tamaño, campo antispam y limitación de intentos. Guarda solicitudes en Supabase y envía el resumen por correo mediante Resend.
- SEO básico, favicon, fuentes locales, foco visible, navegación sticky, menú móvil y `prefers-reduced-motion`.

## Configuración de solicitudes y avisos

Usar `.env.example` como base para `.env.local`:

| Variable | Uso |
| --- | --- |
| `SUPABASE_URL` | URL HTTPS del proyecto Supabase. Solo se utiliza desde el servidor. |
| `SUPABASE_SECRET_KEY` | Secret API key de Supabase. Nunca usar un prefijo `NEXT_PUBLIC_` ni incluirla en código cliente. |
| `RESEND_API_KEY` | Clave de Resend con permiso de envío. Solo se utiliza desde el servidor. |
| `RESEND_FROM_EMAIL` | Remitente de un dominio verificado, por ejemplo `RiceWare.AI <contacto@riceware.site>`. |
| `LEADS_NOTIFICATION_EMAIL` | Dirección que recibe los avisos del formulario. Puede ser una cuenta de Gmail u otro proveedor. |
| `NEXT_PUBLIC_SITE_URL` | Origen público real, por ejemplo `https://tu-dominio.com`. Debe coincidir con el despliegue y se utiliza para validar el origen y los metadatos. |

La tabla `public.leads` se crea con `supabase/migrations/20261115000000_create_leads.sql`; RLS está activado y la tabla no permite acceso a roles públicos. La clave secreta solo se usa desde la ruta de servidor.

En **Supabase → Table Editor → leads**, comprueba que estén las columnas `id`, `created_at`, `source`, `requirements` (`jsonb`) y `notification_sent`. Si aún no existe la tabla, ejecuta la migración inicial en **SQL Editor**. Si ya existe con otro esquema, revisa sus columnas antes de migrar: `CREATE TABLE IF NOT EXISTS` no modifica una tabla existente. Las respuestas del formulario vigente se guardan en `requirements` sin agregar columnas ni reescribir solicitudes anteriores.

1. Agrega `riceware.site` (o un subdominio) en [Resend → Domains](https://resend.com/domains), publica los registros DNS que indique Resend y espera a que verifique el dominio remitente.
2. Crea una clave en [Resend → API Keys](https://resend.com/api-keys) con permiso de envío y, si está disponible, restríngela al dominio verificado.
3. Antes de desplegar, carga las variables de servidor (Supabase y Resend) en **Cloudflare → Workers & Pages → riceware-ai → Settings → Variables and Secrets**. Usa el tipo **Secret** para `SUPABASE_SECRET_KEY` y `RESEND_API_KEY`; los demás valores pueden ser variables de texto. `keep_vars` conserva las variables de texto del panel al desplegar con Wrangler. Para desarrollo local usa `.env.local`. No uses el prefijo `NEXT_PUBLIC_` para estas variables. El webhook y el token de Google Apps Script ya no se usan.
4. Envía una solicitud de prueba desde `/contacto`. El aviso se manda a `LEADS_NOTIFICATION_EMAIL`, y el campo `Reply-To` permite responder directamente al cliente. Para una prueba previa a la verificación del dominio puedes usar `onboarding@resend.dev` como remitente: el destinatario debe ser el correo de tu propia cuenta de Resend.

Sin todas las variables requeridas, el sitio muestra **Integración de envío pendiente** y permite exportar el resumen. No simula una solicitud enviada ni anuncia una IA conectada. Si el correo de aviso falla después de guardar la solicitud, el registro permanece en Supabase con `notification_sent = false`.

Cada registro guarda el origen y las respuestas de los tres pasos. `website` es el campo antispam y no se guarda:

```json
{
  "source": "RiceWare.AI",
  "requirements": {
    "projectType": "Aplicación web",
    "industry": "Educación",
    "objective": "Objetivo descrito por el visitante",
    "features": ["Reservas"],
    "otherFeatures": "",
    "activeUsers": "25",
    "name": "Nombre del visitante",
    "email": "persona@example.com",
    "company": "",
    "phone": "",
    "consent": true
  },
  "notification_sent": false
}
```

La API responde con éxito cuando el registro queda guardado. Un fallo de Supabase muestra un error y conserva el borrador; si Resend no acepta el aviso, el registro sigue disponible con `notification_sent` en `false`. El valor `true` indica que Resend aceptó el correo; la entrega final se consulta en su panel. El límite antispam en memoria es por instancia (5 intentos / 10 minutos); para un despliegue con varias réplicas se debe usar un limitador compartido o el gateway de la plataforma. El proxy de producción debe establecer `x-forwarded-for` de forma fiable.

Antes de habilitar el envío público, completar los datos reales del responsable y la política de privacidad en `src/components/footer.tsx`. La síntesis de requisitos con un modelo IA y las credenciales de su proveedor siguen siendo una integración externa por definir.

## Verificar

```sh
npm run build
npm run typecheck
npm test
```

Las pruebas Playwright arrancan y cierran una instancia de producción en el puerto 3100. Utilizan Chrome instalado (`channel: "chrome"`). Comprueban 360, 390, 768, 1024, 1440 y 1920 px; menú/teclado, movimiento reducido, formulario, recarga del borrador, resumen/edición/descarga, validación API y reglas automáticas WCAG AA con Axe. Ejecutarlas sin credenciales de Supabase ni Resend; los servicios externos se simulan en las pruebas de envío.

Capturas de revisión: `.impeccable/review/`. Las pruebas regeneran los estados de inicio, contacto y resumen. Los resultados automáticos de accesibilidad complementan la revisión visual y de teclado.

## Estructura

### Proyectos realizados y concepto

`ProjectCarousel` conserva el marco claro y la ficha de enfoque/servicios de la referencia. Incluye AgroCamp (verde), JyroCam (celeste) y RiceSpace (escarlata, identificado como concepto). Rota automáticamente cada 5 segundos; una barra pequeña muestra el tiempo hasta el siguiente proyecto. Solo el botón de pausa/reanudación detiene la barra; el puntero y el foco no la detienen. Se puede navegar con flechas, indicadores o teclas izquierda/derecha. `prefers-reduced-motion` desactiva la rotación automática.

- Contenido: `src/lib/projects.ts`.
- Componente: `src/components/project-carousel.tsx`, integrado por `ProjectShowcase`.
- Capturas: `public/assets/projects/agrocamp.webp` y `jyrocam.webp`, proporcionadas por el usuario y optimizadas sin recorte ni ampliación. Procedencia en sus archivos `.origin.json`.
- Las imágenes usan `next/image`, conservan proporciones, bordes redondeados y la perspectiva de la vista previa original.
- AgroCamp: gestión agrícola, aplicación web PWA, roles, registros y reportes con Supabase.
- JyroCam: captura y transmisión de video entre Android y Windows, grabación, ajustes de imagen, cámara virtual e integración NDI opcional.
- Pruebas específicas: `tests/project-carousel.spec.ts`. Capturas de revisión: `.impeccable/review/project-<proyecto>-<ancho>.png`.

### Stack tecnológico en dos filas

El componente reutilizable `LogoMarquee` aparece tras el hero y antes del statement centrado sobre RiceWare.AI. Muestra 62 tecnologías y familias de herramientas verificadas en los proyectos de `Desktop/aqui todo`, con 41 iconos de origen y nombres tipográficos para las que no tienen icono disponible. El detalle de la revisión está en `docs/technology-inventory.md`.

- Configuración: `src/lib/technologies.json` y `src/lib/brands.ts`.
- Recursos locales: `public/brands/`; procedencia y licencias en `SOURCES.json` y `LICENSES.txt`.
- Regenerar recursos: `node scripts/sync-brand-assets.mjs` (requiere red solo durante esta preparación, no al visitar el sitio).
- Dos pistas CSS lineales de sentidos opuestos; cada grupo se duplica automáticamente y las copias llevan `aria-hidden`.
- El ancho mínimo de cada grupo cubre una pantalla completa y los espaciados de unión coinciden con los internos; el reinicio no introduce un hueco.
- Duración automática según la cantidad de tecnologías para mantener una velocidad legible; `durations` permite sobreescribir cada fila. Los grupos extensos emplean ciclos más largos que la referencia de 25–40 segundos para grupos pequeños.
- Pausa del marquee solo al pasar sobre las filas de logos (no el título), en dispositivos compatibles; sin controles visibles de pausa.
- No usa dependencias de carrusel ni presenta las tecnologías como clientes.

- `src/app/`: rutas, layout, estilos globales y API.
- `src/components/`: cabecera, pie, hero, servicios, proceso, proyecto y asistente reutilizable.
- `src/lib/requirements.ts`: esquema, validaciones por paso y serialización del resumen.
- `src/lib/site.ts`: datos generales y moneda.
- `public/assets/`: los tres SVG suministrados, conservados.
- `PRODUCT.md` y `DESIGN.md`: contexto de producto y sistema visual implementado.
- `tests/site.spec.ts`: pruebas funcionales, responsive y de accesibilidad.

## Referencias y skills

`CONTEXTO_OPENCODE.md`, `design-tokens.json` y `referencias/` se conservan como fuentes del encargo. RiceWare.AI sustituye SCARLET.AI por la instrucción más reciente del usuario. El marco rojo exterior de las láminas no pertenece al sitio. No se reutilizan sus cifras, testimonios ni ubicaciones como afirmaciones comerciales; AgroCamp y JyroCam son los proyectos realizados que el usuario aportó al portfolio, y RiceSpace está identificado como concepto.

Skills locales: `.agents/skills/emil-design-eng`, `.agents/skills/design-taste-frontend`, `.opencode/skills/impeccable`. Se aplican sus criterios de acabado, interacción y revisión, preservando la composición explícita del usuario sobre recomendaciones genéricas de plantillas o paletas.
