import { Heart } from 'lucide-react'

export default function Logo({ size = 'md', className = '', dark = false }) {
  const textSize = size === 'lg' ? 'text-2xl' : 'text-lg'
  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-rose/15">
        <Heart size={16} className="text-rose-deep fill-rose-deep" />
      </span>
      <span className={`font-display font-semibold tracking-tight ${textSize} ${dark ? 'text-white' : 'text-ink'}`}>
        Love<span className={dark ? 'text-rose-light' : 'text-rose-deep'}>Lapse</span>
      </span>
    </div>
  )
}
