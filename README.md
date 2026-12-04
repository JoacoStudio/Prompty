# Prompty

**A local-first prompt library for desktop.** Write, organize, copy and reuse prompts without an account or a backend.

[![CI](https://github.com/JoacoStudio/Prompty/actions/workflows/ci.yml/badge.svg)](https://github.com/JoacoStudio/Prompty/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/JoacoStudio/Prompty?display_name=tag)](https://github.com/JoacoStudio/Prompty/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-24C8DB)](https://tauri.app)

![Prompty screenshot](docs/screenshot.png)

## Download

Windows installers are published in [Releases](https://github.com/JoacoStudio/Prompty/releases/latest):

- **NSIS installer** — `Prompty_1.0.0_x64-setup.exe`
- **MSI installer** — `Prompty_1.0.0_x64_en-US.msi`

The installer is currently unsigned, so Windows SmartScreen may show a warning.
Verify the SHA-256 checksums attached to each release before installing.

## Features

- Prompt library with full CRUD: create, edit, copy and delete prompts.
- Projects to group prompts, with a project filter in the prompt list.
- Tags with overflow (`+N`) that expand on click.
- Search across titles, content, projects and tags.
- Clean, neutral first run; example prompts can be loaded from Settings.
- JSON backup export/import with a confirmation before replacing data.
- Keyboard shortcuts: `Ctrl+N` new prompt, `Ctrl+Enter` save, `Esc` close dialogs.
- Frameless desktop window with working close, minimize and maximize controls.
- Live clock and time-based greeting.
- All data stored locally. No account, no telemetry, no network requests.

## Privacy and data

Prompts, projects and the display name are stored under the `prompty:v1` key in
the app's WebView `localStorage`. Nothing is sent to a server. Use **Settings →
Export backup** to keep a JSON copy outside the app.

If the WebView cannot write to storage, Prompty shows an alert instead of failing
silently. Automatic backups, database migrations and encryption at rest are
planned for 2.0.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+N` | New prompt |
| `Ctrl+Enter` | Save the prompt form |
| `Esc` | Cancel the form or close the top dialog |

## Tech stack

- [Tauri 2](https://tauri.app) desktop shell
- [React 19](https://react.dev) + TypeScript
- [Tailwind CSS 4](https://tailwindcss.com)
- [Vite 8](https://vite.dev)
- [JetBrains Mono](https://www.jetbrains.com/lp/mono/) and the [Solar icon set](https://icon-sets.iconify.design/solar/)

## Requirements

- Node.js 20 or newer.
- Rust stable with the MSVC toolchain.
- Visual Studio Build Tools with the **Desktop development with C++** workload.
- WebView2 (included with current Windows versions).

Windows is the tested platform. macOS and Linux builds are not verified yet.

## Development

```bash
npm install
npm run tauri dev
```

For the browser-only UI:

```bash
npm run dev
```

Useful checks:

```bash
npm run lint
npm run typecheck
npm run build
```

## Production build

```bash
npm run tauri build
```

Installers are written to `src-tauri/target/release/bundle/`.

## Project structure

```
src/
  components/   UI components, dialogs and window controls
  data/         demo prompt library
  hooks/        clock and prompt store
  lib/          storage, clipboard, ids and date helpers
  types.ts      shared domain types
src-tauri/      Tauri window configuration and Rust shell
docs/           screenshots and repository assets
```

## Roadmap

Prompty 2.0 is focused on making the library safer and faster to use every day:

- SQLite storage with migrations and automatic backups.
- Global quick launcher with a tray icon and keyboard shortcut.
- Prompt variables and templates.
- Favorites, sorting, tag filters and duplicate actions.
- Prompt version history, trash and undo.
- Merge imports and selective export formats.
- English/Spanish localization.
- Automated tests, accessibility pass, code signing and auto-updates.

See the [open issues](https://github.com/JoacoStudio/Prompty/issues) for the
working backlog.

## Credits

- Solar icon set by [480 Design](https://www.figma.com/community/file/1166831539721848736), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- JetBrains Mono by the JetBrains Mono Project Authors, licensed under the [SIL Open Font License 1.1](https://openfontlicense.org/).

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the full notices.

## License

The source code is released under the [MIT License](LICENSE). The Prompty name,
logo and brand assets are not covered by the MIT license.

## Disclaimer

Prompty is not affiliated with Microsoft Prompty or any other product named
Prompty. All product names and trademarks belong to their respective owners.
