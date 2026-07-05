# LoveLapse 💕

**LoveLapse** is a private, link-based online photobooth website for long-distance
couples. Two people open the same room link, see each other's live camera
side by side, take a synchronized six-photo photoshoot with a shared
countdown, and walk away with a customizable, downloadable photo strip —
no accounts, no app to install, no server-side storage of any photo.

Built with React + Vite on the frontend and a small Node.js/Express +
Socket.IO signaling server on the backend, using native WebRTC for the
peer-to-peer video connection.

---

## Features

- Premium, romantic landing page (glassmorphism, animated background, a
  typewriter tagline)
- One-tap room creation with a shareable link, copy button, native share
  sheet, and QR code
- Automatic room joining — open the link, allow your camera, pick a name,
  you're in
- Live side-by-side WebRTC video, with automatic reconnect, a connection
  quality indicator, and front/rear camera switching
- A fully synchronized countdown ("3, 2, 1, Smile 😊") with random pose
  suggestions, shared identically by both people via a server-authoritative
  clock-sync protocol
- Six synchronized photos per session, each a live composite of both
  people's video, with a flash animation, a shutter sound, and a retake
  window after every shot
- A premium strip editor: 4 layout templates, 10 real-time filters,
  customizable background/border/text color/font, and optional draggable
  stickers — all previewed instantly on a live canvas
- A true high-resolution PNG download (canvas-based, not a lossy
  screenshot), reliable across iPhone Safari, Android Chrome, desktop
  Chrome, and desktop Safari
- No sharing, no social integrations, no cloud upload of photos anywhere —
  photos exist only in the browser's memory for the duration of the session

---

## Tech stack

| Layer      | Technology                                              |
|------------|-----------------------------------------------------------|
| Frontend   | React 18, Vite 6, Tailwind CSS, Framer Motion, React Router |
| Real-time  | Socket.IO (signaling), native WebRTC (peer video)        |
| Backend    | Node.js, Express, Socket.IO server                        |
| Storage    | None — rooms live in server memory only; photos never leave the browser |

No database, no authentication, no third-party cloud storage — by design.

---

## Project structure

```
photobooth-app/
├── client/     React + Vite frontend (see client/README structure below)
├── server/     Express + Socket.IO signaling server
└── PROJECT_STATE.md   Full internal architecture & design-decision log
```

See `PROJECT_STATE.md` for a detailed, up-to-date map of every file and the
reasoning behind key architectural decisions (synchronization strategy,
WebRTC negotiation pattern, canvas rendering pipeline, etc.) — useful if
you're extending this project further.

---

## Local development

### Prerequisites

- Node.js 18 or newer
- npm 9 or newer

### 1. Start the signaling server

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

The server starts on `http://localhost:4000` (configurable via `PORT` in
`.env`). `npm run dev` uses Node's built-in `--watch` flag, so the server
restarts automatically on file changes.

### 2. Start the client

In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

The client starts on `http://localhost:5173`. Open it in your browser —
you should see the LoveLapse landing page.

### 3. Test the full two-person flow locally

Open the room link in a second browser tab (or a second device on the same
Wi-Fi network — use your machine's LAN IP instead of `localhost` for both
`VITE_SERVER_URL` in `client/.env` and the URL you open, since `localhost`
means something different to each device). The second tab/device will be
prompted to join, connect via WebRTC, and you can run through the full
photoshoot → strip editor → download flow end to end.

### Environment variables

**`server/.env`**

| Variable        | Default                 | Description                          |
|-----------------|--------------------------|---------------------------------------|
| `PORT`          | `4000`                   | Port the signaling server listens on |
| `CLIENT_ORIGIN` | `http://localhost:5173`  | Allowed CORS origin for the client   |

**`client/.env`**

| Variable           | Default                 | Description                        |
|--------------------|---------------------------|--------------------------------------|
| `VITE_SERVER_URL`  | `http://localhost:4000`  | URL of the signaling server         |

---

## Building for production

```bash
cd client
npm run build
```

This produces a static, deployable `client/dist/` folder (HTML, CSS, and
code-split JS bundles — the Room and Strip pages are lazy-loaded separately
from the landing page to keep the initial download small). Preview the
production build locally with:

```bash
npm run preview
```

The server needs no build step — it runs directly with Node:

```bash
cd server
npm start
```

---

## Deployment

LoveLapse is two independent deployables: a static frontend and a small
Node process that needs a persistent WebSocket connection. Any host that
supports both works.

### Server (Node/Socket.IO)

Deploy `server/` to any Node host that keeps a long-running process with
WebSocket support — for example Render, Railway, Fly.io, a small VPS, or a
Docker container. Key points:

- Set `PORT` (most platforms provide this automatically) and `CLIENT_ORIGIN`
  to your deployed frontend's exact URL (no trailing slash) — CORS is
  intentionally locked to a single origin.
- The server holds all room state in memory. It scales to exactly one
  instance — there's no shared session store, so running multiple replicas
  behind a load balancer without sticky sessions (or a Redis-backed
  Socket.IO adapter, not included here) will break room state. For this
  app's scale (short-lived, two-person sessions) a single instance is the
  expected, sufficient setup.
- A restart drops all active rooms and in-progress photoshoots — this is
  consistent with the app's no-database design, not a bug.
- The server already sends graceful-shutdown handling (`SIGTERM`/`SIGINT`)
  for orchestrators that send those signals before restarting.

### Client (static site)

Deploy `client/dist/` (after `npm run build`) to any static host — Vercel,
Netlify, Cloudflare Pages, GitHub Pages, or a simple S3 + CDN setup all
work. Points to configure:

- Set `VITE_SERVER_URL` at build time to your deployed server's URL, then
  rebuild — Vite inlines environment variables into the build, they aren't
  read at runtime.
- Configure the host to rewrite all paths to `index.html` (a standard SPA
  fallback rule) so deep links like `/room/abc123` work on a hard refresh,
  not just client-side navigation.
- Serve over HTTPS. Camera access (`getUserMedia`) and the WebRTC
  connection both require a secure context in every modern browser except
  for `localhost`.

### Both together

Once both are deployed, update `server/.env`'s `CLIENT_ORIGIN` to the live
frontend URL and `client/.env`'s `VITE_SERVER_URL` to the live server URL,
rebuild the client, and redeploy.

---

## Security & privacy notes

- No accounts, no passwords, no personal data stored anywhere server-side
  beyond an ephemeral display name and an in-memory room record that
  expires automatically.
- Photos are composited and stored entirely in the browser's memory
  (`CaptureContext`) — there is no upload endpoint anywhere in this
  codebase. Downloading the strip happens via a local canvas export, not a
  server round trip.
- CORS is locked to a single configured origin; standard security headers
  (via `helmet`) are applied to the server's HTTP responses.
- Room creation and the photoshoot's clock-sync/ack-based socket events are
  all timeout-guarded, so a slow or unreachable server surfaces a clear
  error instead of leaving the UI stuck indefinitely.

---

## Browser support

Actively optimized and tested for:

- iPhone Safari (current)
- Android Chrome (current)
- Desktop Chrome (current)
- Desktop Safari (current)

The app requires camera access and WebRTC, both of which need a secure
context (`https://`, or `http://localhost` during development).

---

## License

Private project — no license file included. Add one if you intend to open
source it.
