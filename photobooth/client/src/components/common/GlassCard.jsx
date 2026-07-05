
export default function GlassCard({ children, className = '', deep = false, as: Tag = 'div', ...props }) {
  return (
    <Tag
      className={`${deep ? 'glass-deep' : 'glass'} rounded-[28px] shadow-glass ${className}`}
      {...props}
    >
      {children}
    </Tag>
  )
}
