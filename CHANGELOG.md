# Changelog

All notable changes to Prompty are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-03

### Added

- First public release of Prompty, a local-first prompt library for desktop.
- Create, edit, delete and copy prompts.
- Projects to group prompts, including a project filter in the sidebar.
- Tags with an expandable overflow in the prompt detail view.
- Search across titles, content, projects and tags.
- JSON backup export/import and a demo-data loader.
- Keyboard shortcuts: `Ctrl+N`, `Ctrl+Enter` and `Esc`.
- Custom frameless window with close, minimize and maximize controls.
- Live clock and time-based greeting.
- GitHub Actions CI for lint and production builds.
- MIT license, changelog and third-party notices.

### Changed

- Prompts now start in a clean, neutral state instead of preloaded demo data.
  Demo content can be loaded explicitly from Settings.
- The display name is optional and no longer defaults to a personal name.
- The app identifier is now `com.joacostudio.prompty`.
- Improved contrast for small secondary text and added focus trapping to modals.

### Fixed

- Importing a backup now asks for confirmation before replacing data.
- Storage write failures are shown to the user instead of failing silently.
- The app no longer uses the unregistered `®` symbol in its name.

### Known limitations

- Data is stored in WebView `localStorage`; automatic backups and database
  migrations are planned for 2.0.
- The Windows installer is unsigned and may trigger a SmartScreen warning.
- Windows is the tested platform. macOS and Linux builds are not verified yet.
- The Content Security Policy is disabled for now and will be hardened in 2.0.
