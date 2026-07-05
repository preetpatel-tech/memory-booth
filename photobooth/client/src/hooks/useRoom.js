import { useCallback, useState } from 'react'
import { socket, connectSocket } from '../lib/socket'
import { generateRoomId } from '../utils/generateRoomId'

/**
 * Creates a private room on the signaling server. If the server doesn't
 * answer in time (e.g. not running yet during local frontend-only dev),
 * we fall back to an optimistic client-generated id so the UI flow still
 * works end to end — the server is the source of truth once connected.
 * `serverConfirmed: false` means the room only exists locally, so a
 * partner's link won't actually resolve until the server is reachable.
 */
export function useRoom() {
  const [creating, setCreating] = useState(false)

  const createRoom = useCallback((hostName, clientId) => {
    setCreating(true)
    return new Promise((resolve) => {
      let settled = false
      const fallbackTimer = setTimeout(() => {
        if (!settled) {
          settled = true
          setCreating(false)
          resolve({ roomId: generateRoomId(), serverConfirmed: false })
        }
      }, 4000)

      try {
        connectSocket()
        socket.emit('create-room', { hostName, clientId }, (response) => {
          if (settled) return
          settled = true
          clearTimeout(fallbackTimer)
          setCreating(false)
          if (response && response.roomId) {
            resolve({ roomId: response.roomId, serverConfirmed: true })
          } else {
            resolve({ roomId: generateRoomId(), serverConfirmed: false })
          }
        })
      } catch {
        if (!settled) {
          settled = true
          clearTimeout(fallbackTimer)
          setCreating(false)
          resolve({ roomId: generateRoomId(), serverConfirmed: false })
        }
      }
    })
  }, [])

  return { createRoom, creating }
}
