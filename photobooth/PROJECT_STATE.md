# LoveLapse — Project State

This file is the running memory of the build. **Read this before making any
change.** Every future prompt should extend what's here, never recreate it.

## Product

LoveLapse — a private, link-based photobooth for long-distance couples.
Two people open the same room link, see each other's live camera, take
synchronized photos, build a photo strip, apply filters, and download it.
No accounts, no database — rooms are short-lived and live in server memory.

## Tech stack (locked in)

- React 18 + Vite (client)
- Tailwind CSS (utility classes + design tokens in `tailwind.config.js`)
- Framer Motion (all animation/motion)
- Node.js + Express + Socket.IO (server, in `/server`)
- WebRTC — native `RTCPeerConnection`, STUN-only (see "Known limitations")
- html2canvas — listed in package.json (part of the original tech stack)
  but deliberately not used for the actual download. See "Why not
  html2canvas" below — the strip is already a native `<canvas>`, and a
  direct canvas export is faster, more reliable, and pixel-identical to the
  preview in a way html2canvas cannot guarantee.
- No Firebase/Supabase/Mongo/SQL/auth of any kind.

## Folder structure (current)

```
photobooth-app/
├── client/
│   ├── index.html                  Google Fonts, meta tags, iOS Safari meta
│   ├── tailwind.config.js          design tokens (see below)
│   ├── postcss.config.js
│   ├── vite.config.js
│   ├── .env.example                VITE_SERVER_URL
│   ├── public/heart-favicon.svg
│   └── src/
│       ├── main.jsx                 Router + CameraProvider + RoomProvider +
│       │                            CaptureProvider (NEW, innermost)
│       ├── App.jsx                  Routes: "/" Landing, "/room/:roomId" Room,
│       │                            "/room/:roomId/strip" Strip (NEW)
│       ├── index.css                Tailwind layers, .glass utilities, a11y
│       ├── pages/
│       │   ├── Landing.jsx          Marketing homepage + onboarding flow trigger.
│       │   │                        Generates the host's clientId up front and
│       │   │                        persists it (sessionStorage) before nav.
│       │   ├── Room.jsx             Orchestrates ALL room phases (see
│       │   │                        useRoomSession below): checking / need-join /
│       │   │                        joining / ready / not-found / full / error.
│       │   │                        Renders JoinModal, WaitingScreen, LiveRoom,
│       │   │                        or a RoomStatusCard depending on phase.
│       │   └── Strip.jsx            The premium strip editor. Landing spot
│       │                            after 'photoshoot-complete'. Live canvas
│       │                            preview (StripPreview) + a customization
│       │                            panel (template / filter / background /
│       │                            border / text / stickers), all rendering
│       │                            through stripRenderer.js so what you see
│       │                            is exactly what downloads. Names line is
│       │                            derived as "{host} ❤️ {partner}" from
│       │                            RoomContext (isHost + userName +
│       │                            partner.name) — the "or the entered
│       │                            names" from the spec, since those are
│       │                            exactly the names collected during
│       │                            onboarding/join, no new input needed.
│       ├── components/
│       │   ├── common/
│       │   │   ├── Button.jsx       variants: primary | secondary | ghost
│       │   │   ├── GlassCard.jsx    glassmorphism wrapper, `deep` prop
│       │   │   └── Logo.jsx         supports `dark` prop for use over video
│       │   ├── landing/
│       │   │   ├── AnimatedBackground.jsx   CSS-animated gradient blobs
│       │   │   ├── FloatingHearts.jsx       framer-motion heart particles
│       │   │   ├── TypingHeadline.jsx       typewriter tagline, respects reduced-motion
│       │   │   ├── PhotoStripHero.jsx       SIGNATURE hero visual: a dangling
│       │   │   │                            photobooth strip w/ heart clip,
│       │   │   │                            mouse-parallax + sway animation
│       │   │   ├── Hero.jsx                 composes the above + CTA
│       │   │   ├── HowItWorks.jsx           3-step real sequence (numbered)
│       │   │   └── Footer.jsx
│       │   ├── modals/
│       │   │   ├── OnboardingModal.jsx      HOST flow. steps: permission → name → submitting
│       │   │   ├── JoinModal.jsx            PARTNER flow. Same shape as
│       │   │   │                            OnboardingModal but: shows the host's
│       │   │   │                            name ("Alex is waiting for you"),
│       │   │   │                            and camera denial does NOT block
│       │   │   │                            joining ("Join without camera").
│       │   │   └── ShareModal.jsx           link + copy + native share + QR code
│       │   └── room/
│       │       ├── WaitingScreen.jsx        HOST-ONLY, shown while phase='ready'
│       │       │                            and partner.status !== 'connected'.
│       │       │                            self camera preview + ShareModal.
│       │       ├── LiveRoom.jsx             The side-by-side WebRTC video booth.
│       │       │                            EXTENDED this phase: owns local +
│       │       │                            remote video refs, wires
│       │       │                            usePhotoSession, handles the actual
│       │       │                            capture (canvas composite + shutter
│       │       │                            sound + flash) at the synced
│       │       │                            capture moment, navigates to the
│       │       │                            strip page on completion.
│       │       ├── VideoTile.jsx            EXTENDED: forwardRef now exposes
│       │       │                            the raw <video> DOM element so
│       │       │                            LiveRoom can read frames straight
│       │       │                            out of it for compositing.
│       │       ├── CameraControls.jsx       EXTENDED: adds the prominent
│       │       │                            "Start Photoshoot" button (shown
│       │       │                            only once both are connected and
│       │       │                            no session is active); hides
│       │       │                            switch-camera/fullscreen while a
│       │       │                            session is active, replacing them
│       │       │                            with a minimal Leave-only bar.
│       │       ├── CaptureOverlay.jsx       NEW. Renders on top of the video
│       │       │                            stage during an active session:
│       │       │                            pose label, "Photo X of 6" +
│       │       │                            progress dots, big animated 3/2/1
│       │       │                            countdown, "Smile 😊", white flash,
│       │       │                            and the post-capture review sheet
│       │       │                            (thumbnail + retake button + a
│       │       │                            timer bar for the auto-advance
│       │       │                            window).
│       │       ├── ConnectionQualityBadge.jsx  Reads {quality, connectionState}
│       │       │                            from useWebRTC, renders a pill badge.
│       │       ├── PartnerStatusBanner.jsx  Top-center toast: "Partner
│       │       │                            Connected ❤️" (auto-dismisses after
│       │       │                            ~3s) / "Partner Disconnected" (sticky
│       │       │                            until they return or leave for good).
│       │       └── RoomStatusCard.jsx       Generic centered card for
│       │                                    not-found / full / error phases.
│       │   strip/                           NEW this phase — the premium strip
│       │                                    editor's UI, all driven by
│       │                                    utils/stripRenderer.js (see below).
│       │       ├── StripPreview.jsx         The live canvas. Re-renders via
│       │       │                            renderStripToCanvas() on every
│       │       │                            dependency change (template, filter,
│       │       │                            colors, font, stickers). EXTENDED
│       │       │                            this phase with a first-render
│       │       │                            loading overlay (pulsing heart +
│       │       │                            "Preparing your strip…", fades out
│       │       │                            once images/fonts are cache-warm —
│       │       │                            only shown once, not on every
│       │       │                            re-render, so tweaking a filter
│       │       │                            never flashes a spinner) and a
│       │       │                            larger max preview height (70vh)
│       │       │                            for a genuinely "large preview".
│       │       │                            Sticker interaction unchanged:
│       │       │                            Pointer Events hit-test existing
│       │       │                            stickers by distance; a
│       │       │                            tap-without-drag on a sticker
│       │       │                            removes it, a drag moves it, a tap
│       │       │                            on empty space places the
│       │       │                            currently selected palette sticker.
│       │       ├── FilterStrip.jsx          Horizontal scrollable filter chips,
│       │       │                            each a REAL thumbnail (first
│       │       │                            captured photo with that filter's
│       │       │                            CSS string applied via the <img>
│       │       │                            style) — not a generic icon, an
│       │       │                            actual preview of the look.
│       │       ├── CustomizationPanel.jsx   Tabbed panel: Layout (template),
│       │       │                            Style (background + border style +
│       │       │                            border color), Text (font + text
│       │       │                            color), Stickers (palette + clear
│       │       │                            all). Color choices are curated
│       │       │                            swatches PLUS a native
│       │       │                            <input type="color"> for full
│       │       │                            custom control on every color field.
│       │       └── DownloadButton.jsx       NEW this phase. The premium
│       │                                    animated "Download Photobooth
│       │                                    Strip" button — a 4-state machine
│       │                                    (idle → preparing → success/error)
│       │                                    driven purely by whether the
│       │                                    onDownload promise it's given
│       │                                    resolves or rejects. idle: a
│       │                                    slow looping glow pulse behind the
│       │                                    button invites the tap. preparing:
│       │                                    spinner + "Preparing your
│       │                                    download…", button disabled
│       │                                    against double-taps. success: a
│       │                                    checkmark + a brief 6-heart burst
│       │                                    animation radiating outward, then
│       │                                    auto-resets to idle after ~2.6s.
│       │                                    error: a clear "Couldn't download
│       │                                    — tap to retry" state (the button
│       │                                    itself IS the retry action) that
│       │                                    auto-resets after ~3.4s — this is
│       │                                    the "proper error handling if
│       │                                    image generation fails"
│       │                                    requirement satisfied directly in
│       │                                    the button's own state machine
│       │                                    rather than a separate toast.
│       ├── context/
│       │   ├── CameraContext.jsx    owns the MediaStream + all camera controls
│       │   │                        (facingMode, switchCamera, hasMultipleCameras)
│       │   │                        ABOVE the router so it survives navigating
│       │   │                        between "/", "/room/:id", and
│       │   │                        "/room/:id/strip". Only file that calls
│       │   │                        useCamera() directly — everything else
│       │   │                        consumes useCameraContext().
│       │   ├── RoomContext.jsx      roomId, userName, isHost, and
│       │   │                        `partner: { name, status }` where status is
│       │   │                        'none' | 'connected' | 'disconnected'
│       │   └── CaptureContext.jsx   NEW. `photos: Array(6)` of data URLs (or
│       │                            null), `setPhoto(index, dataUrl)`,
│       │                            `clearPhotos()`. Lives above the router
│       │                            (same pattern as CameraContext) so the
│       │                            captured photos survive the navigation
│       │                            from LiveRoom to the Strip page. Never
│       │                            touches the network — this IS the "store
│       │                            images locally only" requirement.
│       ├── hooks/
│       │   ├── useCamera.js         getUserMedia wrapper, iOS-safe, error states,
│       │   │                        facingMode state, switchCamera(),
│       │   │                        hasMultipleCameras. FIXED this phase:
│       │   │                        requestCamera() now stops any previous
│       │   │                        stream before acquiring a new one (was
│       │   │                        previously only done in switchCamera(),
│       │   │                        which leaked tracks if requestCamera() was
│       │   │                        ever called a second time — now reachable
│       │   │                        via the Strip-page round trip).
│       │   ├── useRoom.js           emits "create-room" (with clientId) over
│       │   │                        socket, 4s client-side fallback id if the
│       │   │                        server is unreachable.
│       │   ├── useRoomSession.js    The central room-lifecycle hook. SIMPLIFIED
│       │   │                        this phase: removed the old
│       │   │                        "isHost && contextRoomId === roomId"
│       │   │                        shortcut that trusted stale in-memory
│       │   │                        partner state; now ALWAYS re-emits
│       │   │                        join-room with the stored clientId on
│       │   │                        mount (server treats it as a reconnect),
│       │   │                        so partner status is always freshly
│       │   │                        synced from the server — this matters now
│       │   │                        that LiveRoom unmounts/remounts across
│       │   │                        the Room ↔ Strip page round trip. See
│       │   │                        "Room session lifecycle" below.
│       │   ├── useWebRTC.js         Owns the RTCPeerConnection. Host always
│       │   │                        initiates; partner only ever answers.
│       │   │                        Polls getStats() every 3s for quality.
│       │   │                        Exposes replaceVideoTrack().
│       │   ├── useFullscreen.js     Wraps the Fullscreen API; CSS fallback on
│       │   │                        iOS Safari.
│       │   ├── useClockSync.js      NEW. Cristian's-algorithm clock offset
│       │   │                        estimate between this device and the
│       │   │                        server (5 samples, keeps the lowest-RTT
│       │   │                        half, re-syncs every 30s). Exposes
│       │   │                        toLocalTime(serverTimestamp) — this is
│       │   │                        what makes the countdown land on the same
│       │   │                        wall-clock instant for both people.
│       │   └── usePhotoSession.js   NEW. The central capture-flow hook.
│       │                            Listens for photoshoot-started /
│       │                            photo-cycle / photo-review / photo-retake
│       │                            / photoshoot-complete / photoshoot-cancelled,
│       │                            converts each server timestamp via
│       │                            useClockSync, and schedules local
│       │                            setTimeouts for every phase transition
│       │                            (pose → counting 3/2/1 → smile/capture →
│       │                            reviewing → next photo or complete).
│       │                            Exposes startPhotoshoot() and retake().
│       ├── lib/
│       │   └── socket.js            socket.io-client singleton. autoConnect:
│       │                            false, automatic reconnection
│       │                            (reconnectionAttempts: Infinity, backoff
│       │                            800ms→5s).
│       └── utils/
│           ├── clipboard.js
│           ├── generateRoomId.js
│           ├── identity.js          Per-room, sessionStorage-persisted
│           │                        `{ clientId, role, name }`. Exports
│           │                        randomId() for use before a roomId is
│           │                        known (host creating a new room).
│           ├── captureTiming.js     NEW. Client-side mirror of the server's
│           │                        timing constants — cosmetic use only
│           │                        (e.g. sizing the review progress-bar
│           │                        animation), the server remains the
│           │                        actual timing authority.
│           ├── shutterSound.js      NEW. Synthesizes a two-click shutter
│           │                        sound via the Web Audio API — no binary
│           │                        audio asset shipped. primeShutterAudio()
│           │                        must be called from a tap handler first
│           │                        (iOS Safari audio-unlock requirement).
│           ├── captureFrame.js      captureCompositeFrame({ localVideo,
│           │                        remoteVideo, mirrorLocal }) draws both
│           │                        <video> elements side by side onto an
│           │                        offscreen canvas → JPEG data URL. Purely
│           │                        local; the remote frame is already
│           │                        playing in the DOM via WebRTC, so no
│           │                        network round trip is needed to "get" it.
│           ├── buildPhotoStrip.js   SUPERSEDED as of this phase by
│           │                        stripRenderer.js below — kept in the repo
│           │                        (never delete previous functionality) but
│           │                        no longer imported anywhere.
│           ├── stripFilters.js      NEW. The 10 required real-time filters
│           │                        (Mono, Retro, Film, Vintage, Warm, Cool,
│           │                        Dream, Pink, Soft, Black & White) plus a
│           │                        baseline "Original". Each is one CSS
│           │                        filter string — used identically for the
│           │                        canvas 2D context's `filter` property,
│           │                        the chip-thumbnail <img> preview, AND
│           │                        (via the same string) the final
│           │                        download, so preview and export always
│           │                        match exactly. Several also carry an
│           │                        optional `tint` (a translucent color
│           │                        composited with a blend mode after the
│           │                        filtered draw) — plain CSS filter
│           │                        functions can shift hues but can't add a
│           │                        true color wash, which is what gives
│           │                        Pink/Warm/Cool/Dream/Retro their
│           │                        photobooth-app character.
│           ├── stripFonts.js        NEW. The 5 font choices (Fraunces,
│           │                        Playfair Display, Caveat, Poppins, Plus
│           │                        Jakarta Sans — the latter two newly added
│           │                        to index.html's Google Fonts link this
│           │                        phase for real variety).
│           ├── stripBackgrounds.js  NEW. Curated background/border-color/
│           │                        text-color swatch presets, border style
│           │                        options, and the 4 sticker emoji choices
│           │                        (❤️ ✨ 🌸 😊).
│           ├── stripTemplates.js    Pure layout math (no drawing) for the 4
│           │                        strip templates — classic (single tall
│           │                        column), grid (2×3), duo (two mini-strips
│           │                        of 3, mimicking a real dual photobooth
│           │                        printout), and polaroid (2×3 tilted
│           │                        polaroid cards with a white caption
│           │                        margin). Each returns exact frame rects,
│           │                        a footer text area, and template-specific
│           │                        decorative-icon anchor points. EXTENDED
│           │                        this phase: computeLayout(templateKey,
│           │                        scale=1) now optionally multiplies every
│           │                        pixel-space number by `scale` (rotation
│           │                        degrees untouched) — this is what
│           │                        computeLayout(template, 2) uses to
│           │                        produce a genuinely higher-resolution
│           │                        layout for export, not an upscaled blur
│           │                        of a smaller one.
│           └── stripRenderer.js     The rendering engine — one
│                                    `renderStripToCanvas(canvas, options)`
│                                    function used for BOTH the live preview
│                                    canvas (scale=1) and the downloaded file
│                                    (scale=2 by default, via
│                                    createHighResStripCanvas below), so
│                                    there's no separate "preview
│                                    approximation vs real export" path to
│                                    keep in sync — just the same draw calls
│                                    at a higher pixel density. Per photo:
│                                    rounded-rect clip, drop shadow, cover-fit
│                                    crop, the active filter's CSS string via
│                                    ctx.filter, then the optional tint
│                                    composited on top — every fixed pixel
│                                    constant involved (shadow blur/offset,
│                                    stroke widths, corner radii, dash
│                                    patterns, font sizes) is multiplied by
│                                    the same scale factor so a 2x export
│                                    looks identically proportioned, just
│                                    sharper. Also draws the outer
│                                    background/border, template decorative
│                                    icons, the names + date + brand footer
│                                    text (with document.fonts.load()
│                                    awaited first so custom fonts actually
│                                    rasterize instead of silently falling
│                                    back), and user-placed stickers last, on
│                                    top of everything. EXTENDED this phase
│                                    with the actual download pipeline:
│                                    createHighResStripCanvas(options, scale)
│                                    renders a brand-new OFFSCREEN canvas
│                                    (never the visible preview canvas) at
│                                    the given scale, and
│                                    downloadStripHighQuality(canvas,
│                                    filename) triggers the real file save
│                                    via canvas.toBlob() + a temporary object
│                                    URL — see "Why not html2canvas" below
│                                    for why this path was chosen over the
│                                    project's originally-listed html2canvas
│                                    dependency. The old
│                                    downloadCanvasAsPng(canvas, filename)
│                                    (data-URL based) is kept for backward
│                                    compatibility but is no longer the
│                                    active download path.
└── server/
    ├── index.js                     Express + Socket.IO entry point.
    │                                EXTENDED this phase: clock-sync (RTT-based
    │                                offset support), start-photoshoot,
    │                                request-retake handlers; leave-room and
    │                                disconnect now also call
    │                                cancelPhotoSession() so a session never
    │                                keeps running for someone whose partner
    │                                just left/dropped.
    ├── rooms.js                     Room now also has `session: PhotoSession |
    │                                null`. New export: clearSessionTimers().
    ├── poses.js                     NEW. Single source of truth for pose
    │                                suggestions — the server picks these
    │                                (pickPoses, pickReplacementPose) so both
    │                                clients are GUARANTEED to see the exact
    │                                same pose; picking randomly on each
    │                                client independently would let their
    │                                screens disagree.
    ├── photoSession.js              NEW. All synchronized-countdown timing
    │                                lives here as the single source of
    │                                truth: PRE_DELAY_MS (1200, pose reveal),
    │                                TICK_MS (1000, per countdown number),
    │                                SMILE_HOLD_MS (700, capture-to-review
    │                                gap), REVIEW_MS (2600, retake window).
    │                                startPhotoSession, requestRetake,
    │                                cancelPhotoSession, and the internal
    │                                scheduleCycle → onCaptureMoment →
    │                                beginReview → advanceOrComplete chain,
    │                                each step a real server-side setTimeout
    │                                keyed to an absolute broadcast timestamp
    │                                (not "N ms after this message is
    │                                received" — see "Synchronized capture"
    │                                below for why that distinction matters).
    └── .env.example                 PORT, CLIENT_ORIGIN
```

