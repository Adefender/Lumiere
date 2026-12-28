<div align="center">

<img src="/assets/images/logo.png" width="420" alt="Lumière">

**BetterStremio: [Stremio](https://www.stremio.com)'s web app with a customizable Home, a better Calendar and a better Library.**

</div>

An unofficial fan project based on [Stremio Web](https://github.com/Stremio/stremio-web), not made, endorsed or supported by Stremio.
There is a matching app for Android TV: [Lumière for Android TV](https://github.com/Adefender/Lumiere-AndroidTV).

## ✨ What's different

- **Home**: move, rename and hide rows, choose each row's layout, card size and shape, and Continue Watching in the Spotlight
- **Calendar**: Month, Week and Countdowns, with all the shows in your library
- **Library**: more ways to sort and filter, remembered between visits
- **Skip Intro**: also recaps and endings, with times from [IntroDB](https://introdb.app) and [AniSkip](https://api.aniskip.com) (Settings → Player)
- **Shows you watch are added to your Library**
- **Sync**: these settings follow your Stremio account to your other devices running Lumière

## 💻 Install on Windows

1. Install [Stremio](https://www.stremio.com/downloads). Lumière uses its window, player and streaming server, and changes nothing in it.
2. Download `Lumiere-Setup-….exe` from the [latest release](https://github.com/Adefender/Lumiere/releases/latest) and open it. It installs for your Windows user, without administrator rights.
3. Open Lumière from the Start menu or the desktop and log in with your Stremio account.

The installer isn't signed, so Windows may warn about it: choose *More info*, then *Run anyway*. The window's title still says Stremio.
Opening Stremio as usual gives you normal Stremio. To update, open the installer of the new release. To remove Lumière, use Windows' *Installed apps*.

## 🛠 How it works

The UI (this repo) is a React app, but the brains live in [stremio-core](https://github.com/Stremio/stremio-core) — Stremio's Rust engine compiled to WebAssembly and running in a Web Worker. The UI renders state, the core computes it. Playback goes through [stremio-video](https://github.com/Stremio/stremio-video), which picks the right player implementation for the environment.

```mermaid
flowchart LR
    UI["React UI<br>(this repo)"] <--> Core["stremio-core<br>Rust → WASM, Web Worker"]
    Core <--> API["Stremio API"]
    Core <--> Addons["Addons"]
    UI --> Video["stremio-video"]
```

## 🚀 Getting started

You'll need [Node.js](https://nodejs.org) 22+ and [pnpm](https://pnpm.io/installation) 11+.

```bash
pnpm install
pnpm start
```

The dev server runs at `http://localhost:8080`.

| Command | Description |
|---|---|
| `pnpm start` | Development server with hot reload |
| `pnpm run start-prod` | Development server in production mode |
| `pnpm run build` | Production build |
| `pnpm test` | Run tests |
| `pnpm run lint` | Lint the source |
| `pnpm run scan-translations` | Check for missing translation keys |

### 🐳 Docker

```bash
docker build -t lumiere .
docker run -p 8080:8080 lumiere
```

### 📦 Making a Windows release

```bash
pnpm run build
node desktop/pack.js 1.1.0      # build-desktop/Lumiere-Setup-1.1.0.exe
```

This runs on Windows and uses the C# compiler that comes with it. `Setup.cs` is the installer, `Launcher.cs` is `Lumiere.exe`.
`desktop/launch.js` serves the build at `http://localhost:11480` to this computer only and opens Stremio with it.
Stremio's streaming server only answers Stremio's own websites, so `desktop/allow-lumiere.js` adds that one address.

## 📄 License

GPL-2.0, see [LICENSE](/LICENSE.md). Stremio Web is copyright © 2017-2026 Smart Code OOD. Changes from it are in this repo's history.
Stremio is a trademark of its owner.
