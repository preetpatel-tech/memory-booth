import { useParams, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { SearchX, Users, ServerCrash, Loader2 } from 'lucide-react'
import AnimatedBackground from '../components/landing/AnimatedBackground.jsx'
import FloatingHearts from '../components/landing/FloatingHearts.jsx'
import WaitingScreen from '../components/room/WaitingScreen.jsx'
import LiveRoom from '../components/room/LiveRoom.jsx'
import RoomStatusCard from '../components/room/RoomStatusCard.jsx'
import JoinModal from '../components/modals/JoinModal.jsx'
import { useRoomContext } from '../context/RoomContext.jsx'
import { useCameraContext } from '../context/CameraContext.jsx'
import { useCaptureContext } from '../context/CaptureContext.jsx'
import { useRoomSession } from '../hooks/useRoomSession.js'

export default function Room() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { userName, resetRoom } = useRoomContext()
  const { stream, stopCamera } = useCameraContext()
  const { clearPhotos } = useCaptureContext()

  const {
    phase,
    role,
    joinError,
    partner,
    roomPreview,
    joinRoom,
    leaveRoom,
  } = useRoomSession(roomId)

  const shareUrl = `${window.location.origin}/room/${roomId}`

  function handleLeave() {
    leaveRoom()
    stopCamera()
    resetRoom()
    clearPhotos()
    navigate('/')
  }

  if (phase === 'checking') {
    return (
      <div className="relative min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-5">
        <AnimatedBackground />
        <Loader2 className="animate-spin text-rose-deep" size={32} aria-hidden="true" />
        <p className="font-display text-xl text-ink-soft">Finding your room…</p>
      </div>
    )
  }

  // A returning visitor (stored identity) goes straight from 'checking' to
  // 'joining' silently — no JoinModal was ever shown, so a full-page
  // spinner is the right treatment. Someone actively submitting the
  // JoinModal form also passes through 'joining', but roomPreview is only
  // ever set by the interactive need-join path — using it to distinguish
  // the two keeps JoinModal mounted (with its own inline spinner via the
  // `joining` prop) instead of unmounting it mid-submission and losing
  // whatever the person had just typed.
  if (phase === 'joining' && !roomPreview) {
    return (
      <div className="relative min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-5">
        <AnimatedBackground />
        <Loader2 className="animate-spin text-rose-deep" size={32} aria-hidden="true" />
        <p className="font-display text-xl text-ink-soft">Joining your room…</p>
      </div>
    )
  }

  if (phase === 'not-found') {
    return (
      <div className="relative min-h-[100dvh]">
        <AnimatedBackground />
        <RoomStatusCard
          icon={SearchX}
          title="This room doesn't exist"
          body="The link may have expired or been typed incorrectly. Start a new room to create a fresh one."
          onAction={() => navigate('/')}
        />
      </div>
    )
  }

  if (phase === 'full') {
    return (
      <div className="relative min-h-[100dvh]">
        <AnimatedBackground />
        <RoomStatusCard
          icon={Users}
          title="This room is already full"
          body="Two people are already sharing this photobooth. Ask them to send you a new link, or start your own room."
          onAction={() => navigate('/')}
        />
      </div>
    )
  }

  if (phase === 'error') {
    return (
      <div className="relative min-h-[100dvh]">
        <AnimatedBackground />
        <RoomStatusCard
          icon={ServerCrash}
          title="Couldn't reach the room"
          body="Check your connection and try opening the link again."
          onAction={() => navigate('/')}
        />
      </div>
    )
  }

  if (phase === 'need-join' || phase === 'joining') {
    return (
      <div className="relative min-h-[100dvh]">
        <AnimatedBackground />
        <FloatingHearts count={8} />
        <AnimatePresence>
          <JoinModal
            hostName={roomPreview?.hostName}
            onJoin={joinRoom}
            joinError={joinError}
            joining={phase === 'joining'}
          />
        </AnimatePresence>
      </div>
    )
  }

  // phase === 'ready'
  const showLiveRoom = partner.status === 'connected' || role === 'partner'

  if (showLiveRoom) {
    return (
      <LiveRoom
        roomId={roomId}
        role={role}
        userName={userName}
        partner={partner}
        onLeave={handleLeave}
      />
    )
  }

  return (
    <div className="relative min-h-[100dvh]">
      <AnimatedBackground />
      <FloatingHearts count={8} />
      <WaitingScreen
        userName={userName}
        shareUrl={shareUrl}
        stream={stream}
        onLeave={handleLeave}
      />
    </div>
  )
}