## Design tokens (tailwind.config.js) — do not redefine, extend only

- Colors: `cream` (#FBF3EA base), `blush` (#F6DCE0), `rose` (#E2899A) /
  `rose-deep` (#C65D74) as primary accent, `gold` (#CFA46B) used sparingly,
  `ink` (#3A2C2E) for text instead of pure black.
- Fonts: `font-display` = Fraunces (headlines), `font-script` = Caveat
  (handwritten accents like the typing tagline and strip caption),
  `font-body` = Plus Jakarta Sans (UI/body text). Loaded via Google Fonts in
  `index.html`.
- Custom keyframes: `float`, `sway`, `pulseSoft`, `shimmer` — reuse these
  before inventing new ones.
- `.glass` / `.glass-deep` utility classes in `index.css` for glassmorphism;
  reuse via `<GlassCard>`.

## Design decisions worth remembering

- Signature visual is a literal dangling photobooth strip (`PhotoStripHero`),
  not a generic gradient blob — it foreshadows the actual product output.
- "How it works" uses numbered steps (01/02/03) deliberately because it's a
  real three-step sequence, not decorative numbering.
- Typing tagline text is exactly: `Distance means nothing when memories are
  made together ❤️` — do not alter the copy.
- Mobile-first, iOS Safari specifically: 16px min input font-size (prevents
  zoom-on-focus), `100dvh` instead of `100vh`, `env(safe-area-inset-*)`
  via `.safe-top`/`.safe-bottom`, `playsInline` + `muted` + `autoPlay` on all
  `<video>` elements, camera request always triggered from a tap handler.
- `prefers-reduced-motion` is respected (typing effect, global CSS override).
- **"Automatic join" interpretation**: the requirement was "when another
  user opens the room link, they automatically join." There is no host
  approval gate and no manual room-code entry — opening the link goes
  straight into JoinModal (permission → name), and submitting the name
  immediately seats them in the room and starts WebRTC negotiation. iOS
  Safari's requirement that `getUserMedia` be called from a user gesture
  means we can't skip the permission tap entirely and truly auto-join with
  zero interaction — this is the closest compliant interpretation.
- **Identity/reconnect model**: a `clientId` (random UUID) is generated once
  per room per browser tab and stored in `sessionStorage` (not
  `localStorage`, so a second tab on the same device gets its own identity
  rather than colliding). The server keys seat ownership by this `clientId`,
  not `socket.id` — `socket.id` changes on every reconnect, `clientId`
  doesn't. This is what lets a refresh or a brief network drop reclaim the
  same seat instead of registering as a third, room-rejected visitor.
- **Negotiation direction**: host always creates the offer, partner always
  answers. Chosen because it's a fixed two-person room with a clear
  asymmetric role (host/partner) already established by the join flow — no
  need for perfect-negotiation/glare handling.
- **Grace period, not instant removal**: a disconnect (tab backgrounded,
  phone locked, brief wifi drop) does NOT immediately free the seat or end
  the room. `RECONNECT_GRACE_MS` (90s) gives the person a window to
  reconnect and silently resume — the UI shows "Partner Disconnected"
  during this window rather than kicking them out.
- **Poses are server-picked, never client-picked**: if each client rolled
  its own random pose, the two screens could disagree. `server/poses.js` is
  the single source of truth; the pool includes the exact examples from the
  spec (Heart Hands ❤️, Funny Face 😂, Peace ✌️, Finger Heart 🫰, Laugh
  Together 😄, Look Left 👈, Look Right 👉) plus a few originals for variety
  across repeated sessions/retakes.
- **Photos are a composite of both feeds, not just your own camera**: each
  of the 6 captures is a side-by-side diptych of both people's video at
  that instant (drawn via canvas from the local `<video>` + the WebRTC
  remote `<video>`), matching the "photobooth strip of a couple" concept
  rather than two separate single-person galleries.
- **Server decides when to advance, client only reacts**: after a capture,
  the server — not either client — decides when the review window ends and
  the next photo (or completion) begins. This keeps both people rigidly in
  lockstep even if one device's local timers drift slightly; the client's
  only agency is requesting a retake within the window.
- **The strip editor is entirely local/client-side, on purpose**: no new
  server events were added for this phase. Template/filter/color/sticker
  choices live in `Strip.jsx`'s component state and never need to be
  synchronized between the two people — each person can customize and
  download their own copy of the strip independently, which matches how
  real photobooth kiosks work (each person walks away with their own
  print) rather than forcing one shared, contested editing session.
- **The download renders at a higher resolution than the preview, on a
  separate canvas**: the on-screen preview stays at scale=1 for
  responsiveness (no need to push a huge canvas through the DOM/GPU on
  every filter tweak), while the download path renders a fresh offscreen
  canvas at scale=2 only at the moment it's needed. "What you see is what
  you get" is preserved in every way that matters (identical layout, colors,
  filter, stickers, proportions) while the actual file is sharper than the
  screen needs to show.
- **"Retake Photos" clears captured photos immediately, not lazily**: tapping
  it calls `clearPhotos()` before navigating back to the room, rather than
  waiting for a fresh photoshoot to overwrite each slot as it's captured.
  This is what "restarts the entire photo session" means literally — if
  someone retakes and then leaves before finishing a new set of 6, nothing
  from the old session lingers in `CaptureContext`.
- **No sharing functionality was added, deliberately**: Download and Retake
  are the only two actions on the strip page, per explicit requirement. The
  pre-existing `ShareModal.jsx` (native share sheet + QR code for the
  room-invite link, built in the WebRTC phase) is a different feature for a
  different purpose — inviting a partner into a room before any photos
  exist — and continues to work unchanged; it was never touched this phase
  and has no connection to the finished strip.

## Room session lifecycle (`useRoomSession.js`)

On mount, exactly one of three paths runs (guarded so it only ever runs once
per mount via `attemptedAutoRejoin` ref):

1. **Just created it** (`isHost && contextRoomId === roomId`, i.e. we came
   straight from Landing's onboarding flow in the same SPA session) → seat
   is already held server-side from `create-room`; phase → `ready`
   immediately as `role: 'host'`.
2. **Returning visitor** (a `clientId` for this `roomId` exists in
   `sessionStorage` — a refresh, or a tab that got backgrounded) → phase →
   `joining`, silently re-requests the camera and emits `join-room` with the
   stored `clientId`, which the server recognizes as a reconnect rather than
   a new seat request.
3. **Brand-new visitor** (no stored identity) → phase → `need-join`, and we
   proactively `get-room` to pre-check existence/capacity so a dead or full
   link shows an error *before* ever prompting for camera permission.
   `JoinModal` renders; submitting a name triggers the same join-room path
   as above with a freshly generated `clientId`.

`phase` values: `checking | need-join | joining | ready | not-found | full |
error`. `Room.jsx` switches on this to render the right screen. Once
`phase === 'ready'`: the host renders `WaitingScreen` until
`partner.status === 'connected'`, at which point (and for the partner role,
immediately) it renders `LiveRoom`.

Socket-level listeners (`partner-joined`, `partner-reconnected`,
`partner-disconnected`, `partner-left`) update `RoomContext`'s `partner`
state directly. A `socket.io` `reconnect` event re-emits `join-room` with the
stored identity to resync state after the transport itself drops and comes
back (distinct from the *other person* disconnecting).

## Synchronized capture (`photoSession.js` + `usePhotoSession.js` + `useClockSync.js`)

**The core problem**: if each client just started its own local "3, 2, 1"
timer the moment it *received* a "start" message, the two countdowns would
drift apart by however much their network latency differs — one person
could see "Smile" a quarter-second before the other. Two techniques solve
this together:

1. **Server-issued absolute timestamps, not relative delays.** Every
   `photo-cycle` broadcast includes `countdownStartAt` and `captureAt` as
   real epoch milliseconds on the *server's* clock — not "in 3000ms". Both
   clients schedule their local UI transitions to fire *at* that timestamp,
   so a client whose message arrived 100ms late still fires its "3" at the
   correct wall-clock instant, it just has 100ms less lead time to prepare
   the timer — the timer's target never moves.
2. **Clock offset correction (`useClockSync`).** A server timestamp is
   still on the server's clock, which won't exactly match either device's
   system clock. Each client estimates the offset via a lightweight
   Cristian's-algorithm exchange (`clock-sync` socket event, 5 round trips,
   keep the lowest-latency half, average) and converts every server
   timestamp through `toLocalTime()` before scheduling against it.

Combined, these two techniques land the countdown within roughly one video
frame of each other in practice on a normal home/mobile connection — not
laboratory-perfect, but well within what a viewer would perceive as "the
same moment."

**Capture itself never touches the network.** By the time `captureAt`
fires, the partner's video is already playing locally via the existing
WebRTC connection — `captureCompositeFrame()` just draws both `<video>`
elements onto a `<canvas>` and reads back a data URL. No server round trip,
no upload endpoint anywhere in the app: this is what "store images locally
only" means in practice.

**Retake flow.** After `captureAt`, the server waits `SMILE_HOLD_MS` then
enters a `reviewing` state and broadcasts `photo-review` with a
`reviewUntil` deadline. Either person can tap Retake during that window
(`request-retake` with the current `photoIndex`); the server validates it's
still reviewing *that* index, assigns a fresh pose (never repeating the one
just retaken), and restarts the cycle for the same slot. If nobody retakes,
the server itself auto-advances at `reviewUntil` — the client never decides
when to move on, it only reacts, which keeps both people rigidly in sync
even if one of their local timers is imprecise.

**Cancellation.** If either person disconnects or leaves while a session is
active, the server immediately calls `cancelPhotoSession()` (clears all
pending timers, broadcasts `photoshoot-cancelled`) rather than letting a
countdown run for someone whose partner just vanished. Starting again later
begins a fresh session with a newly shuffled set of poses.

## Live room layout (`LiveRoom.jsx`)

- Full-viewport (`h-[100dvh]`), two `VideoTile`s side by side
  (`flex flex-row`, each `flex-1`) — stacks are NOT used; per the spec this
  is side-by-side on all breakpoints, phone included (two narrow columns),
  matching a real photobooth strip's twin-frame look rather than a
  video-call-style stack-on-mobile layout.
- Local tile is mirrored (`scale-x-[-1]`) only when `facingMode === 'user'`
  (front camera) — rear camera is never mirrored, matching how a real camera
  behaves.
- Top bar: logo (dark variant) + `ConnectionQualityBadge`. Overlaid, not in
  document flow, so it doesn't shrink the video stage.
- `PartnerStatusBanner` is a fixed, centered toast independent of the video
  stage stacking context.
- Bottom `CameraControls` bar: switch-camera (hidden entirely if
  `hasMultipleCameras` is false, e.g. most desktops/laptops), Leave (always
  present, red/rose, emits `leave-room` + clears identity + stops camera +
  resets context + navigates home), fullscreen toggle.
- Camera denial banner (`AlertCircle` + "Try again") overlays the top of the
  stage rather than blocking the whole screen — you can still see your
  partner's video and stay in the room with your camera off.

## WebRTC specifics (`useWebRTC.js`)

- STUN only (`stun.l.google.com:19302` + backup) — **no TURN server
  configured**. This works for the large majority of home/mobile networks
  but will fail behind symmetric NATs / restrictive corporate firewalls on
  both ends simultaneously. Documented as a known limitation, not silently
  hidden — see below.
- Renegotiates from scratch (full teardown + new offer) any time
  `partnerConnected` flips from false→true, covering both "partner just
  joined" and "partner just reconnected after a drop."
- ICE candidates that arrive before `setRemoteDescription` has resolved are
  queued (`pendingCandidatesRef`) and flushed right after — handles the
  common race where candidates start trickling in before the answer/offer
  round-trip finishes.
- `quality` is derived from `RTCPeerConnection.getStats()` polled every 3s:
  current round-trip time + inbound video packet loss ratio →
  `excellent | good | poor | unknown`.
- `replaceVideoTrack()` swaps the outgoing `MediaStreamTrack` on the
  existing `RTCRtpSender` in place (no renegotiation) — this is what makes
  front/rear camera switching seamless for the *other* person instead of
  freezing their view during a full reconnect.

## Explicitly NOT built yet (next phases)

- Filters/customization applied per-INDIVIDUAL-photo (currently one filter
  applies to all 6 photos in the strip at once, which matches how every
  reference photobooth app — LumaBooth included — actually works, but is
  worth noting as a deliberate scope boundary, not an oversight).
- Saving/sharing a customization preset, or persisting strip customization
  choices across a visit (each visit to the strip page starts from the
  default template/filter/style — consistent with the app's no-database,
  ephemeral-session philosophy).
- Any sharing functionality of any kind — explicitly excluded by
  requirement, not an oversight: no WhatsApp/Instagram/social integrations,
  no QR codes on the strip page (the *room-invite* QR code in
  `ShareModal.jsx` is a separate, earlier feature for inviting a partner
  into the room and is unrelated to the finished strip), no Copy
  Image/Copy Link, no Web Share API, no cloud upload or online storage of
  any kind. Download and Retake are the only two actions on the strip page.
- TURN server configuration (see WebRTC specifics above).
- Any concept of more than 2 people in a room.
- Session history / being able to revisit a past strip after leaving.

## Premium strip editor architecture (`stripRenderer.js` + `strip/` components)

**One render pipeline, not two — now at two resolutions.** The single
biggest design decision across both this phase and the last:
`renderStripToCanvas()` is called for both the on-screen live preview
(`StripPreview.jsx`, scale=1, in a `useEffect` keyed on every customization
value) and the downloaded file (`createHighResStripCanvas()`, scale=2, on a
brand-new offscreen canvas — see below). Same function, same draw calls,
same options object — the only difference is the scale multiplier. There's
no separate "preview approximation" and no risk of the two drifting apart
as filters/templates evolve, because they're not two implementations to
keep in sync, they're one.

**Downloads render to a separate offscreen canvas, not the visible one.**
`createHighResStripCanvas(options, scale)` creates a fresh
`document.createElement('canvas')` rather than re-rendering the on-screen
preview canvas at a higher resolution in place. This means clicking
Download never causes the visible preview to flicker, resize, or
temporarily show the wrong content while the high-res version is being
prepared — the preview and the in-progress export are two completely
independent canvases the whole time.

**Why scale=2, specifically.** The composite photos captured during the
photoshoot are 1280×720 (see `captureFrame.js` from the previous phase).
Every template's photo frame width at 2x export scale stays at or under
that native resolution (verified: classic 1120px, grid 760px, duo/polaroid
560px — all ≤ 1280px), so doubling the pixel density draws genuinely sharper
pixels rather than upsampling/blurring already-finite source detail. Going
higher (3x+) would start exceeding native resolution on the classic
template and stop paying off.

**The download itself uses `canvas.toBlob()` + a temporary object URL, not
a data: URL.** `downloadStripHighQuality()` in `stripRenderer.js` is the
actual file-save mechanism. `canvas.toDataURL()` (the old
`downloadCanvasAsPng()`, kept but no longer used) builds an entire base64
string synchronously on the main thread and has a documented history of
hitting memory ceilings on mobile Safari for larger images.
`canvas.toBlob()` encodes asynchronously and produces a binary `Blob`
instead of a giant string, which is both faster and more memory-efficient —
the combination that reliably triggers a real "save this file" flow across
iPhone Safari, Android Chrome, desktop Chrome, and desktop Safari. The
object URL is revoked on a short delay (4s) rather than immediately, since
some mobile browsers process the download asynchronously after the
synthetic `<a>` click and revoking too early can cancel it mid-flight.

**Why not html2canvas.** html2canvas ships in `package.json` (it was part
of the project's original tech stack) but isn't used for the download.
html2canvas exists to screenshot *DOM/HTML* — divs, CSS, `<img>` tags —
into a canvas; the strip preview is already a native `<canvas>` element, so
running html2canvas over it would mean screenshotting a canvas, which is
both unnecessary and a known weak spot for that library (documented gaps
around nested `<canvas>` elements, custom webfonts, and canvas blend modes,
particularly on Safari — exactly the three things this strip's filters and
fonts depend on). Drawing straight to canvas and exporting via
`toBlob()` guarantees the file is pixel-identical to what was previewed,
without a second library's rendering quirks in between. This is documented
directly in `stripRenderer.js`'s file header, not just here.

**Error handling lives in the download button's own state machine, not a
separate toast system.** `DownloadButton.jsx`'s `onDownload` prop is just an
async function; if `createHighResStripCanvas` or `downloadStripHighQuality`
throws for any reason (a photo failed to decode, `toBlob` returned `null`,
etc.), the button transitions to its `error` state — a clear inline message
where the button itself becomes the retry action, auto-resetting after
~3.4s. No separate error boundary or global toast queue was needed for
this.

**Filters are just CSS filter strings.** Canvas 2D's `ctx.filter` property
accepts the identical syntax as the CSS `filter` property, so
`stripFilters.js` defines each look exactly once and it's reused for the
canvas render, the filter-chip thumbnail `<img>`, and (implicitly, since
it's the same render call) the export. Some filters also layer a translucent
color "tint" via `ctx.globalCompositeOperation` (overlay/multiply/soft-light)
after the filtered draw — plain CSS filter functions can shift existing
hues but can't add a genuine color wash, which is what separates a
photobooth-app-style "Pink" or "Warm" grade from a basic Instagram-style
brightness/saturation tweak.

**Templates are pure layout math, decoupled from drawing — and now
scale-aware.** `stripTemplates.js` has zero canvas calls — each template
function just returns frame rectangles, rotations, a footer text area, and
decorative-icon anchor points, all at a base scale of 1. `computeLayout(key,
scale)` then uniformly multiplies every pixel-space number (never rotation
degrees) to produce the same layout at any pixel density. `stripRenderer.js`
is the only file that turns that geometry into pixels, at whatever scale it
was asked for. This split means adding a 5th template later is purely a
layout-math exercise, no drawing code to touch, and it stays correct at
export resolution for free.

**Stickers use percentage coordinates, not pixels.** A sticker's position is
stored as `{ xPct, yPct }` (0–1 range) rather than absolute canvas pixels, so
switching templates mid-edit (different canvas dimensions per template) —
or rendering the same sticker set at export scale, which is a *different*
canvas size than the preview — keeps every placed sticker in the same
relative spot instead of clipping or drifting off-canvas.

**Sticker interaction is Pointer Events, not separate mouse/touch
handlers.** One set of `onPointerDown/Move/Up` handlers unifies mouse,
touch, and pen input — the same code path that makes dragging a sticker
work on desktop Chrome also works on iPhone Safari and Android Chrome,
satisfying the "optimize for iPhone Safari, Android Chrome, Desktop Chrome"
bar carried over from the WebRTC phase (now extended to Desktop Safari for
the download specifically — see the toBlob discussion above). Tap-vs-drag
is disambiguated by a movement threshold (see `StripPreview.jsx`): pointerup
with no meaningful movement on an existing sticker removes it; pointerup
with no movement on empty canvas places the currently selected palette
sticker; any real movement is treated as a drag and commits live.

**Fonts are explicitly loaded before text is drawn.** Canvas text silently
falls back to a default font if a webfont hasn't finished rasterizing yet,
even if its `<link>` stylesheet has loaded — `stripRenderer.js` awaits
`document.fonts.load()` for the active font/weight before any `fillText`
call, so the exported strip reliably uses the chosen font instead of
occasionally shipping a Times New Roman fallback on a cold cache.

## Known limitations (by design, not oversights)

- No TURN server → WebRTC may fail to connect on some restrictive networks.
  Would need a TURN provider (e.g. a coturn deployment or a hosted service)
  added to `ICE_SERVERS` in `useWebRTC.js` — deliberately out of scope until
  asked for, since it typically requires a paid service or self-hosted infra.
- Rooms are in-memory only — a server restart drops all active rooms,
  connections, and any in-progress photoshoot. Consistent with the
  "no database" requirement.
- Captured photos live in `CaptureContext` (React state, above the router)
  for the lifetime of the browser tab — a hard refresh clears them, same as
  the room identity in sessionStorage. This is intentional: "store images
  locally only" is interpreted as "never leaves the device," not "persists
  forever," and matches the project's no-database philosophy.
- The synchronized countdown's accuracy depends on `useClockSync`'s offset
  estimate, which itself depends on a stable-ish round trip during the
  5-sample sync. On a connection with very erratic latency (rapidly
  changing RTT, not just high RTT), the offset estimate could be off by
  more than usual — the countdown would still complete correctly for both
  people, just with slightly less precise simultaneity than on a typical
  connection.
- Canvas 2D's `filter` property (used for all 10 strip filters) and
  multiply/overlay/soft-light blend modes (used for filter tints) require a
  reasonably modern browser engine. This is a non-issue on the browsers this
  project targets (current iPhone Safari, Android Chrome, desktop Chrome all
  support both), but would degrade to an unfiltered image on a very old
  browser rather than erroring.
- Strip customization (template/filter/colors/stickers) is per-visit state,
  not persisted — navigating away and back to the strip page resets to the
  defaults. Consistent with the project's no-database philosophy; flagged
  here so it's a known choice, not a surprise.
- `canvas.toBlob()` and `document.fonts.load()` (both required for the
  download pipeline) need a reasonably modern browser — universally
  supported on current iPhone Safari, Android Chrome, desktop Chrome, and
  desktop Safari, which is the explicit support target, but a very old
  browser without `toBlob` falls back to the data-URL path
  (`downloadCanvasAsPng`), which has the memory caveats described above.
- The download filename strips everything except ASCII word characters
  (`lovelapse-{names}-{roomId}.png`) for maximum compatibility across
  download managers/file systems — an accented or non-Latin name is
  simplified rather than reproduced verbatim in the filename (the names as
  drawn *on* the strip image itself are unaffected, this only concerns the
  saved file's name on disk).

## How to run locally

```bash
# Terminal 1
cd server && cp .env.example .env && npm install && npm run dev

# Terminal 2
cd client && cp .env.example .env && npm install && npm run dev
```

Client runs on `http://localhost:5173`, server on `http://localhost:4000`.
To test two-person joining locally, open the room link in a second
tab/window (or on a second device on the same network, using your machine's
LAN IP instead of `localhost` for both `VITE_SERVER_URL` and the URL you
open) — the joining tab will render `JoinModal` and connect via WebRTC to
the first. Once both are connected, either side can tap "Start Photoshoot"
to trigger the synchronized countdown; after all 6 photos, both tabs
auto-navigate to `/room/:roomId/strip`, where each person can independently
customize (template, filter, background, border, font, stickers) and
download their own copy of the strip.

## Solo Photobooth mode (added, Couple mode untouched)

Landing page's "Open Photobooth" now opens `ModeSelectModal` first (Solo vs
Couple) instead of going straight into `OnboardingModal`. Choosing Couple
continues into the exact same onboarding/room/WebRTC flow as before,
byte-for-byte unchanged. Choosing Solo reuses `OnboardingModal` too (same
component, a different `onComplete` callback that skips room creation
entirely and just navigates to `/solo`).

New, additive-only files: `pages/Solo.jsx` (mirrors `LiveRoom.jsx`'s layout
with a single camera tile, no WebRTC/partner), `hooks/useSoloPhotoSession.js`
(same state shape as `usePhotoSession.js` so `CaptureOverlay.jsx` is reused
unchanged, but timers run locally off `Date.now()` instead of
server-broadcast timestamps — no socket involved at all), `utils/soloPoses.js`
(client-side copy of the server's pose pool, since Solo has no server
session to pick poses for it), and `ModeSelectModal.jsx`.

Small backward-compatible additions to shared files: `captureFrame.js`
gained `captureSingleFrame()` (a new export, single-camera photo instead of
a two-camera diptych) alongside the untouched `captureCompositeFrame()`.
`CameraControls.jsx` gained an optional `leaveLabel` prop defaulting to the
exact previous value, so Couple mode's rendered output is identical.
`Strip.jsx` now derives its "back"/retake target and download filename
from an optional `roomId` (falls back to `/solo` / `'solo'` when absent) —
Couple mode always has a `roomId`, so its behavior is unchanged; this is
what lets one strip editor serve both modes without duplicating it.

QR code sharing was removed from `ShareModal.jsx` per request — Copy Link
and the native share sheet are untouched. The `qrcode.react` dependency was
removed from `client/package.json` since nothing imports it anymore.
