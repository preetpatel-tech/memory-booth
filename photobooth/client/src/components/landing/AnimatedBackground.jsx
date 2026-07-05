
// Soft, slow-moving gradient blobs that sit behind everything else.
// Pure CSS animation (not framer-motion) since it just needs to loop forever
// and shouldn't ever block the main thread for interaction work.
export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-20 overflow-hidden bg-cream">
      <div className="absolute inset-0 bg-grain opacity-[0.035] mix-blend-multiply pointer-events-none" />
      <div className="absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-blush/70 blur-3xl animate-float-slow" />
      <div className="absolute top-1/3 -right-32 w-[32rem] h-[32rem] rounded-full bg-rose-light/50 blur-3xl animate-float-med" />
      <div className="absolute bottom-0 left-1/4 w-[26rem] h-[26rem] rounded-full bg-gold-light/40 blur-3xl animate-float-fast" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cream/40 to-cream" />
    </div>
  )
}
