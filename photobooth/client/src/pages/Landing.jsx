import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import AnimatedBackground from '../components/landing/AnimatedBackground.jsx'
import FloatingHearts from '../components/landing/FloatingHearts.jsx'
import Hero from '../components/landing/Hero.jsx'
import HowItWorks from '../components/landing/HowItWorks.jsx'
import Footer from '../components/landing/Footer.jsx'
import ModeSelectModal from '../components/modals/ModeSelectModal.jsx'
import OnboardingModal from '../components/modals/OnboardingModal.jsx'
import { useRoomContext } from '../context/RoomContext.jsx'
import { useRoom } from '../hooks/useRoom.js'
import { randomId, setStoredIdentity } from '../utils/identity.js'

// flowStep: null | 'mode' | 'couple' | 'solo'
export default function Landing() {
  const [flowStep, setFlowStep] = useState(null)
  const { setRoomId, setUserName, setIsHost } = useRoomContext()
  const { createRoom } = useRoom()
  const navigate = useNavigate()

  async function handleCoupleComplete({ name }) {
    // Generate the identity up front so the id we send with create-room is
    // the exact same one we persist for this room — the reconnect flow in
    // useRoomSession relies on that match to reclaim the host seat after a
    // refresh or network blip.
    const clientId = randomId()
    const { roomId, serverConfirmed } = await createRoom(name, clientId)

    if (!serverConfirmed) {
      // The server never acknowledged room creation (unreachable/offline).
      // Proceeding would drop the person into a room that doesn't actually
      // exist server-side, which would immediately dead-end on a confusing
      // "room not found" screen — report the failure back to the modal
      // instead so they get a clear, actionable message right where they are.
      return { ok: false, message: "Couldn't reach the server. Check your connection and try again." }
    }

    setUserName(name)
    setIsHost(true)
    setStoredIdentity(roomId, { clientId, role: 'host', name })
    setRoomId(roomId)
    navigate(`/room/${roomId}`)
    return { ok: true }
  }

  // Solo mode never talks to the server at all — just take the name and go
  // straight into the local-only capture flow.
  function handleSoloComplete({ name }) {
    navigate('/solo', { state: { userName: name } })
    return { ok: true }
  }

  return (
    <div className="relative min-h-[100dvh]">
      <AnimatedBackground />
      <FloatingHearts />

      <Hero onStart={() => setFlowStep('mode')} />
      <HowItWorks />
      <Footer />

      <AnimatePresence>
        {flowStep === 'mode' && (
          <ModeSelectModal
            onClose={() => setFlowStep(null)}
            onSelectSolo={() => setFlowStep('solo')}
            onSelectCouple={() => setFlowStep('couple')}
          />
        )}
        {flowStep === 'couple' && (
          <OnboardingModal onClose={() => setFlowStep(null)} onComplete={handleCoupleComplete} />
        )}
        {flowStep === 'solo' && (
          <OnboardingModal onClose={() => setFlowStep(null)} onComplete={handleSoloComplete} />
        )}
      </AnimatePresence>
    </div>
  )
}
