import { motion } from 'framer-motion'
import { Link2, Video, Download } from 'lucide-react'
import GlassCard from '../common/GlassCard.jsx'

const STEPS = [
  {
    n: '01',
    icon: Link2,
    title: 'Open a room & share the link',
    body: 'Tap "Open Photobooth," tell us your name, and we\'ll create a private room just for the two of you.',
  },
  {
    n: '02',
    icon: Video,
    title: 'See each other, live',
    body: 'Your partner opens the link, your cameras connect, and you\'re face to face — wherever you both are.',
  },
  {
    n: '03',
    icon: Download,
    title: 'Snap a strip & keep it forever',
    body: 'Count down together, strike a pose, and download a photo strip you both can keep.',
  },
]

export default function HowItWorks() {
  return (
    <section className="relative z-10 px-5 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12 sm:mb-16">
          <span className="text-xs font-semibold tracking-[0.2em] uppercase text-rose-deep">How it works</span>
          <h2 className="font-display text-3xl sm:text-4xl mt-3">Three steps, zero distance</h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-5 sm:gap-6">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: i * 0.12 }}
            >
              <GlassCard className="p-6 sm:p-7 h-full">
                <div className="flex items-center justify-between mb-5">
                  <span className="font-display text-3xl text-rose/40">{step.n}</span>
                  <span className="w-11 h-11 rounded-2xl bg-rose/15 flex items-center justify-center">
                    <step.icon size={20} className="text-rose-deep" />
                  </span>
                </div>
                <h3 className="font-display text-xl mb-2">{step.title}</h3>
                <p className="text-ink-soft text-sm leading-relaxed">{step.body}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
