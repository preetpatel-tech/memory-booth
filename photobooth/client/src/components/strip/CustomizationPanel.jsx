import { useState } from 'react'
import { LayoutTemplate, Palette, Type, Sparkles, Check, X } from 'lucide-react'
import { TEMPLATES } from '../../utils/stripTemplates.js'
import {
  STRIP_BACKGROUNDS,
  BORDER_STYLES,
  BORDER_COLOR_PRESETS,
  TEXT_COLOR_PRESETS,
  STICKER_CHOICES,
} from '../../utils/stripBackgrounds.js'
import { STRIP_FONTS } from '../../utils/stripFonts.js'

const TABS = [
  { key: 'template', label: 'Layout', icon: LayoutTemplate },
  { key: 'style', label: 'Style', icon: Palette },
  { key: 'text', label: 'Text', icon: Type },
  { key: 'stickers', label: 'Stickers', icon: Sparkles },
]

function isLight(hex) {
  const c = hex.replace('#', '')
  const r = parseInt(c.substring(0, 2), 16)
  const g = parseInt(c.substring(2, 4), 16)
  const b = parseInt(c.substring(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 170
}

function SwatchButton({ color, active, onClick, size = 'md' }) {
  const dims = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'
  return (
    <button
      onClick={onClick}
      aria-label={color}
      className={`no-tap-highlight shrink-0 ${dims} rounded-full border-2 flex items-center justify-center transition active:scale-90 ${
        active ? 'border-rose-deep shadow-glow' : 'border-white/70'
      }`}
      style={{ backgroundColor: color }}
    >
      {active && (
        <Check size={14} className="drop-shadow-sm" style={{ color: isLight(color) ? '#3A2C2E' : '#fff' }} />
      )}
    </button>
  )
}

export default function CustomizationPanel({
  template,
  setTemplate,
  background,
  setBackground,
  borderStyle,
  setBorderStyle,
  borderColor,
  setBorderColor,
  textColor,
  setTextColor,
  fontKey,
  setFontKey,
  activeStickerEmoji,
  setActiveStickerEmoji,
  stickerCount,
  onClearStickers,
}) {
  const [tab, setTab] = useState('template')

  return (
    <div>
      <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1 -mx-1 px-1">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = tab === t.key
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`no-tap-highlight shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition ${
                active ? 'bg-rose-deep text-white shadow-glow' : 'bg-white/60 text-ink-soft hover:bg-white'
              }`}
            >
              <Icon size={15} /> {t.label}
            </button>
          )
        })}
      </div>

      {tab === 'template' && (
        <div className="grid grid-cols-2 gap-3">
          {TEMPLATES.map((t) => {
            const active = t.key === template
            return (
              <button
                key={t.key}
                onClick={() => setTemplate(t.key)}
                className={`no-tap-highlight text-left p-3.5 rounded-2xl border-2 transition ${
                  active ? 'border-rose-deep bg-rose/10' : 'border-ink/10 bg-white/60 hover:bg-white'
                }`}
              >
                <p className={`font-display text-base mb-0.5 ${active ? 'text-rose-deep' : 'text-ink'}`}>
                  {t.label}
                </p>
                <p className="text-xs text-ink-soft">{t.description}</p>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'style' && (
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft mb-2">Background</p>
            <div className="flex items-center gap-2.5 flex-wrap">
              {STRIP_BACKGROUNDS.map((b) => (
                <SwatchButton
                  key={b.key}
                  color={b.value}
                  active={background === b.value}
                  onClick={() => setBackground(b.value)}
                />
              ))}
              <label className="shrink-0 w-9 h-9 rounded-full border-2 border-dashed border-ink/25 flex items-center justify-center cursor-pointer relative overflow-hidden">
                <span className="text-[10px] text-ink-soft">+</span>
                <input
                  type="color"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  aria-label="Custom background color"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft mb-2">Border style</p>
            <div className="flex items-center gap-2 flex-wrap">
              {BORDER_STYLES.map((b) => (
                <button
                  key={b.key}
                  onClick={() => setBorderStyle(b.key)}
                  className={`no-tap-highlight px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    borderStyle === b.key
                      ? 'bg-rose-deep text-white border-rose-deep'
                      : 'bg-white/60 text-ink-soft border-ink/10 hover:bg-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft mb-2">Border color</p>
            <div className="flex items-center gap-2.5 flex-wrap">
              {BORDER_COLOR_PRESETS.map((c) => (
                <SwatchButton key={c} color={c} active={borderColor === c} onClick={() => setBorderColor(c)} size="sm" />
              ))}
              <label className="shrink-0 w-7 h-7 rounded-full border-2 border-dashed border-ink/25 flex items-center justify-center cursor-pointer relative overflow-hidden">
                <span className="text-[9px] text-ink-soft">+</span>
                <input
                  type="color"
                  value={borderColor}
                  onChange={(e) => setBorderColor(e.target.value)}
                  aria-label="Custom border color"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {tab === 'text' && (
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft mb-2">Font</p>
            <div className="flex flex-col gap-2">
              {STRIP_FONTS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFontKey(f.key)}
                  className={`no-tap-highlight text-left px-4 py-2.5 rounded-xl border transition flex items-center justify-between ${
                    fontKey === f.key ? 'border-rose-deep bg-rose/10' : 'border-ink/10 bg-white/60 hover:bg-white'
                  }`}
                  style={{ fontFamily: f.family, fontWeight: f.weight }}
                >
                  <span className="text-lg">{f.label}</span>
                  {fontKey === f.key && <Check size={16} className="text-rose-deep" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft mb-2">Text color</p>
            <div className="flex items-center gap-2.5 flex-wrap">
              {TEXT_COLOR_PRESETS.map((c) => (
                <SwatchButton key={c} color={c} active={textColor === c} onClick={() => setTextColor(c)} size="sm" />
              ))}
              <label className="shrink-0 w-7 h-7 rounded-full border-2 border-dashed border-ink/25 flex items-center justify-center cursor-pointer relative overflow-hidden">
                <span className="text-[9px] text-ink-soft">+</span>
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  aria-label="Custom text color"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {tab === 'stickers' && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft mb-2">
            Tap a sticker, then tap the strip to place it
          </p>
          <div className="flex items-center gap-3 flex-wrap mb-4">
            {STICKER_CHOICES.map((emoji) => (
              <button
                key={emoji}
                onClick={() => setActiveStickerEmoji(activeStickerEmoji === emoji ? null : emoji)}
                className={`no-tap-highlight w-12 h-12 rounded-2xl text-2xl flex items-center justify-center border-2 transition active:scale-90 ${
                  activeStickerEmoji === emoji ? 'border-rose-deep bg-rose/10 shadow-glow' : 'border-ink/10 bg-white/60'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-soft mb-3">Drag a placed sticker to move it, or tap it once to remove it.</p>
          {stickerCount > 0 && (
            <button
              onClick={onClearStickers}
              className="no-tap-highlight inline-flex items-center gap-1.5 text-xs font-semibold text-rose-deep bg-rose/10 px-3.5 py-2 rounded-full hover:bg-rose/20"
            >
              <X size={14} /> Clear all stickers ({stickerCount})
            </button>
          )}
        </div>
      )}
    </div>
  )
}
