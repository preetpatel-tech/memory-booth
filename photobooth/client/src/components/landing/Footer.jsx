import { Heart } from 'lucide-react'
import Logo from '../common/Logo.jsx'

export default function Footer() {
  return (
    <footer className="relative z-10 px-5 py-10 border-t border-ink/5">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <Logo size="sm" />
        <p className="text-xs text-ink-soft flex items-center gap-1.5">
          Made for the ones who count the miles
          <Heart size={12} className="text-rose-deep fill-rose-deep" />
        </p>
      </div>
    </footer>
  )
}
