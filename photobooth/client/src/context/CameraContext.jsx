import { createContext, useContext } from 'react'
import { useCamera } from '../hooks/useCamera.js'

const CameraContext = createContext(null)

/**
 * The local media stream is requested from inside the onboarding modal, but
 * needs to keep playing on the Room/Waiting screen after that modal unmounts
 * and we navigate away. Owning the useCamera() instance up here — above the
 * router — means the stream's lifecycle is tied to the app, not to whichever
 * component happened to request it.
 */
export function CameraProvider({ children }) {
  const camera = useCamera()
  return <CameraContext.Provider value={camera}>{children}</CameraContext.Provider>
}

export function useCameraContext() {
  const ctx = useContext(CameraContext)
  if (!ctx) throw new Error('useCameraContext must be used within a CameraProvider')
  return ctx
}
