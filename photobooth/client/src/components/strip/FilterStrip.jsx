import { FILTERS } from '../../utils/stripFilters.js'

export default function FilterStrip({ thumbnailSrc, activeFilter, onSelect }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft mb-2 px-1">Filter</p>
      <div className="flex gap-3 overflow-x-auto pb-2 px-1 -mx-1 scrollbar-thin">
        {FILTERS.map((f) => {
          const active = f.key === activeFilter
          return (
            <button
              key={f.key}
              onClick={() => onSelect(f.key)}
              className={`no-tap-highlight shrink-0 flex flex-col items-center gap-1.5 transition ${
                active ? '' : 'opacity-80 hover:opacity-100'
              }`}
            >
              <span
                className={`block w-14 h-14 rounded-2xl overflow-hidden border-2 ${
                  active ? 'border-rose-deep shadow-glow' : 'border-white/70'
                }`}
              >
                {thumbnailSrc ? (
                  <img
                    src={thumbnailSrc}
                    alt={f.label}
                    className="w-full h-full object-cover"
                    style={{ filter: f.css || 'none' }}
                  />
                ) : (
                  <span className="block w-full h-full bg-ink/10" />
                )}
              </span>
              <span className={`text-[11px] font-medium ${active ? 'text-rose-deep' : 'text-ink-soft'}`}>
                {f.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
