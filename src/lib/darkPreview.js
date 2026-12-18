/**
 * darkPreview — shows, in the studio's preview only, roughly what an inbox's
 * dark mode does to an email. It never touches the email itself.
 *
 *   partial  light areas go dark and dark text goes light; coloured and dark
 *            areas stay (Gmail on Android, Outlook)
 *   full     every background and text colour flips (Gmail on iPhone)
 *
 * Pictures are never changed, in inboxes or here. Each inbox picks its own
 * exact colours and none of them publish the rules, so this is a close guide.
 */
const parse = (s) => {
  const m = s && s.match(/rgba?\(([^)]+)\)/)
  if (!m) return null
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat)
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }
}
const lum = (c) => (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255
const hsl = ({ r, g, b }) => {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn
  if (!d) return [0, 0, l]
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h / 6, s, l]
}
const css = (h, s, l) => `hsl(${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`
const change = {
  darkBg:    (c) => { const [h, s, l] = hsl(c); return css(h, s * 0.55, 0.07 + (1 - l) * 0.75) },
  lightBg:   (c) => { const [h, s, l] = hsl(c); return css(h, s * 0.45, Math.min(0.92, 1 - l * 0.85)) },
  lightText: (c) => { const [h, s, l] = hsl(c); return css(h, s, Math.max(0.68, 1 - l)) },
  darkText:  (c) => { const [h, s, l] = hsl(c); return css(h, s, 1 - l) },
}
const PROPS = ['background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'color']

/** Repaints a freshly written preview document. Write it again to go back to light. */
export function paintDark(doc, mode) {
  if (!doc?.body || (mode !== 'partial' && mode !== 'full')) return
  const view = doc.defaultView, jobs = []
  for (const el of [doc.documentElement, ...doc.body.parentNode.querySelectorAll('body, body *')]) {
    /* data-pic and data-bf mark what Generate images turns into a picture */
    if (/^(IMG|SCRIPT|STYLE|BR|svg)$/i.test(el.tagName) || el.closest('[data-pic],[data-bf],svg')) continue
    const cs = view.getComputedStyle(el)
    for (const p of PROPS) {
      if (p.startsWith('border') && !parseFloat(cs.getPropertyValue(p.replace('-color', '-width')))) continue
      const c = parse(cs.getPropertyValue(p))
      if (!c || !c.a) continue
      const L = lum(c)
      const to = p === 'color'
        ? (L < 0.5 ? change.lightText(c) : mode === 'full' ? change.darkText(c) : null)
        : (L > 0.5 ? change.darkBg(c) : mode === 'full' ? change.lightBg(c) : null)
      if (to) jobs.push([el, p, to])
    }
  }
  for (const [el, p, to] of jobs) el.style.setProperty(p, to, 'important')
}
