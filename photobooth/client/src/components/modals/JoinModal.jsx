import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, ArrowRight, Loader2, AlertCircle, Heart } from 'lucide-react'
import GlassCard from '../common/GlassCard.jsx'
import Button from '../common/Button.jsx'
import { useCameraContext } from '../../context/CameraContext.jsx'

/**
 * Mirrors OnboardingModal's permission → name steps, but for someone who
 * opened an existing room link rather than starting a brand-new room.
 * Camera denial doesn't block joining — they can still see their partner
 * and join the room, just without sending their own video.
 */
export default function JoinModal({ hostName, onJoin, joinError, joining }) {
  const [step, setStep] = useState('permission')
  const [name, setName] = useState('')
  const { status, error, requestCamera } = useCameraContext()

  async function handleAllow() {
    await requestCamera()
    setStep('name')
  }

  function handleSkip() {
    setStep('name')
  }

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onJoin(trimmed)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Join room"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-sm p-0 sm:p-6"
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        className="w-full sm:max-w-md"
      >
        <GlassCard deep className="p-7 pb-9 sm:p-8 rounded-b-none sm:rounded-[28px] safe-bottom">
          <AnimatePresence mode="wait">
            {step === 'permission' && (
              <motion.div key="permission" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
                <div className="mx-auto mb-5 w-16 h-16 rounded-full bg-rose/15 flex items-center justify-center">
                  <Heart className="text-rose-deep fill-rose-deep" size={26} />
                </div>
                <h3 className="font-display text-2xl mb-2">
                  {hostName ? `${hostName} is waiting for you` : "You've been invited"}
                </h3>
                <p className="text-ink-soft text-sm leading-relaxed mb-6">
                  Turn on your camera so they can see you the moment you join.
                </p>

                {status === 'denied' && error && (
                  <div className="flex items-start gap-2 text-left bg-rose/10 text-rose-deep text-sm rounded-xl p-3 mb-5">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <Button
                  full
                  size="lg"
                  icon={status === 'requesting' ? Loader2 : Camera}
                  disabled={status === 'requesting'}
                  onClick={handleAllow}
                  className={status === 'requesting' ? '[&>svg]:animate-spin' : ''}
                >
                  {status === 'requesting' ? 'Requesting access…' : 'Allow camera access'}
                </Button>
                <button onClick={handleSkip} className="mt-4 text-sm text-ink-soft hover:text-ink underline-offset-4 hover:underline">
                  Join without camera
                </button>
              </motion.div>
            )}

            {step === 'name' && (
              <motion.div key="name" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="mx-auto mb-5 w-16 h-16 rounded-full bg-rose/15 flex items-center justify-center">
                  <Heart className="text-rose-deep fill-rose-deep" size={26} />
                </div>
                <h3 className="font-display text-2xl mb-2 text-center">What should we call you?</h3>
                <p className="text-ink-soft text-sm leading-relaxed mb-6 text-center">
                  {hostName ? `${hostName} will see this name when you join.` : 'Your partner will see this name when you join.'}
                </p>

                {joinError && (
                  <div className="flex items-start gap-2 text-left bg-rose/10 text-rose-deep text-sm rounded-xl p-3 mb-5">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{joinError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <input
                    autoFocus
                    id="partner-name-input"
                    name="partnerName"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    aria-label="Your name"
                    maxLength={24}
                    className="w-full rounded-2xl border border-ink/10 bg-white/80 px-5 py-3.5 text-base placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 focus:ring-rose mb-5"
                  />
                  <Button
                    full
                    size="lg"
                    type="submit"
                    icon={joining ? Loader2 : ArrowRight}
                    iconPosition="right"
                    disabled={!name.trim() || joining}
                    className={joining ? '[&>svg]:animate-spin' : ''}
                  >
                    {joining ? 'Joining…' : 'Join the room'}
                  </Button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>
      </motion.div>
    </div>
  )
}
