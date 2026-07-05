import { useCallback, useEffect, useRef, useState } from 'react'
import { socket, connectSocket, emitWithAck } from '../lib/socket'
import { useRoomContext } from '../context/RoomContext.jsx'
import { useCameraContext } from '../context/CameraContext.jsx'
import {
  getStoredIdentity,
  setStoredIdentity,
  getOrCreateClientId,
  clearStoredIdentity,
} from '../utils/identity.js'

/**
 * Owns the full lifecycle of "being in this room": figuring out whether we
 * just created it, are silently reclaiming our seat after a refresh, or
 * need to show a join screen to a brand-new visitor — then keeps that seat
 * alive across socket reconnects and tracks the partner's presence.
 *
 * phase:
 *   'checking'    — working out which of the above this is
 *   'need-join'   — brand new visitor, render the join UI
 *   'joining'     — join/rejoin request in flight
 *   'ready'       — we hold a confirmed seat in the room
 *   'not-found'   — room doesn't exist (expired / bad link)
 *   'full'        — room already has two people in it
 *   'error'       — couldn't reach the server (including an ack that never
 *                   arrived — every server round trip here is timeout-guarded
 *                   via emitWithAck, so this phase can never hang forever)
 */
export function useRoomSession(roomId) {
  const { setUserName, setIsHost, partner, setPartner } = useRoomContext()
  const { requestCamera, status: cameraStatus } = useCameraContext()

  const [phase, setPhase] = useState('checking')
  const [role, setRole] = useState(null)
  const [joinError, setJoinError] = useState(null)
  const [socketConnected, setSocketConnected] = useState(socket.connected)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [roomPreview, setRoomPreview] = useState(null) // { hostName } for the join screen

  const attemptedAutoRejoin = useRef(false)
  const mountedRef = useRef(true)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const applyPartnerFromServer = useCallback(
    (serverPartner) => {
      if (serverPartner) {
        setPartner({ name: serverPartner.name, status: serverPartner.connected ? 'connected' : 'disconnected' })
      } else {
        setPartner({ name: null, status: 'none' })
      }
    },
    [setPartner]
  )

  // --- Determine entry path on mount ----------------------------------
  useEffect(() => {
    if (attemptedAutoRejoin.current) return
    attemptedAutoRejoin.current = true

    connectSocket()

    const identity = getStoredIdentity(roomId)
    if (identity) {
      // Either we just created this room (Landing already stored our
      // identity before navigating here) or we're returning to it — a page
      // refresh, a brief disconnect, or simply coming back from the strip
      // page after a photoshoot. In every case we re-emit join-room with
      // our stored clientId so the server always hands back fresh, current
      // partner state instead of us assuming nothing changed while we were
      // away.
      setPhase('joining')
      ;(async () => {
        if (cameraStatus !== 'granted') await requestCamera()
        const res = await emitWithAck('join-room', { roomId, name: identity.name, clientId: identity.clientId })
        if (!mountedRef.current) return
        if (res?.ok) {
          setRole(res.role)
          setIsHost(res.role === 'host')
          setUserName(identity.name)
          applyPartnerFromServer(res.partner)
          setPhase('ready')
        } else if (res?.reason === 'not-found') {
          clearStoredIdentity(roomId)
          setPhase('not-found')
        } else if (res?.reason === 'full') {
          setPhase('full')
        } else {
          // Covers both an explicit server error and a timed-out ack
          // (res === null) — either way we can't confirm the seat, so we
          // surface it rather than leaving the person on a spinner forever.
          setPhase('error')
        }
      })()
      return
    }

    setPhase('need-join')
    emitWithAck('get-room', { roomId }).then((res) => {
      if (!mountedRef.current) return
      if (!res) {
        // Ack timed out — the server is unreachable. Treat the same as
        // "couldn't confirm this room exists" rather than leaving the
        // join screen silently unconfirmed forever.
        setPhase('error')
        return
      }
      if (!res.exists) {
        setPhase('not-found')
      } else {
        setRoomPreview({ hostName: res.hostName })
        if (res.hasPartner) setPhase('full')
      }
    })
  }, [roomId, cameraStatus, requestCamera, setIsHost, setUserName, applyPartnerFromServer])

  // --- Join as a brand-new visitor -------------------------------------
  const joinRoom = useCallback(
    async (name) => {
      setJoinError(null)
      setPhase('joining')
      await requestCamera()
      // Camera denial doesn't block joining the room/seeing your partner —
      // it's surfaced separately in the live room UI once seated.
      connectSocket()
      const clientId = getOrCreateClientId(roomId)
      const res = await emitWithAck('join-room', { roomId, name, clientId })
      if (!mountedRef.current) return
      if (res?.ok) {
        setStoredIdentity(roomId, { clientId, role: res.role, name })
        setRole(res.role)
        setIsHost(res.role === 'host')
        setUserName(name)
        applyPartnerFromServer(res.partner)
        setPhase('ready')
      } else if (res?.reason === 'not-found') {
        setPhase('not-found')
      } else if (res?.reason === 'full') {
        setPhase('full')
      } else {
        setJoinError('Could not join the room. Check your connection and try again.')
        setPhase('need-join')
      }
    },
    [roomId, requestCamera, setIsHost, setUserName, applyPartnerFromServer]
  )

  const leaveRoom = useCallback(() => {
    socket.emit('leave-room', { roomId })
    clearStoredIdentity(roomId)
  }, [roomId])

  // --- Partner presence + socket connection events ----------------------
  useEffect(() => {
    function onPartnerJoined({ name }) {
      setPartner({ name, status: 'connected' })
    }
    function onPartnerReconnected({ name }) {
      setPartner((p) => ({ name: name || p.name, status: 'connected' }))
    }
    function onPartnerDisconnected() {
      setPartner((p) => ({ ...p, status: 'disconnected' }))
    }
    function onPartnerLeft() {
      setPartner({ name: null, status: 'none' })
    }
    function onConnect() {
      setSocketConnected(true)
      setIsReconnecting(false)
    }
    function onDisconnect() {
      setSocketConnected(false)
    }
    function onReconnectAttempt() {
      setIsReconnecting(true)
    }
    async function onReconnected() {
      // After the transport reconnects, reclaim our seat so the server's
      // room state and our local state agree again.
      const identity = getStoredIdentity(roomId)
      if (identity) {
        const res = await emitWithAck('join-room', { roomId, name: identity.name, clientId: identity.clientId })
        if (mountedRef.current && res?.ok) applyPartnerFromServer(res.partner)
      }
      if (mountedRef.current) setIsReconnecting(false)
    }

    socket.on('partner-joined', onPartnerJoined)
    socket.on('partner-reconnected', onPartnerReconnected)
    socket.on('partner-disconnected', onPartnerDisconnected)
    socket.on('partner-left', onPartnerLeft)
    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.io.on('reconnect_attempt', onReconnectAttempt)
    socket.io.on('reconnect', onReconnected)

    return () => {
      socket.off('partner-joined', onPartnerJoined)
      socket.off('partner-reconnected', onPartnerReconnected)
      socket.off('partner-disconnected', onPartnerDisconnected)
      socket.off('partner-left', onPartnerLeft)
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.io.off('reconnect_attempt', onReconnectAttempt)
      socket.io.off('reconnect', onReconnected)
    }
  }, [roomId, setPartner, applyPartnerFromServer])

  return {
    phase,
    role,
    joinError,
    cameraStatus,
    socketConnected,
    isReconnecting,
    partner,
    roomPreview,
    joinRoom,
    leaveRoom,
  }
}
