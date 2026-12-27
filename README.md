# SheAndMe

Álbum virtual privado de fotos, videos y música construido con React, TypeScript, Vite y Tailwind CSS v4. Tiene **dos secciones protegidas por PIN** (`/album` y `/music`), sin página de inicio comercial, pensado primero para celular. Imita un álbum clásico: tapa de tela azul marino, hojas de cartulina negra, esquineros y cinta rojos, y textos con trazo de bolígrafo (`Reenie Beanie`; los controles usan `Karla`).

## Funcionalidades principales

- **Álbum virtual (`/album`):** una hoja por pantalla en celular y dos hojas abiertas desde 1024 px. La hoja gira siguiendo el dedo; también se pasa con los botones, las flechas del teclado o la cinta roja, que lleva directo a cualquier página. Al girar el dispositivo se conserva la página.
- **Crecimiento automático desde un solo JSON:** todos los enlaces de Cloudinary viven en `public/data/album.json`. Cada momento muestra hasta 4 fotos o videos por página; si agregas más, se reparte en páginas consecutivas. Las fotos se ven completas, sin recorte, sean verticales u horizontales.
- **Visor en pantalla completa:** `<dialog>` nativo con deslizamiento, flechas y cierre con `Escape`. Al reproducir un video se pausa la canción.
- **Música persistente (`/music`):** disco de vinilo, avance, silencio y dedicatoria. La canción sigue sonando mientras pasas páginas y se controla desde la barra de navegación (abajo en celular, arriba en pantallas grandes).
- **Seguridad frontend:** PIN validado con hash salado `PBKDF2-SHA-256` (`npm run hash-pin`), sesión firmada `HMAC-SHA-256` en `sessionStorage` con expiración por tiempo e inactividad, bloqueo progresivo contra fuerza bruta, protección contra redirecciones abiertas, validación de URLs (`/` o `https://`) y cabeceras HTTP de seguridad en `vercel.json` (CSP con `https://res.cloudinary.com`).

## Cómo agregar o cambiar fotos y videos

Edita únicamente `public/data/album.json`. El orden del arreglo `moments` define el orden de las páginas del álbum, y el orden de `items` define cómo se ubican las fotos/videos dentro de cada momento:

```json
{
  "id": "nuevo-recuerdo",
  "title": "Título del momento",
  "place": "Lugar (opcional)",
  "date": "Fecha (opcional)",
  "caption": "Nota escrita al pie de la página (opcional)",
  "items": [
    {
      "type": "image",
      "url": "https://res.cloudinary.com/TU_CLOUD_NAME/image/upload/v123/foto.jpg",
      "alt": "Descripción breve (opcional)"
    },
    {
      "type": "video",
      "url": "https://res.cloudinary.com/TU_CLOUD_NAME/video/upload/v123/video.mp4"
    }
  ]
}
```

La app optimiza automáticamente las URLs de Cloudinary (`f_auto,q_auto,c_limit,w_...`) y deriva la miniatura del primer fotograma (`so_0,f_jpg,q_auto`) para videos que no incluyan `posterUrl`.

> [!WARNING]
> **Privacidad de archivos en `public/`:** cualquier archivo dentro de `public/` (`public/data/album.json`, `public/assets/music/chachacha.mp3`) es servido como recurso estático por URL directa, aunque las rutas de React estén protegidas por PIN. En una SPA sin backend, el PIN protege la navegación de la aplicación, no el acceso directo al archivo estático.

## Instalación y ejecución local

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Genera el hash salado de tu PIN numérico:

   ```bash
   npm run hash-pin -- TU_PIN_NUMERICO
   ```

3. Crea `.env` a partir de `.env.example` y pega `VITE_ACCESS_CODE_HASH`, `VITE_ACCESS_CODE_SALT` y `VITE_ACCESS_CODE_LENGTH`:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

## Variables de entorno

