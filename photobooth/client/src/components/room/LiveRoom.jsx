import { useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, RotateCcw } from 'lucide-react'
import VideoTile from './VideoTile.jsx'
import CameraControls from './CameraControls.jsx'
import ConnectionQualityBadge from './ConnectionQualityBadge.jsx'
import PartnerStatusBanner from './PartnerStatusBanner.jsx'
import CaptureOverlay from './CaptureOverlay.jsx'
import Logo from '../common/Logo.jsx'
import { useCameraContext } from '../../context/CameraContext.jsx'
import { useCaptureContext } from '../../context/CaptureContext.jsx'
import { useWebRTC } from '../../hooks/useWebRTC.js'
import { useFullscreen } from '../../hooks/useFullscreen.js'
import { usePhotoSession } from '../../hooks/usePhotoSession.js'
import { captureCompositeFrame } from '../../utils/captureFrame.js'
import { playShutterSound, primeShutterAudio } from '../../utils/shutterSound.js'

export default function LiveRoom({ roomId, role, userName, partner, onLeave }) {
  const containerRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const navigate = useNavigate()
  const [flashActive, setFlashActive] = useState(false)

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

  const partnerConnected = partner.status === 'connected'

  const { remoteStream, connectionState, quality, replaceVideoTrack } = useWebRTC({
    roomId,
    role,
    localStream: stream,
    partnerConnected,
  })

  const { isFullscreen, toggle: toggleFullscreen, supported: fullscreenSupported } = useFullscreen(containerRef)

  const handleCaptureMoment = useCallback(
    (photoIndex) => {
      const dataUrl = captureCompositeFrame({
        localVideo: localVideoRef.current,
        remoteVideo: remoteVideoRef.current,
        mirrorLocal: facingMode === 'user',
      })
      setPhoto(photoIndex, dataUrl)
      playShutterSound()
      setFlashActive(true)
      setTimeout(() => setFlashActive(false), 220)
    },
    [facingMode, setPhoto]
  )

  const handlePhotoshootComplete = useCallback(() => {
    navigate(`/room/${roomId}/strip`)
  }, [navigate, roomId])

  const session = usePhotoSession({
    roomId,
    onCaptureMoment: handleCaptureMoment,
    onComplete: handlePhotoshootComplete,
  })

  async function handleSwitchCamera() {
    const newStream = await switchCamera()
    if (newStream) {
      const newTrack = newStream.getVideoTracks()[0]
      await replaceVideoTrack(newTrack)
    }
  }

  function handleStartPhotoshoot() {
    primeShutterAudio()
    clearPhotos()
    session.startPhotoshoot()
  }

  const cameraDenied = cameraStatus === 'denied' || cameraStatus === 'unsupported'
  const canStartPhotoshoot = partnerConnected && connectionState === 'connected' && !session.sessionActive

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[100dvh] bg-ink overflow-hidden flex flex-col"
    >
      <PartnerStatusBanner partner={partner} />

      {/* top bar */}
      <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-4 pt-4 safe-top pointer-events-none">
        <div className="pointer-events-auto bg-ink/40 backdrop-blur-md rounded-full px-3 py-1.5">
          <Logo size="sm" dark />
        </div>
        <div className="pointer-events-auto">
          <ConnectionQualityBadge quality={quality} connectionState={partnerConnected ? connectionState : 'idle'} />
        </div>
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

      {/* side-by-side video stage */}
      <div className="flex-1 flex flex-row w-full h-full">
        <VideoTile
          ref={localVideoRef}
          stream={stream}
          name={`${userName} (you)`}
          isLocal
          mirror={facingMode === 'user'}
          cameraDenied={cameraDenied}
          className="flex-1 border-r border-white/10"
        />
        <VideoTile
          ref={remoteVideoRef}
          stream={partnerConnected ? remoteStream : null}
          name={partner.name}
          waitingLabel={partnerConnected ? 'Connecting to your partner…' : 'Waiting for your partner…'}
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
        onLeave={onLeave}
        onStartPhotoshoot={handleStartPhotoshoot}
        canStartPhotoshoot={canStartPhotoshoot}
        startingPhotoshoot={session.starting}
        sessionActive={session.sessionActive}
      />
    </div>
  )
}
