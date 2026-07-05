import { motion } from 'framer-motion'

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-rose to-rose-deep text-cream-soft shadow-glow hover:shadow-[0_0_55px_rgba(226,137,154,0.5)]',
  secondary:
    'bg-white/70 text-ink border border-ink/10 hover:bg-white',
  ghost:
    'bg-transparent text-ink-soft hover:text-ink underline-offset-4 hover:underline',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  iconPosition = 'left',
  full = false,
  disabled = false,
  ...props
}) {
  const sizes = {
    sm: 'text-sm px-4 py-2.5 rounded-full gap-1.5',
    md: 'text-base px-6 py-3.5 rounded-full gap-2',
    lg: 'text-lg px-8 py-4.5 rounded-full gap-2.5',
  }

  return (
    <motion.button
      whileTap={{ scale: disabled ? 1 : 0.96 }}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      disabled={disabled}
      className={`no-tap-highlight font-body font-semibold inline-flex items-center justify-center transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${sizes[size]} ${full ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {Icon && iconPosition === 'left' && <Icon className="shrink-0" size={size === 'lg' ? 22 : 18} />}
      {children}
      {Icon && iconPosition === 'right' && <Icon className="shrink-0" size={size === 'lg' ? 22 : 18} />}
    </motion.button>
  )
}
