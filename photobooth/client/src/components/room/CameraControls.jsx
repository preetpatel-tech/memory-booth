import { SwitchCamera, Maximize, Minimize, LogOut, Loader2, Camera } from 'lucide-react'

export default function CameraControls({
  onSwitchCamera,
  switching,
  canSwitchCamera,
  onToggleFullscreen,
  isFullscreen,
  canToggleFullscreen,
  onLeave,
  onStartPhotoshoot,
  canStartPhotoshoot,
  startingPhotoshoot,
  sessionActive,
  leaveLabel = 'Leave room',
}) {
  return (
    <div className="absolute bottom-0 inset-x-0 z-30 flex flex-col items-center gap-3 px-4 pb-5 pt-10 bg-gradient-to-t from-ink/70 to-transparent safe-bottom">
      {canStartPhotoshoot && !sessionActive && (
        <button
          onClick={onStartPhotoshoot}
          disabled={startingPhotoshoot}
          className="no-tap-highlight inline-flex items-center gap-2 bg-gradient-to-r from-rose to-rose-deep text-white font-semibold text-sm sm:text-base px-6 py-3.5 rounded-full shadow-glow active:scale-95 transition disabled:opacity-60"
        >
          {startingPhotoshoot ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
          {startingPhotoshoot ? 'Starting…' : 'Start Photoshoot'}
        </button>
      )}

      {!sessionActive && (
        <div className="flex items-center justify-center gap-3 sm:gap-4">
          {canSwitchCamera && (
            <button
              onClick={onSwitchCamera}
              disabled={switching}
              aria-label="Switch camera"
              className="no-tap-highlight w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-white/25 active:scale-95 transition disabled:opacity-50"
            >
              {switching ? <Loader2 size={20} className="animate-spin" /> : <SwitchCamera size={20} />}
            </button>
          )}

          <button
            onClick={onLeave}
            aria-label={leaveLabel}
            className="no-tap-highlight px-5 h-12 rounded-full bg-rose-deep text-white font-semibold text-sm flex items-center gap-2 hover:bg-rose active:scale-95 transition shadow-glow"
          >
            <LogOut size={18} /> Leave
          </button>

          {canToggleFullscreen && (
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="no-tap-highlight w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-white/25 active:scale-95 transition"
            >
              {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
            </button>
          )}
        </div>
      )}

      {sessionActive && (
        <button
          onClick={onLeave}
          aria-label={leaveLabel}
          className="no-tap-highlight pointer-events-auto px-4 h-10 rounded-full bg-ink/50 backdrop-blur-md text-white/90 font-medium text-xs flex items-center gap-1.5 active:scale-95 transition"
        >
          <LogOut size={14} /> Leave
        </button>
      )}
    </div>
  )
}