| Variable | Valor en `.env.example` | Descripción |
|---|---|---|
| `VITE_ACCESS_CODE_HASH` | `REPLACE_WITH_OUTPUT_OF_NPM_RUN_HASH_PIN` | Hash hexadecimal PBKDF2-SHA-256 generado con `npm run hash-pin`. |
| `VITE_ACCESS_CODE_SALT` | `REPLACE_WITH_OUTPUT_OF_NPM_RUN_HASH_PIN` | Sal aleatoria asociada al hash. |
| `VITE_ACCESS_CODE_LENGTH` | `8` | Cantidad de dígitos del PIN. |
| `VITE_ACCESS_CODE` | *(comentada)* | Alternativa rápida solo para desarrollo local. |
| `VITE_AUTH_STORAGE_KEY` | `sheandme_authenticated` | Clave base en `sessionStorage` (`_throttle` en `localStorage`). |
| `VITE_SESSION_TTL_MINUTES` | `30` | Duración máxima absoluta de la sesión en minutos. |
| `VITE_SESSION_IDLE_MINUTES` | `15` | Tiempo máximo de inactividad en minutos. |
| `VITE_MAX_LOGIN_ATTEMPTS` | `5` | Intentos fallidos antes del bloqueo temporal. |
| `VITE_LOCKOUT_SECONDS` | `60` | Duración base del bloqueo en segundos (se duplica en bloqueos consecutivos). |
| `VITE_ALBUM_DATA_URL` | `/data/album.json` | Ruta relativa (`/`) o URL `https://` del JSON central del álbum. |
| `VITE_MUSIC_TRACK_URL` | `/assets/music/chachacha.mp3` | Ruta relativa (`/`) o URL `https://` del audio principal. |
| `VITE_MUSIC_TRACK_TITLE` | `Nuestra Canción` | Título mostrado en el reproductor. |
| `VITE_MUSIC_TRACK_SUBTITLE` | `La melodía de nuestro amor` | Subtítulo del reproductor. |
| `VITE_MUSIC_TRACK_DEDICATION` | `Esta es la canción que sonaba cuando nos estábamos conociendo...` | Dedicatoria en `/music`. |
| `VITE_APP_BRAND_NAME` | `Para Ti` | Nombre mostrado en la barra superior. |

## Arquitectura del proyecto

```text
public/
├── assets/music/                   # Pista de audio local
└── data/album.json                 # Fuente única de verdad con fotos/videos de Cloudinary
scripts/
└── hash-pin.mjs                    # Generador de hash/sal PBKDF2-SHA-256
src/
├── main.tsx                        # Composition Root
├── app/container.ts                # Ensambla adaptadores y casos de uso
├── domain/                         # Entidades puras (Album, CloudinaryMedia, AccessCode, AuthSession, LoginThrottle, NavigationSection)
├── application/                    # Puertos y casos de uso (LoadAlbum, AuthenticateWithCode, CheckAuthSession, TouchAuthSession, LogoutSession)
├── infrastructure/                 # Adaptadores (HttpAlbumRepository, CryptoAccessCodeValidator, SignedSessionRepository, StorageLoginThrottleRepository)
└── presentation/
    ├── features/auth/              # LoginPage, PinDisplay, NumericKeypad
    ├── features/shell/             # AlbumShell (audio persistente), AlbumNavbar
    ├── features/album/             # AlbumView, AlbumBook, AlbumLeaf, AlbumCover, AlbumPageSheet, AlbumPhotoFrame, AlbumLightbox, bookSteps, swipe
    ├── features/music/             # MusicView
    ├── hooks/                      # useAlbum, useAlbumBook, usePageTurnGesture, useMediaQuery, useAudioPlayer, useAuth
    ├── router/                     # AppRouter, ProtectedRoute, PublicOnlyRoute
    └── styles/index.css            # Tailwind v4 (@theme), tela, cartulina, libro y fotos impresas
```

## Scripts disponibles

| Comando | Acción |
|---|---|
| `npm run dev` | Levanta el servidor local de desarrollo. |
| `npm run build` | Compila la aplicación optimizada en `dist/`. |
| `npm run preview` | Sirve localmente la compilación de `dist/`. |
| `npm run lint` | Ejecuta ESLint. |
| `npm run typecheck` | Verifica tipos de TypeScript (`tsconfig.app.json` y `tsconfig.node.json`). |
| `npm test` | Ejecuta las pruebas unitarias y de seguridad con Vitest. |
| `npm run hash-pin -- <PIN>` | Genera las tres variables de hash para `.env` y Vercel. |
| `npm audit` | Verifica vulnerabilidades conocidas en dependencias. |

## Despliegue en Vercel

1. Genera las variables de hash con `npm run hash-pin -- TU_PIN_NUMERICO`.
2. En **Project Settings -> Environment Variables**, agrega las claves de `.env.example`.
3. Conserva `vercel.json`, que define los rewrites SPA (excluyendo `/assets/` y `/data/`) y la CSP con soporte para `https://res.cloudinary.com`.
4. Ejecuta el despliegue (o redeploy tras actualizar variables de entorno).
