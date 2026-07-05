import { Wifi, WifiOff, Loader2 } from 'lucide-react'

const CONFIG = {
  excellent: { bars: 3, color: 'text-green-500', label: 'Excellent' },
  good: { bars: 2, color: 'text-gold', label: 'Good' },
  poor: { bars: 1, color: 'text-rose-deep', label: 'Weak' },
  unknown: { bars: 0, color: 'text-ink-soft', label: 'Connecting' },
}

export default function ConnectionQualityBadge({ quality = 'unknown', connectionState = 'idle', className = '' }) {
  if (connectionState === 'failed' || connectionState === 'disconnected') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-ink/60 text-white backdrop-blur-sm ${className}`}>
        <WifiOff size={13} /> Reconnecting…
      </span>
    )
  }

  if (connectionState === 'connecting' || connectionState === 'idle') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-ink/60 text-white backdrop-blur-sm ${className}`}>
        <Loader2 size={13} className="animate-spin" /> Connecting…
      </span>
    )
  }

  const cfg = CONFIG[quality] || CONFIG.unknown

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-ink/60 text-white backdrop-blur-sm ${className}`}>
      <Wifi size={13} className={cfg.color} />
      {cfg.label}
    </span>
  )
}
