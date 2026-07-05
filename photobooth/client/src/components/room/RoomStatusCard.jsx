import GlassCard from '../common/GlassCard.jsx'
import Button from '../common/Button.jsx'

export default function RoomStatusCard({ icon: Icon, title, body, actionLabel = 'Back to LoveLapse', onAction }) {
  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center px-5">
      <GlassCard deep className="max-w-sm w-full p-7 text-center">
        {Icon && (
          <div className="mx-auto mb-5 w-14 h-14 rounded-full bg-rose/15 flex items-center justify-center">
            <Icon className="text-rose-deep" size={26} />
          </div>
        )}
        <h2 className="font-display text-2xl mb-2">{title}</h2>
        <p className="text-ink-soft text-sm mb-6">{body}</p>
        <Button full onClick={onAction}>{actionLabel}</Button>
      </GlassCard>
    </div>
  )
}
