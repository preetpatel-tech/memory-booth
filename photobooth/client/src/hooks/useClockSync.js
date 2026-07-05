import { useCallback, useEffect, useRef, useState } from 'react'
import { socket, emitWithAck } from '../lib/socket'

const SAMPLE_COUNT = 5
const RESYNC_INTERVAL_MS = 30000

/**
 * Estimates the offset between this browser's clock and the server's clock
 * (Cristian's algorithm: send a timestamp, measure round-trip time, assume
 * the server's clock read the midpoint of the round trip). Averaging a few
 * samples and keeping the lowest-latency ones smooths out normal jitter.
 *
 * This is what lets two different phones, each with a slightly different
 * system clock and a different network path to the server, both convert a
 * single server-issued "captureAt" timestamp into the correct moment on
 * their own local clock — which is the whole trick behind the synchronized
 * countdown landing at the same instant for both people.
 */
export function useClockSync() {
  const [offset, setOffset] = useState(0)
  const [synced, setSynced] = useState(false)
  const offsetRef = useRef(0)

  const runSync = useCallback(() => {
    if (!socket.connected) return
    const samples = []
    let completed = 0

    async function takeSample() {
      const clientSentAt = Date.now()
      const res = await emitWithAck('clock-sync', clientSentAt, 3000)
      const clientReceivedAt = Date.now()
      if (res) {
        const rtt = clientReceivedAt - clientSentAt
        const estimatedOffset = res.serverTime - (clientSentAt + clientReceivedAt) / 2
        samples.push({ rtt, offset: estimatedOffset })
      }
      completed += 1
      if (completed < SAMPLE_COUNT) {
        takeSample()
      } else if (samples.length) {
        // Trust the sample(s) with the lowest round-trip time — least
        // network jitter, most accurate offset estimate.
        samples.sort((a, b) => a.rtt - b.rtt)
        const best = samples.slice(0, Math.max(1, Math.ceil(samples.length / 2)))
        const avg = best.reduce((sum, s) => sum + s.offset, 0) / best.length
        offsetRef.current = avg
        setOffset(avg)
        setSynced(true)
      }
    }
    takeSample()
  }, [])

  useEffect(() => {
    if (socket.connected) runSync()
    socket.on('connect', runSync)
    const interval = setInterval(runSync, RESYNC_INTERVAL_MS)
    return () => {
      socket.off('connect', runSync)
      clearInterval(interval)
    }
  }, [runSync])

  /** Convert a server-issued timestamp into this device's local clock. */
  const toLocalTime = useCallback((serverTimestamp) => serverTimestamp - offsetRef.current, [])

  return { offset, synced, toLocalTime }
}
