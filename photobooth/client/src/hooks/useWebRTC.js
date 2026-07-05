import { useCallback, useEffect, useRef, useState } from 'react'
import { socket } from '../lib/socket'

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

/**
 * Manages the RTCPeerConnection between the two people in a room.
 *
 * Negotiation pattern: the host always initiates. Whenever the partner's
 * presence flips to "connected" (first join, or a reconnect after a drop),
 * the host tears down any previous connection and creates a fresh offer.
 * The partner side only ever reacts to an incoming offer — it never
 * initiates — which keeps the negotiation logic one-directional and easy
 * to reason about for a two-person room.
 */
export function useWebRTC({ roomId, role, localStream, partnerConnected }) {
  const [remoteStream, setRemoteStream] = useState(null)
  const [connectionState, setConnectionState] = useState('idle') // idle | connecting | connected | failed | disconnected
  const [quality, setQuality] = useState('unknown') // unknown | excellent | good | poor

  const pcRef = useRef(null)
  const statsIntervalRef = useRef(null)
  const pendingCandidatesRef = useRef([])
  const localStreamRef = useRef(localStream)
  localStreamRef.current = localStream
  const mountedRef = useRef(true)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const startStatsPolling = useCallback((pc) => {
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current)
    statsIntervalRef.current = setInterval(async () => {
      // Guard against a stray tick resolving after this exact connection
      // has already been torn down/replaced (e.g. a reconnect started
      // mid-poll) — without this check, stale stats from an old, closed
      // connection could briefly overwrite the quality badge for a
      // brand-new one.
      if (pcRef.current !== pc) return
      try {
        const stats = await pc.getStats()
        if (pcRef.current !== pc || !mountedRef.current) return
        let rtt = null
        let packetsLost = 0
        let packetsReceived = 0
        stats.forEach((report) => {
          if (report.type === 'candidate-pair' && report.state === 'succeeded' && report.currentRoundTripTime != null) {
            rtt = report.currentRoundTripTime
          }
          if (report.type === 'inbound-rtp' && report.kind === 'video') {
            packetsLost = report.packetsLost || 0
            packetsReceived = report.packetsReceived || 0
          }
        })
        const total = packetsReceived + packetsLost
        const lossRatio = total > 0 ? packetsLost / total : 0
        if (rtt == null) {
          setQuality('unknown')
        } else if (rtt < 0.15 && lossRatio < 0.02) {
          setQuality('excellent')
        } else if (rtt < 0.4 && lossRatio < 0.08) {
          setQuality('good')
        } else {
          setQuality('poor')
        }
      } catch {
        // transient — getStats can briefly fail mid-renegotiation
      }
    }, 3000)
  }, [])

  const teardown = useCallback(() => {
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current)
      statsIntervalRef.current = null
    }
    if (pcRef.current) {
      const pc = pcRef.current
      pc.onicecandidate = null
      pc.ontrack = null
      pc.onconnectionstatechange = null
      try {
        pc.close()
      } catch {
        // already closed
      }
      pcRef.current = null
    }
    pendingCandidatesRef.current = []
    if (mountedRef.current) {
      setRemoteStream(null)
      setConnectionState('idle')
      setQuality('unknown')
    }
  }, [])

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current)
      })
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket.emit('webrtc-ice-candidate', { roomId, candidate: e.candidate })
      }
    }

    pc.ontrack = (e) => {
      // Identity check: ignore late track events from a connection that's
      // since been superseded (see startStatsPolling's comment for the
      // same class of race during a fast reconnect).
      if (pcRef.current !== pc || !mountedRef.current) return
      setRemoteStream(e.streams[0] || null)
    }

    pc.onconnectionstatechange = () => {
      if (pcRef.current !== pc || !mountedRef.current) return
      const state = pc.connectionState
      if (state === 'connected') setConnectionState('connected')
      else if (state === 'connecting' || state === 'new') setConnectionState('connecting')
      else if (state === 'failed') setConnectionState('failed')
      else if (state === 'disconnected') setConnectionState('disconnected')
      else if (state === 'closed') setConnectionState('idle')
    }

    pcRef.current = pc
    startStatsPolling(pc)
    return pc
  }, [roomId, startStatsPolling])

  // Host initiates whenever the partner becomes (re)connected.
  useEffect(() => {
    if (!partnerConnected || role !== 'host') return
    let cancelled = false
    ;(async () => {
      teardown()
      const pc = createPeerConnection()
      setConnectionState('connecting')
      try {
        const offer = await pc.createOffer()
        if (cancelled || pcRef.current !== pc) return
        await pc.setLocalDescription(offer)
        if (!cancelled && pcRef.current === pc) {
          socket.emit('webrtc-offer', { roomId, sdp: pc.localDescription })
        }
      } catch {
        if (!cancelled && pcRef.current === pc && mountedRef.current) setConnectionState('failed')
      }
    })()
    return () => {
      cancelled = true
    }
    // teardown/createPeerConnection are stable across the life of a roomId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partnerConnected, role, roomId])

  // Either side: tear the peer connection down once the partner is gone.
  useEffect(() => {
    if (!partnerConnected) teardown()
  }, [partnerConnected, teardown])

  // Signaling listeners (offer/answer/ICE) — present regardless of role,
  // since only the non-initiating side will ever actually receive an offer.
  useEffect(() => {
    async function flushPendingCandidates(pc) {
      for (const candidate of pendingCandidatesRef.current) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate))
        } catch {
          // ignore a candidate that's no longer valid for this generation
        }
      }
      pendingCandidatesRef.current = []
    }

    async function handleOffer({ sdp }) {
      teardown()
      const pc = createPeerConnection()
      setConnectionState('connecting')
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp))
        if (pcRef.current !== pc) return
        await flushPendingCandidates(pc)
        const answer = await pc.createAnswer()
        if (pcRef.current !== pc) return
        await pc.setLocalDescription(answer)
        if (pcRef.current === pc) {
          socket.emit('webrtc-answer', { roomId, sdp: pc.localDescription })
        }
      } catch {
        if (pcRef.current === pc && mountedRef.current) setConnectionState('failed')
      }
    }

    async function handleAnswer({ sdp }) {
      const pc = pcRef.current
      if (!pc) return
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp))
        if (pcRef.current !== pc) return
        await flushPendingCandidates(pc)
      } catch {
        if (pcRef.current === pc && mountedRef.current) setConnectionState('failed')
      }
    }

    async function handleIceCandidate({ candidate }) {
      const pc = pcRef.current
      if (!pc || !pc.remoteDescription) {
        pendingCandidatesRef.current.push(candidate)
        return
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate))
      } catch {
        // ignore
      }
    }

    socket.on('webrtc-offer', handleOffer)
    socket.on('webrtc-answer', handleAnswer)
    socket.on('webrtc-ice-candidate', handleIceCandidate)
    return () => {
      socket.off('webrtc-offer', handleOffer)
      socket.off('webrtc-answer', handleAnswer)
      socket.off('webrtc-ice-candidate', handleIceCandidate)
    }
  }, [roomId, createPeerConnection, teardown])

  useEffect(() => () => teardown(), [teardown])

  /** Swap the outgoing video track in place — used after switching cameras. */
  const replaceVideoTrack = useCallback(async (newTrack) => {
    const pc = pcRef.current
    if (!pc || !newTrack) return
    const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video')
    if (sender) {
      try {
        await sender.replaceTrack(newTrack)
      } catch {
        // best-effort — local preview still updates even if this fails
      }
    }
  }, [])

  return { remoteStream, connectionState, quality, replaceVideoTrack }
}
