import { useCallback, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, RotateCcw } from 'lucide-react'
import VideoTile from '../components/room/VideoTile.jsx'
import CameraControls from '../components/room/CameraControls.jsx'
import CaptureOverlay from '../components/room/CaptureOverlay.jsx'
import Logo from '../components/common/Logo.jsx'
import { useCameraContext } from '../context/CameraContext.jsx'
import { useCaptureContext } from '../context/CaptureContext.jsx'
import { useRoomContext } from '../context/RoomContext.jsx'
import { useFullscreen } from '../hooks/useFullscreen.js'
import { useSoloPhotoSession } from '../hooks/useSoloPhotoSession.js'
import { captureSingleFrame } from '../utils/captureFrame.js'
import { playShutterSound, primeShutterAudio } from '../utils/shutterSound.js'
import { pickPoses, pickReplacementPose } from '../utils/soloPoses.js'

/**
 * Solo Photobooth — the same camera experience, countdown, pose
 * suggestions, flash, shutter sound, and capture overlay as Couple mode's
 * LiveRoom, just for one person: a single camera tile instead of
 * side-by-side, and the countdown is driven entirely locally
 * (useSoloPhotoSession) instead of by the server, since there's no
 * partner to stay in sync with.
 */
export default function Solo() {
  const containerRef = useRef(null)
  const localVideoRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const [flashActive, setFlashActive] = useState(false)

  // Set during the mode-select → onboarding flow on the landing page. Falls
  // back gracefully (e.g. a direct refresh on this route) since Solo mode
  // has no server-backed identity to reload from.
  const { setUserName: setRoomUserName } = useRoomContext()
  const userName = location.state?.userName || 'You'

  const {
    stream,
    status: cameraStatus,
    error: cameraError,
    facingMode,
    switching,
    hasMultipleCameras,
    requestCamera,
    switchCamera,
  } = useCameraContext()
  const { setPhoto, clearPhotos, photos } = useCaptureContext()

  const { isFullscreen, toggle: toggleFullscreen, supported: fullscreenSupported } = useFullscreen(containerRef)

  const handleCaptureMoment = useCallback(
    (photoIndex) => {
      const dataUrl = captureSingleFrame({
        video: localVideoRef.current,
        mirror: facingMode === 'user',
      })
      setPhoto(photoIndex, dataUrl)
      playShutterSound()
      setFlashActive(true)
      setTimeout(() => setFlashActive(false), 220)
    },
    [facingMode, setPhoto]
  )

  const handlePhotoshootComplete = useCallback(() => {
    navigate('/solo/strip')
  }, [navigate])

  const session = useSoloPhotoSession({
    onCaptureMoment: handleCaptureMoment,
    onComplete: handlePhotoshootComplete,
    pickPoses,
    pickReplacementPose,
  })

  async function handleSwitchCamera() {
    await switchCamera()
  }

  function handleStartPhotoshoot() {
    primeShutterAudio()
    clearPhotos()
    // Strip.jsx reads the solo caption from RoomContext's userName (see
    // Strip.jsx's namesLine fallback) — this is the one small, deliberate
    // touch point between Solo mode and the otherwise couple-only context,
    // reusing the existing fallback rather than adding a parallel field.
    setRoomUserName(userName)
    session.startPhotoshoot()
  }

  function handleLeave() {
    clearPhotos()
    navigate('/')
  }

  const cameraDenied = cameraStatus === 'denied' || cameraStatus === 'unsupported'
  const canStartPhotoshoot = cameraStatus === 'granted' && !session.sessionActive

  return (
    <div ref={containerRef} className="relative w-full h-[100dvh] bg-ink overflow-hidden flex flex-col">
      {/* top bar */}
      <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-4 pt-4 safe-top pointer-events-none">
        <div className="pointer-events-auto bg-ink/40 backdrop-blur-md rounded-full px-3 py-1.5">
          <Logo size="sm" dark />
        </div>
        <span className="pointer-events-auto text-xs font-semibold text-white/90 bg-ink/50 backdrop-blur-sm px-3 py-1.5 rounded-full">
          Solo Photobooth
        </span>
      </div>

      {cameraDenied && (
        <div className="absolute top-16 inset-x-4 z-30 flex items-start gap-2 bg-rose-deep/95 text-white text-sm rounded-2xl p-3.5 shadow-soft">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium">{cameraError || 'Camera access is unavailable.'}</p>
            <button
              onClick={() => requestCamera()}
              className="inline-flex items-center gap-1.5 mt-2 font-semibold underline underline-offset-2"
            >
              <RotateCcw size={14} /> Try again
            </button>
          </div>
        </div>
      )}

      {session.startError && !session.sessionActive && (
        <div className="absolute top-16 inset-x-4 z-30 flex items-start gap-2 bg-ink/80 text-white text-sm rounded-2xl p-3.5 shadow-soft">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p>{session.startError}</p>
        </div>
      )}

      {/* single camera stage */}
      <div className="flex-1 flex flex-row w-full h-full">
        <VideoTile
          ref={localVideoRef}
          stream={stream}
          name={userName}
          isLocal
          mirror={facingMode === 'user'}
          cameraDenied={cameraDenied}
          className="flex-1"
        />
      </div>

      <CaptureOverlay session={session} flashActive={flashActive} onRetake={session.retake} photos={photos} />

      <CameraControls
        onSwitchCamera={handleSwitchCamera}
        switching={switching}
        canSwitchCamera={hasMultipleCameras && !cameraDenied}
        onToggleFullscreen={toggleFullscreen}
        isFullscreen={isFullscreen}
        canToggleFullscreen={fullscreenSupported}
        onLeave={handleLeave}
        leaveLabel="Leave"
        onStartPhotoshoot={handleStartPhotoshoot}
        canStartPhotoshoot={canStartPhotoshoot}
        startingPhotoshoot={session.starting}
        sessionActive={session.sessionActive}
      />
    </div>
  )
}
