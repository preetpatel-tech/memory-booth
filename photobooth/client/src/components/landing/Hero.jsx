import { motion } from 'framer-motion'
import { Camera, Sparkles } from 'lucide-react'
import Button from '../common/Button.jsx'
import Logo from '../common/Logo.jsx'
import TypingHeadline from './TypingHeadline.jsx'
import PhotoStripHero from './PhotoStripHero.jsx'

export default function Hero({ onStart }) {
  return (
    <header className="relative z-10 flex flex-col items-center px-5 pt-7 pb-16 sm:pt-9 sm:pb-24 safe-top">
      <nav className="w-full max-w-6xl flex items-center justify-between mb-10 sm:mb-16">
        <Logo />
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase text-rose-deep bg-rose/10 px-3 py-1.5 rounded-full">
          <Sparkles size={13} /> For couples, anywhere
        </span>
      </nav>

      <div className="w-full max-w-6xl grid sm:grid-cols-2 gap-10 sm:gap-6 items-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="text-center sm:text-left"
        >
          <h1 className="font-display font-medium text-[2.6rem] leading-[1.08] sm:text-6xl sm:leading-[1.05] tracking-tight mb-5">
            A photobooth for two,
            <br />
            <span className="text-gradient-rose italic">no matter the distance.</span>
          </h1>

          <TypingHeadline className="text-lg sm:text-xl mb-8 min-h-[3.5rem] sm:min-h-[2rem] max-w-md mx-auto sm:mx-0" />

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-4 justify-center sm:justify-start">
            <Button size="lg" icon={Camera} onClick={onStart}>
              Open Photobooth
            </Button>
          </div>

          <p className="text-xs text-ink-soft mt-5 max-w-xs mx-auto sm:mx-0">
            No sign-up. No app to install. Just a link you share with the one you love.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: 'easeOut' }}
          className="flex justify-center"
        >
          <PhotoStripHero />
        </motion.div>
      </div>
    </header>
  )
}
