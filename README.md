<div align="center">

# Matchday Arena: 3D Stadium Seat Picker

[![GitHub Repo](https://img.shields.io/badge/GitHub-Football--stadium-181717?style=flat&logo=github&logoColor=white)](https://github.com/pabitralenka07/Football-stadium)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.169.0-000000?style=flat&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.11-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)

**An interactive, browser-based 3D football stadium seat-picker built with React, TypeScript, React Three Fiber, and Three.js—featuring GPU-instanced seating, eased camera flights, real-time seat-view previews, and INR (`₹`) ticketing.**

<!-- TODO: add hosted Live Demo URL when deployed -->
[Live Demo](#) • [Architecture](#-system-architecture) • [Quick Start](#-quick-start-local-development) • [Deployment](#-deployment)

</div>

---

## 📋 Table of Contents

- [🚀 Overview](#-overview)
- [✨ Key Features](#-key-features)
- [🏗️ System Architecture](#%EF%B8%8F-system-architecture)
- [💻 Technology Stack](#-technology-stack)
- [📂 Project Directory Structure](#-project-directory-structure)
- [⚡ Quick Start (Local Development)](#-quick-start-local-development)
- [🧪 Testing & Quality Assurance](#-testing--quality-assurance)
- [☁️ Deployment](#-deployment)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [👤 Author](#-author)

---

## 🚀 Overview

Matchday Arena lets football fans explore a procedural 3D stadium from an aerial park orbit down to an individual eye-level seat view before confirming a ticket. Everything renders directly in the browser with no external 3D model downloads required.

- **Explore in 3D**: Orbit the stadium bowl and surrounding park, then drill smoothly through stands, blocks, and individual rows using eased camera flights.
- **Preview Before Buying**: Generate an off-screen rendered thumbnail of the pitch view from your exact chosen seat before stepping into first-person look-around mode.
- **Responsive Across Devices**: Automatically adapts resolution, shadow map size, glass blur effects, touch vs. hover interactions, and active screen count for laptops, iPhones, and Android devices.
- **Self-Contained Assets**: Generates turf markings, park walkways, trees, concrete tiers, roof trusses, broadcast screen loops, and subtle crowd ambience procedurally at runtime.

---

## ✨ Key Features

### 1. Progressive 3D Seat-Selection Flow
- **Seven-state navigation machine**: Transitions cleanly across `AERIAL`, `STAND`, `BLOCK`, `SEAT`, `VIEW`, `SKYBOX`, and `CONFIRM` states with clickable breadcrumbs, a Back button, and `Esc` key support.
- **Cubic-eased camera flights**: Uses `easeInOutCubic` interpolation (`0.75s`–`1.1s`) between camera targets while temporarily disabling `OrbitControls` mid-flight to avoid distance clamping.
- **First-person look-around & zoom**: Locks the camera at seat eye height (`+0.35` units forward, `+1.28` units up) in `VIEW` and `SKYBOX` modes with scroll-wheel FOV zooming (`28°`–`74°`).
- **VIP Skybox upgrade & confirmation**: Allows upgrading from any seat to `Skybox 18` (`₹12,500`) and displays a confirmed ticket modal with a deterministic `9×9` QR grid while marking confirmed seats as taken.

### 2. GPU-Instanced Stadium & Procedural World
- **64-block superellipse bowl**: Organizes 32 sectors × 2 tiers (`101–132` lower tier with 16 rows; `201–232` upper tier with 22 rows) across `North`, `East`, `South`, and `West` stands using `SUPERELLIPSE_EXP = 0.86`.
- **Two-tier seat LOD**: Renders inactive blocks with lightweight box-merged seat geometry (`createLowPolySeatGeometry`) and swaps the active zoomed block to rounded, beveled seats (`createHighDetailSeatGeometry`) with pedestal mounts.
- **Deterministic occupancy & INR pricing**: Uses a seeded `mulberry32(20260523)` PRNG for consistent availability (~29.5% taken) and formats tier prices (`₹1,500`–`₹4,500` plus `₹12,500` skybox) using `en-IN` locale formatting.
- **Procedural stadium & park environment**: Combines mowed pitch stripes, 3D goals, perimeter boards, radial roof trusses casting real-time shadows, a shader sky dome, and ~1,200 instanced park trees.

### 3. Live Screens, Seat-View Snapshots & Crowd Audio
- **Off-screen seat thumbnail**: Captures a `480×270` `WebGLRenderTarget` frame from the selected seat (`60 ms` after selection) and applies a `1 / 2.15` gamma LUT to produce the ticket card preview.
- **14 animated stadium screens**: Places 2 overhead 3-panel scoreboard rigs (`512×288` / `256×384` canvas feeds) and 8 hospitality-ring portrait screens updated via `CanvasTexture` (`90 ms` desktop / `180 ms` low-end).
- **Synthesized Web Audio ambience**: Generates filtered pink noise (`520 Hz` low-pass `BiquadFilterNode`) in `StadiumAudioEngine` when the user toggles sound on.

### 4. On-Demand Rendering & Device Presets
- **Demand-driven WebGL loop**: Uses `frameloop="demand"` with `invalidate()` on camera movement, flights, hover/selection updates, and a `1000 ms` safety redraw interval.
- **Device-aware quality tiers**: Detects mobile viewports, touch pointers, and low-end Android hardware (`deviceMemory <= 3` or `hardwareConcurrency <= 4`, excluding iPhones) with URL query overrides (`?mobile`, `?desktop`, `?hq`).
- **Preloader & one-tap restart**: Displays a GPU-animated bouncing football preloader during shader compilation (`gl.compile`) and supports restarting cleanly via the top-bar Refresh button.

---

## 🏗️ System Architecture

```text
+-----------------------------------------------------------------------+
|                         Browser / React 18 App                        |
|                                                                       |
|  +---------------------------+      +------------------------------+  |
|  |       HudOverlay.tsx      |      |        Preloader.tsx         |  |
|  |  Breadcrumbs, Chips,      |<---->|  Shader compile ready gate   |  |
|  |  INR Ticket Card, QR      |      |  + GPU transform preloader   |  |
|  +-------------+-------------+      +------------------------------+  |
|                | state & callbacks (App.tsx)                          |
|                v                                                      |
|  +-----------------------------------------------------------------+  |
|  |            @react-three/fiber <Canvas frameloop="demand">       |  |
|  |                                                                 |  |
|  |  +---------------+  +------------------+  +------------------+  |  |
|  |  | StadiumWorld  |  | StadiumStructure |  |   StadiumSeats   |  |  |
|  |  | Sky, Sun,     |  | Stepped Bowls,   |  | 64 InstancedMesh |  |  |
|  |  | Pitch & Trees |  | Roof Trusses,VIP |  | + Active Hi-LOD  |  |  |
|  |  +---------------+  +------------------+  +------------------+  |  |
|  |                                                                 |  |
|  |  +---------------+  +------------------+  +------------------+  |  |
|  |  |  LiveScreens  |  |    CameraRig     |  | SeatViewSnapshot |  |  |
|  |  | 14 CanvasTex  |  | Flights & Orbit  |  | 480x270 Target   |  |  |
|  |  +---------------+  +------------------+  +------------------+  |  |
|  +-----------------------------------------------------------------+  |
|                |                                    |                 |
|                v                                    v                 |
|  +---------------------------+      +------------------------------+  |
|  |     stadiumLayout.ts      |      |       stadiumAudio.ts        |  |
|  | 64 blocks, PRNG, INR tiers|      |  Web Audio pink-noise engine |  |
|  +---------------------------+      +------------------------------+  |
+-----------------------------------------------------------------------+
```

---

## 💻 Technology Stack

| Layer | Technologies | Responsibility |
|---|---|---|
| UI Framework | React `^18.3.1`, React DOM `^18.3.1` | Application state machine, HUD overlay, ticket cards, preloader |
| 3D Engine | Three.js `^0.169.0`, `@react-three/fiber` `^8.17.10`, `@react-three/drei` `^9.117.3` | WebGL scene graph, GPU instancing, shadows, `OrbitControls`, off-screen render target |
| Icons & Styling | `lucide-react` `^0.460.0`, CSS3 (`src/index.css`) | HUD icons, responsive desktop/mobile glass & solid layouts, safe-area support |
| Language | TypeScript `^5.6.3` | Strict static typing (`strict`, `noUnusedLocals`, `noUnusedParameters`) |
| Build Tooling | Vite `^5.4.11`, `@vitejs/plugin-react` `^4.3.4` | Local dev server, HMR, and static production bundling to `dist/` |
| Browser APIs | WebGL, Canvas 2D, Web Audio API | Procedural textures, animated match screens, crowd ambience synthesis |

---

## 📂 Project Directory Structure

```text
Football-stadium/
├── index.html                          # Root HTML shell, viewport & Inter font links
├── package.json                        # Project metadata, scripts, and dependencies
├── tsconfig.json                       # Strict TypeScript compiler configuration
├── vite.config.ts                      # Vite build configuration (outputs to dist/)
├── LICENSE                             # MIT License file
├── screenshots/                        # Reference desktop & mobile UI screenshots
│   ├── laptop/                         # Desktop viewport captures (01-aerial to 05-view)
│   └── mobile/                         # Mobile viewport captures (01-aerial to 05-view)
└── src/
    ├── main.tsx                        # React 18 StrictMode root mount
    ├── App.tsx                         # Top-level state machine, Canvas setup, Esc & Refresh handlers
    ├── index.css                       # Preloader animations, HUD layout, responsive mobile rules
    ├── types/
    │   └── stadium.ts                  # Core TypeScript interfaces (FlowMode, SeatData, BlockData)
    ├── data/
    │   └── stadiumLayout.ts            # Procedural 64-block stadium generator, pricing & Skybox 18
    ├── utils/
    │   ├── device.ts                   # Device/GPU preset detection (?mobile, ?desktop, ?hq)
    │   ├── proceduralTextures.ts       # Pitch, park walkways & LiveScreenFeed canvas generators
    │   ├── seatGeometry.ts             # Merged low-poly, high-detail & pedestal seat geometries
    │   └── stadiumAudio.ts             # Web Audio API crowd ambience synthesizer
    └── components/
        ├── scene/
        │   ├── CameraRig.tsx           # Eased camera flights, OrbitControls & shader pre-compile
        │   ├── LiveScreens.tsx         # 2 overhead rigs + 8 hospitality-ring animated screens
        │   ├── SeatViewSnapshot.tsx    # Off-screen WebGLRenderTarget capture for ticket preview
        │   ├── StadiumSeats.tsx        # 64 GPU-instanced seat blocks & pointer hit-testing
        │   ├── StadiumStructure.tsx    # Concrete tiers, glass ring, roof trusses & Skybox 18
        │   └── StadiumWorld.tsx        # Sky dome, sun shadows, pitch, goals & instanced trees
        └── ui/
            ├── HudOverlay.tsx          # Top bar, breadcrumbs, hover chips, ticket & QR modal
            └── Preloader.tsx           # Bouncing football preloader & progress indicator
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites

- **Node.js** `18+` (tested with `v20.18.0`) and **npm** (`10.x`)
- A modern WebGL-capable browser (Chrome, Safari, Edge, or Firefox)

### 1. Clone & Install

```bash
git clone https://github.com/pabitralenka07/Football-stadium.git
cd Football-stadium
npm install                             # Install React, Three.js, Vite, and TypeScript dependencies
```

### 2. Start Development Server

```bash
npm run dev                             # Launch Vite dev server with HMR
```

Exposed local URLs:
- Default desktop/auto-detect view: `http://localhost:5173/`
- Force mobile layout & touch controls: `http://localhost:5173/?mobile`
- Force desktop layout: `http://localhost:5173/?desktop`
- Force high-quality mode (`4096` shadows, all 14 live screens): `http://localhost:5173/?hq`

### 3. Preview Production Build Locally

```bash
npm run build                           # Type-check with tsc and bundle static assets to dist/
npm run preview                         # Serve the built dist/ bundle locally
```

- Local preview URL: `http://localhost:4173/`

---

## 🧪 Testing & Quality Assurance

Run TypeScript type-checking and the Vite production build before committing:

```bash
npx tsc --noEmit                        # Verify strict TypeScript types without emitting files
npm run build                           # Run tsc && vite build to verify bundle output
```

> **Note:** No automated unit or end-to-end test suite (`vitest`, `jest`, or `playwright`) is currently configured in `package.json`. `npm run build` (`tsc && vite build`) ran cleanly after the latest edits.

<!-- TODO: add unit/E2E test commands if a test runner is added later -->

---

## ☁️ Deployment

The project builds into a static client-side bundle in `dist/` (`vite.config.ts`) and can be hosted on any static CDN or edge platform (Cloudflare Pages, Vercel, Netlify, or GitHub Pages).

```bash
npm run build                           # Generates static HTML, CSS, and JS in dist/
```

<!-- TODO: add platform-specific deployment configuration or live URL -->

---

## 🤝 Contributing

Contributions are welcome! Follow these steps to submit a change:

1. Fork the repository (`https://github.com/pabitralenka07/Football-stadium`).
2. Create a feature branch (`git checkout -b feat/your-feature`).
3. Commit your changes (`git commit -m "Add your feature"`).
4. Push to your branch (`git push origin feat/your-feature`).
5. Open a Pull Request describing your changes and build verification.

---

## 📄 License

Matchday Arena is open-source software licensed under the [MIT License](LICENSE).

---

<div align="center">

### 👤 Author

**Pabitra Lenka**

[![GitHub](https://img.shields.io/badge/GitHub-pabitralenka07-181717?style=flat&logo=github)](https://github.com/pabitralenka07)

<!-- TODO: add LinkedIn / portfolio / email -->

⭐ If you find this project useful, please give it a star!

</div>

---

## 🙏 Acknowledgments

- [Three.js](https://threejs.org/) — WebGL rendering engine, `InstancedMesh`, and `WebGLRenderTarget`
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) & [Drei](https://github.com/pmndrs/drei) — Declarative React renderer for Three.js and `OrbitControls`
- [Lucide React](https://lucide.dev/) — Clean UI icons for navigation, sound, and refresh controls
- [Vite](https://vitejs.dev/) — Fast ESM development server and production bundler
