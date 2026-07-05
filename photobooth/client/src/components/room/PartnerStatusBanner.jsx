import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, WifiOff } from 'lucide-react'

/**
 * Shows "Partner Connected ❤️" briefly when they join/reconnect, and a
 * persistent "Partner Disconnected" banner while they're away (it clears
 * itself the moment they reconnect or status resets to 'none').
 */
export default function PartnerStatusBanner({ partner }) {
  const [showConnected, setShowConnected] = useState(false)
  const [prevStatus, setPrevStatus] = useState(partner.status)

  useEffect(() => {
    if (partner.status === 'connected' && prevStatus !== 'connected') {
      setShowConnected(true)
      const t = setTimeout(() => setShowConnected(false), 3200)
      return () => clearTimeout(t)
    }
    setPrevStatus(partner.status)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partner.status])

  useEffect(() => {
    setPrevStatus(partner.status)
  }, [partner.status])

  return (
    <div className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-40 pointer-events-none safe-top">
      <AnimatePresence>
        {showConnected && (
          <motion.div
            key="connected"
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="flex items-center gap-2 bg-rose-deep text-white font-semibold text-sm px-4 py-2.5 rounded-full shadow-glow"
          >
            <Heart size={15} className="fill-white" />
            Partner Connected
          </motion.div>
        )}
        {partner.status === 'disconnected' && (
          <motion.div
            key="disconnected"
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="flex items-center gap-2 bg-ink text-white font-semibold text-sm px-4 py-2.5 rounded-full shadow-soft"
          >
            <WifiOff size={15} />
            Partner Disconnected — waiting for them to come back…
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
