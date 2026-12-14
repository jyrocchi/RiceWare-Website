# Tecnologías mostradas en RiceWare.AI

Inventario de las carpetas de proyectos de `Desktop/aqui todo`, basado en archivos actuales, no en credenciales ni contenido de documentos personales. Las versiones duplicadas y paquetes de la misma familia se consolidan. Se incluyen lenguajes, plataformas, dependencias directas y herramientas de desarrollo/pruebas; las dependencias transitivas internas de cada paquete no se presentan como tecnologías independientes.

## Fuentes verificadas

| Proyecto | Archivos consultados | Tecnologías y familias |
| --- | --- | --- |
| `AgroCamp` | `package.json`, `vite.config.js`, estructura `supabase/` | JavaScript, HTML/CSS, Vite, Tailwind CSS, HeroUI Styles, Supabase y SSR, PostgreSQL/SQL, PGlite, IndexedDB, idb-keyval, PWA/Workbox mediante vite-plugin-pwa, fflate, Sharp, Playwright, Node.js, npm, empaquetado para Cloudflare Pages. |
| `base` | `package.json`, `components.json`, `supabase/schema.sql` | React/React DOM, TypeScript, Vite, Tailwind CSS, Supabase, shadcn/ui, Radix UI, Lucide, Sonner, Class Variance Authority, clsx, Tailwind Merge, Tailwind CSS Animate, PostCSS y Autoprefixer. |
| `backtolife` | `package.json`, `src/app/page.tsx`, `src/components/`, `tests/` | Next.js App Router, React, TypeScript, Tailwind CSS, Zod, Inter Variable, Lucide, Node.js, npm, Playwright y Axe-core. |
| `Jyroremote` | `src/JyroRemote/JyroRemote.csproj`, `src/JyroRemote.Core/JyroRemote.Core.csproj`, `drivers/*/Driver.c`, `THIRD-PARTY.md` | C#, .NET 8, Windows Forms, C para controladores, FFmpeg, NAudio (Core/Wasapi) y Opus mediante Concentus. |
| `video app` / escritorio | `CamStreamDesktop/package.json`, `ndi-sender.js`, `virtual-cam/virtual-cam.h` y archivos C++ | Electron, electron-builder, Node.js, JavaScript, HTML/CSS, C++, DirectShow, FFmpeg, jpeg-js, Koffi e integración NDI opcional. NDI se rotula como opcional; el código comprueba su runtime instalado. |
| `video app` / Android | `CamStreamApp/build.gradle`, `CamStreamApp/app/build.gradle` | Android, Kotlin, Kotlin Coroutines, AndroidX (Core/AppCompat/Activity/Lifecycle/ConstraintLayout y pruebas), CameraX, Material Design, Gradle/Groovy, JVM/Java 17 como toolchain y JUnit. No se afirma que la aplicación esté escrita en Java. |
| `video app` / recursos | `CamStreamBranding/generate-icons.py` | Python y Pillow. |
| Proyectos con `.git/` | Directorios de proyecto | Git. |
| `diseño trae` | Estructuras `camara-android-pc/pages/`, `monitoreo-frutas/pages/` y hojas de estilo | Prototipos HTML/CSS; no añaden un framework confirmado al inventario. |
| `test random` | Listado del directorio | Contiene PDF, sin un proyecto de software adicional identificado en ese nivel. No se examinó el contenido de los documentos. |

## Configuración y recursos

- `src/lib/technologies.json`: lista editable de tecnologías agrupadas por web y nativo/herramientas.
- `scripts/sync-brand-assets.mjs`: descarga los iconos y genera nombres tipográficos para tecnologías sin icono disponible, sin inventar logotipos oficiales.
- `public/brands/catalog.json`: configuración de presentación utilizada por `src/lib/brands.ts`.
- `public/brands/SOURCES.json`: procedencia y SHA-256 de cada recurso local.
- Los iconos proceden de Devicon (MIT) o Simple Icons (CC0). Las marcas pertenecen a sus titulares. Los elementos tipográficos se identifican como tales en el archivo de procedencia.

La sección se presenta como stack de proyectos, nunca como una lista de clientes, socios o certificaciones. El inventario amplio utiliza ciclos más largos que los 25–40 segundos sugeridos para grupos pequeños: se conserva una velocidad suave y legible en lugar de acelerar al añadir tecnologías.
