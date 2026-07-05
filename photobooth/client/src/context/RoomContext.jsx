import { createContext, useContext, useState, useCallback, useMemo } from 'react'

const RoomContext = createContext(null)

export function RoomProvider({ children }) {
  const [roomId, setRoomId] = useState(null)
  const [userName, setUserName] = useState('')
  const [isHost, setIsHost] = useState(false)
  // partner: { name, status } where status is 'none' | 'connected' | 'disconnected'
  const [partner, setPartner] = useState({ name: null, status: 'none' })

  const resetRoom = useCallback(() => {
    setRoomId(null)
    setIsHost(false)
    setPartner({ name: null, status: 'none' })
  }, [])

  const value = useMemo(
    () => ({
      roomId,
      setRoomId,
      userName,
      setUserName,
      isHost,
      setIsHost,
      partner,
      setPartner,
      resetRoom,
    }),
    [roomId, userName, isHost, partner, resetRoom]
  )

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>
}

export function useRoomContext() {
  const ctx = useContext(RoomContext)
  if (!ctx) throw new Error('useRoomContext must be used within a RoomProvider')
  return ctx
}
