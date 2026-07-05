import { useState } from 'react'
import { Copy, Check, Share2, Link2 } from 'lucide-react'
import { copyToClipboard } from '../../utils/clipboard.js'
import GlassCard from '../common/GlassCard.jsx'
import Button from '../common/Button.jsx'

export default function ShareModal({ shareUrl }) {
  const [copied, setCopied] = useState(false)
  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share

  async function handleCopy() {
    const ok = await copyToClipboard(shareUrl)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  async function handleShare() {
    try {
      await navigator.share({
        title: 'Join me on LoveLapse 💕',
        text: 'Come take photos with me — tap to join our private photobooth room.',
        url: shareUrl,
      })
    } catch {
      // user cancelled the share sheet — no action needed
    }
  }

  return (
    <GlassCard deep className="p-6 sm:p-7 w-full max-w-md mx-auto">
      <div className="flex items-center gap-2 mb-4">
        <Link2 size={18} className="text-rose-deep" />
        <h3 className="font-display text-lg">Invite your partner</h3>
      </div>

      <div className="flex items-center gap-2 bg-white/70 border border-ink/10 rounded-2xl px-4 py-3 mb-4">
        <p className="flex-1 truncate text-sm text-ink-soft font-medium">{shareUrl}</p>
        <button
          onClick={handleCopy}
          aria-label="Copy link"
          className="no-tap-highlight shrink-0 inline-flex items-center gap-1.5 text-rose-deep font-semibold text-sm px-3 py-1.5 rounded-full hover:bg-rose/10 transition-colors"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {canNativeShare && (
        <Button full variant="secondary" icon={Share2} onClick={handleShare}>
          Share link
        </Button>
      )}
    </GlassCard>
  )
}
