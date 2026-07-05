import { useEffect, useState } from 'react'

const FULL_TEXT = 'Distance means nothing when memories are made together ❤️'

/**
 * Classic typewriter effect. Respects prefers-reduced-motion by rendering
 * the full string immediately for users who've asked for less motion.
 */
export default function TypingHeadline({ className = '' }) {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setDisplayed(FULL_TEXT)
      setDone(true)
      return
    }

    let i = 0
    const interval = setInterval(() => {
      i += 1
      setDisplayed(FULL_TEXT.slice(0, i))
      if (i >= FULL_TEXT.length) {
        clearInterval(interval)
        setDone(true)
      }
    }, 42)

    return () => clearInterval(interval)
  }, [])

  return (
    <p className={`font-script text-rose-deep ${className}`}>
      {displayed}
      <span
        className={`inline-block w-[2px] h-[0.9em] bg-rose-deep ml-1 align-middle ${done ? 'animate-pulse-soft' : 'opacity-100'}`}
        aria-hidden="true"
      />
    </p>
  )
}
