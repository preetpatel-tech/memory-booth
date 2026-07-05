import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, ArrowRight, Loader2, AlertCircle, Heart } from 'lucide-react'
import GlassCard from '../common/GlassCard.jsx'
import Button from '../common/Button.jsx'
import { useCameraContext } from '../../context/CameraContext.jsx'

/**
 * Orchestrates the "Open Photobooth" flow:
 *   1. explain + request camera permission
 *   2. collect the user's name
 *   3. hand off to onComplete({ name, stream }) so the caller can create
 *      the room and move to the next screen.
 */
export default function OnboardingModal({ onClose, onComplete }) {
  const [step, setStep] = useState('permission') // permission | name | submitting
  const [name, setName] = useState('')
  const [submitError, setSubmitError] = useState(null)
  const { stream, status, error, requestCamera } = useCameraContext()

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && step !== 'submitting') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [step, onClose])

  async function handleAllow() {
    const result = await requestCamera()
    if (result) setStep('name')
  }

  async function handleSubmitName(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    setSubmitError(null)
    setStep('submitting')
    try {
      const result = await onComplete({ name: trimmed, stream })
      // onComplete navigates away on success; if it instead reports the
      // server was unreachable, drop back to the name step with a clear
      // message rather than silently continuing into a room that doesn't
      // actually exist on the server.
      if (result && result.ok === false) {
        setSubmitError(result.message || 'Could not reach the server. Check your connection and try again.')
        setStep('name')
      }
    } catch {
      setSubmitError('Something went wrong creating your room. Please try again.')
      setStep('name')
    }
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Set up your photobooth room"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-sm p-0 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => { if (e.target === e.currentTarget && step !== 'submitting') onClose() }}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        className="w-full sm:max-w-md"
      >
        <GlassCard deep className="p-7 pb-9 sm:p-8 rounded-b-none sm:rounded-[28px] safe-bottom">
          <AnimatePresence mode="wait">
            {step === 'permission' && (
              <motion.div key="permission" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
                <div className="mx-auto mb-5 w-16 h-16 rounded-full bg-rose/15 flex items-center justify-center">
                  <Camera className="text-rose-deep" size={28} />
                </div>
                <h3 className="font-display text-2xl mb-2">Let's turn on your camera</h3>
                <p className="text-ink-soft text-sm leading-relaxed mb-6">
                  LoveLapse needs camera access so your partner can see you live and you can take photos together. Nothing is recorded without you pressing the shutter.
                </p>

                {status === 'denied' && error && (
                  <div className="flex items-start gap-2 text-left bg-rose/10 text-rose-deep text-sm rounded-xl p-3 mb-5">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                {status === 'unsupported' && error && (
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
                <button onClick={onClose} className="mt-4 text-sm text-ink-soft hover:text-ink underline-offset-4 hover:underline">
                  Not now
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
                  Your partner will see this name when they join your room.
                </p>
                {submitError && (
                  <div className="flex items-start gap-2 text-left bg-rose/10 text-rose-deep text-sm rounded-xl p-3 mb-5">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}
                <form onSubmit={handleSubmitName}>
                  <input
                    autoFocus
                    id="host-name-input"
                    name="hostName"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    aria-label="Your name"
                    maxLength={24}
                    className="w-full rounded-2xl border border-ink/10 bg-white/80 px-5 py-3.5 text-base placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 focus:ring-rose mb-5"
                  />
                  <Button full size="lg" type="submit" icon={ArrowRight} iconPosition="right" disabled={!name.trim()}>
                    Create our room
                  </Button>
                </form>
              </motion.div>
            )}

            {step === 'submitting' && (
              <motion.div key="submitting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-6">
                <Loader2 className="mx-auto animate-spin text-rose-deep mb-4" size={32} />
                <p className="font-display text-xl">Setting up your room…</p>
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>
      </motion.div>
    </motion.div>
  )
}
