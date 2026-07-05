// Available fonts for the strip's name/date text. All are already loaded
// via the Google Fonts <link> in index.html (Fraunces/Caveat/Plus Jakarta
// Sans were there already; Playfair Display + Poppins were added for this
// phase to give a genuinely different serif and a clean geometric sans as
// options, rather than every template looking the same).
export const STRIP_FONTS = [
  { key: 'fraunces', label: 'Fraunces', family: '"Fraunces", serif', weight: 600 },
  { key: 'playfair', label: 'Playfair', family: '"Playfair Display", serif', weight: 600 },
  { key: 'caveat', label: 'Caveat', family: '"Caveat", cursive', weight: 700 },
  { key: 'poppins', label: 'Poppins', family: '"Poppins", sans-serif', weight: 600 },
  { key: 'jakarta', label: 'Jakarta', family: '"Plus Jakarta Sans", sans-serif', weight: 700 },
]

export function getFont(key) {
  return STRIP_FONTS.find((f) => f.key === key) || STRIP_FONTS[0]
}
