import { createContext, useContext, useState, useCallback, useMemo } from 'react'

const CaptureContext = createContext(null)

/**
 * Holds the captured photo strip in memory (data URLs) for the lifetime of
 * the SPA session — never sent to the server, never written to disk beyond
 * whatever the browser does internally for a data: URL. This is what "store
 * images locally only" means in practice: the composite frames are drawn
 * from local <video> elements straight into a canvas and kept in React
 * state, no upload endpoint exists anywhere in this app.
 */
export function CaptureProvider({ children }) {
  const [photos, setPhotos] = useState(Array(6).fill(null)) // dataURL | null per slot

  const setPhoto = useCallback((index, dataUrl) => {
    setPhotos((prev) => {
      const next = [...prev]
      next[index] = dataUrl
      return next
    })
  }, [])

  const clearPhotos = useCallback(() => {
    setPhotos(Array(6).fill(null))
  }, [])

  const value = useMemo(() => ({ photos, setPhoto, clearPhotos }), [photos, setPhoto, clearPhotos])

  return <CaptureContext.Provider value={value}>{children}</CaptureContext.Provider>
}

export function useCaptureContext() {
  const ctx = useContext(CaptureContext)
  if (!ctx) throw new Error('useCaptureContext must be used within a CaptureProvider')
  return ctx
}
