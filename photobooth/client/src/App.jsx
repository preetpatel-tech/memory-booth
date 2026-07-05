import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import Landing from './pages/Landing.jsx'

// Room and Strip pull in WebRTC, Socket.IO event wiring, and the full
// canvas-based strip renderer/editor — none of which a visitor still on
// the marketing landing page needs yet. Lazy-loading them means the
// initial bundle a first-time visitor downloads is just the landing page
// itself; the heavier code only loads once someone actually starts a
// room, splitting it into separate chunks fetched on demand.
const Room = lazy(() => import('./pages/Room.jsx'))
const Strip = lazy(() => import('./pages/Strip.jsx'))
const Solo = lazy(() => import('./pages/Solo.jsx'))

function RouteFallback() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-cream">
      <Loader2 className="animate-spin text-rose-deep" size={32} aria-label="Loading" />
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/room/:roomId" element={<Room />} />
        <Route path="/room/:roomId/strip" element={<Strip />} />
        <Route path="/solo" element={<Solo />} />
        <Route path="/solo/strip" element={<Strip />} />
      </Routes>
    </Suspense>
  )
}
