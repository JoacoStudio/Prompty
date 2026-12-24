<div align="center">

<img src="docs/screenshots/cover.png" alt="Prompty — Tu biblioteca de prompts, local y privada" width="100%" />

# Prompty

**Tus prompts, ordenados y a un clic.** Una app de escritorio minimalista para escribir, organizar y copiar prompts sin salir del teclado.

[![Versión](https://img.shields.io/badge/versión-2.2.0-FF6200?style=flat-square&labelColor=0E0E0E)](https://github.com/JoacoStudio/Prompty/releases/tag/v2.2.0)
[![Plataformas](https://img.shields.io/badge/Linux%20·%20Windows-x64-FFFFFF?style=flat-square&labelColor=0E0E0E)](#-descargas)
[![100% local](https://img.shields.io/badge/100%25%20local-sin%20cuenta-4ADE80?style=flat-square&labelColor=0E0E0E)](#-por-qué-prompty)
[![Tauri 2](https://img.shields.io/badge/Tauri-2-FF6200?style=flat-square&labelColor=0E0E0E)](https://tauri.app)
[![React 19](https://img.shields.io/badge/React-19-5B9DFF?style=flat-square&labelColor=0E0E0E)](https://react.dev)

[Descargas](#-descargas) · [Capturas](#-capturas) · [Desarrollo](#-desarrollo) · [Sitio web](https://prompty-ar.vercel.app)

</div>

---

## ✨ Por qué Prompty

- **Local y privado.** Todo se guarda en tu equipo y funciona sin conexión: sin cuentas, sin nube y sin telemetría.
- **Editor pensado para prompts.** Panel oscuro a pantalla completa, título grande, etiquetas con `#`, numeración de líneas y modo enfoque para concentrarte.
- **Variables editables.** Escribí `{{variable}}` en el cuerpo y completá sus valores en la barra inferior, una variable por vez: `Enter` o `Tab` pasa a la siguiente y, al completar la última, `Enter` copia el prompt resuelto. Si pegás un prompt generado por una IA con `[TEMA]`, `<tono>` o `{tema}`, Prompty los detecta y te ofrece convertirlos a su formato.
- **Organización simple.** Carpetas con color y contador, búsqueda al instante, borradores, recientes y un panel de inicio con métricas en dot-matrix.
- **Copiar en un clic.** Copiá cualquier prompt al portapapeles y llevá un registro semanal de copias.
- **Se siente nativa.** Ventana propia sin bordes con barra de arrastre, semáforo, historial atrás/adelante, redimensionado y pantalla completa.
- **Hecha para durar.** Fuentes e iconos empaquetados, interfaz en español y tipografía JetBrains Mono de punta a punta.

## 📦 Descargas

La versión **2.2.0** está disponible para **Linux** y **Windows** (x64). Todos los binarios se publican en [Releases](https://github.com/JoacoStudio/Prompty/releases/tag/v2.2.0).

### Windows

[![Descargar instalador .exe](https://img.shields.io/badge/Descargar-.exe%20(recomendado)-FF6200?style=for-the-badge&logo=windows11&logoColor=white&labelColor=0E0E0E)](https://github.com/JoacoStudio/Prompty/releases/download/v2.2.0/prompty_2.2.0_x64-setup.exe)
[![Descargar paquete .msi](https://img.shields.io/badge/Descargar-.msi-1A1A1A?style=for-the-badge&logo=windows11&logoColor=white&labelColor=0E0E0E)](https://github.com/JoacoStudio/Prompty/releases/download/v2.2.0/prompty_2.2.0_x64_en-US.msi)

| Formato | Archivo | Ideal para |
| --- | --- | --- |
| **.exe** (recomendado) | `prompty_2.2.0_x64-setup.exe` | Instalación guiada con acceso directo en el menú Inicio |
| **.msi** | `prompty_2.2.0_x64_en-US.msi` | Despliegue en varios equipos o instalación silenciosa |

### Linux

[![Descargar .deb](https://img.shields.io/badge/Descargar-.deb%20(recomendado)-FF6200?style=for-the-badge&logo=linux&logoColor=white&labelColor=0E0E0E)](https://github.com/JoacoStudio/Prompty/releases/download/v2.2.0/prompty_2.2.0_amd64.deb)
[![Descargar AppImage](https://img.shields.io/badge/Descargar-AppImage-4ADE80?style=for-the-badge&logo=linux&logoColor=white&labelColor=0E0E0E)](https://github.com/JoacoStudio/Prompty/releases/download/v2.2.0/prompty_2.2.0_amd64.AppImage)
[![Descargar .rpm](https://img.shields.io/badge/Descargar-.rpm-5B9DFF?style=for-the-badge&logo=linux&logoColor=white&labelColor=0E0E0E)](https://github.com/JoacoStudio/Prompty/releases/download/v2.2.0/prompty-2.2.0-1.x86_64.rpm)

```bash
# Debian / Ubuntu (recomendado)
sudo apt install ./prompty_2.2.0_amd64.deb

# AppImage (portátil)
chmod +x prompty_2.2.0_amd64.AppImage && ./prompty_2.2.0_amd64.AppImage

# Fedora / openSUSE
sudo dnf install ./prompty-2.2.0-1.x86_64.rpm
```

> **macOS** está en preparación. Seguí el repositorio para enterarte cuando esté disponible.

## 🖼️ Capturas

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/inicio.png" alt="Vista de Inicio con métricas dot-matrix" /><br /><sub><b>Inicio</b> — métricas de prompts, carpetas y copias de la semana.</sub></td>
    <td width="50%"><img src="docs/screenshots/editor.png" alt="Editor de prompts con numeración de líneas" /><br /><sub><b>Editor</b> — título, etiquetas, numeración de líneas y estado de guardado.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/carpetas.png" alt="Vista de Carpetas" /><br /><sub><b>Carpetas</b> — organizá tus prompts por color y entrá a cada colección.</sub></td>
    <td width="50%"><img src="docs/screenshots/borradores.png" alt="Vista de Borradores" /><br /><sub><b>Borradores</b> — ideas a medio terminar, listas para retomar.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/editor-enfoque.png" alt="Modo enfoque sin sidebar" /><br /><sub><b>Modo enfoque</b> — ocultá la barra lateral y quedate solo con el texto.</sub></td>
    <td width="50%"><img src="docs/screenshots/ajustes.png" alt="Vista de Ajustes" /><br /><sub><b>Ajustes</b> — datos locales, métricas y restauración del espacio.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/variables.png" alt="Variables en el editor de Prompty" /><br /><sub><b>Variables</b> — completá cada <code>{{variable}}</code> desde la barra inferior, mirá la vista previa y copiá el prompt resuelto.</sub></td>
  </tr>
</table>

## 🧩 Cómo se usa

1. **Creá un prompt** con `Nuevo prompt` y escribí un título claro.
2. **Etiquetá** con `#` (Enter o coma para agregar) y elegí una **carpeta** desde la barra del editor.
3. **Sumá variables** con `{{variable}}` dentro del cuerpo. La barra de completado aparece al pie del editor: se completa una variable por vez (`Enter`/`Tab` avanza, `Shift+Tab` vuelve, los puntos permiten saltar), con vista previa y copia de la plantilla sin resolver. Al completar la última con `Enter`, el prompt resuelto se copia.
4. **Pegá prompts de una IA**: si traen `[TEMA]`, `<tono>`, `{audiencia}` o `[INSERT TOPIC HERE]`, Prompty te muestra el antes/después y los convierte con un clic. También podés ejecutar la detección manual desde el botón de destellos.
5. **Copiá** con el botón `Copiar` (o `Enter` en la última variable): se copia el prompt con las variables aplicadas. Si falta completar alguna, el foco salta a la primera pendiente en la barra. En los borradores, copiar un prompt con variables sin completar abre el editor para terminarlo.
6. **Guardá o dejalo como borrador** con el chip de estado; el autoguardado es inmediato y local.
7. **Encontralo** desde el buscador, la sección `Recientes` o `Carpetas`.

## 🛠️ Desarrollo

### Requisitos

- [Node.js](https://nodejs.org) 20 o superior
- [Rust](https://rustup.rs) estable
- Dependencias de sistema de [Tauri](https://tauri.app/start/prerequisites/) (en Linux: `webkit2gtk-4.1`, `libayatana-appindicator3`, `librsvg2`, `patchelf`)

### Puesta en marcha

```bash
npm install
npm run tauri dev      # app de escritorio en modo desarrollo

npm run dev            # solo la interfaz web en http://localhost:1420
npm run build          # chequeo de tipos + build de producción
npm test               # pruebas unitarias (Vitest)
npm run tauri build    # genera los instaladores para tu sistema
```

### Estructura

```text
.
├── src/
│   ├── App.tsx                 # UI, estado y lógica de la app
│   ├── App.css                 # Tailwind v4, fuentes y animaciones
│   ├── lib/
│   │   ├── variables.ts        # Variables {{...}}, detección y render
│   │   └── variables.test.ts   # Pruebas (Vitest)
│   └── components/
│       ├── AppIcon.tsx         # Iconos Majesticons empaquetados (offline)
│       ├── DotMatrix.tsx       # Widgets dot-matrix del inicio
│       ├── VariablesBar.tsx    # Barra de completado paso a paso
│       ├── InlineVariables.tsx.disabled  # Modelo de relleno en línea (opción A, no compila)
│       ├── ConvertVariablesDialog.tsx
│       └── TemplatePreview.tsx
├── src-tauri/                  # Backend y configuración de Tauri 2
├── docs/screenshots/           # Capturas usadas en este README
└── .github/workflows/release.yml
```

### Releases automáticas

El workflow [`release.yml`](.github/workflows/release.yml) se dispara al pushear un tag `v*` y compila en paralelo en `ubuntu-22.04` y `windows-latest` con `tauri-action`:

```bash
git tag -a v2.2.0 -m "Prompty v2.2.0"
git push origin v2.2.0
```

Los instaladores (`.deb`, `.rpm`, `.AppImage`, `.exe` y `.msi`) se adjuntan solos a la GitHub Release.

## 🎨 Stack

| Capa | Tecnología |
| --- | --- |
| Escritorio | Tauri 2 (Rust) |
| Interfaz | React 19 + TypeScript + Vite |
| Estilos | Tailwind CSS v4 |
| Tipografía | JetBrains Mono |
| Iconos | Majesticons (empaquetados en el bundle) |

## 🌐 Sitio web

La landing oficial vive en **[prompty-ar.vercel.app](https://prompty-ar.vercel.app)**, con descargas que detectan tu sistema operativo.

---

<div align="center">
<sub>Hecho con cariño en Argentina · Prompty v2.2.0</sub>
</div>
