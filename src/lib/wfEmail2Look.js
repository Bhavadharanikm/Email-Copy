/**
 * wfEmail2Look — Welcome Flow Email 2, the itinerary: an arch-topped photo on a
 * deep band of the client's own colour, then each day as a wide photo with its
 * moments set out beside their times.
 *
 * The header is drawn once here and used twice, live in the preview and in the
 * page Generate Images turns into a PNG, exactly as Email 1's is (see
 * wfEmail1Look). Everything under it is live text in fonts every inbox has.
 */
import { inkFrom, lum, contrast, splitHeadline } from './skyline'
import { HEADLINE_STACK } from './wfEmail1Look'

const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const plain = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').trim()
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '')
export const light = (hex) => lum([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)))

/* ── header ─────────────────────────────────────────────────────────────── */

/* The band behind the arch: the client's own dark colour as it is, or their
   main colour taken down until cream words read easily on it. */
export function bandColour(fd) {
  const own = [fd?.secondaryColor, fd?.buttonColor].filter(isHex)
  return own.find(c => light(c) <= 0.045) || inkFrom(own[0] || '#24484a')
}
export const CREAM = '#F3EDE3'

/* The arch keeps one shape whatever the logo above it measures. */
const W = 600, ARCH_W = 380, ARCH_H = 490, GAP = 10, SIDE = 40
const SIZE = 48, LINE = 1.12

/* Every way to break the words into n lines, kept to the one whose widest line
   is narrowest, so no line is left with a single stray word. */
function breakInto(words, n, measure) {
  if (n === 1) return { lines: [words.join(' ')], wide: measure(words.join(' ')) }
  let best = null
  for (let i = 1; i <= words.length - n + 1; i++) {
    const head = words.slice(0, i).join(' '), rest = breakInto(words.slice(i), n - 1, measure)
    const wide = Math.max(measure(head), rest.wide)
    if (!best || wide < best.wide) best = { lines: [head, ...rest.lines], wide }
  }
  return best
}

let ctx = null
/* font: from headlineFont, or null for the moment before it has loaded. */
export const textWidth = (font, s) => {                             // at 1px
  if (!font || typeof document === 'undefined') return s.length * 0.46
  ctx = ctx || document.createElement('canvas').getContext('2d')
  ctx.font = `${font.weight} 100px ${font.family}`
  return ctx.measureText(s).width / 100
}
/** A headline on as few lines as keep it near the size asked for, made smaller only when it has to be. */
export function fitHeadline({ font, headline, room, want, most = 4, enough = 0.84 }) {
  const words = plain(headline).split(/\s+/).filter(Boolean).slice(0, 24)
  let pick = null
  for (let n = 1; n <= Math.min(most, words.length); n++) {
    const t = breakInto(words, n, (s) => textWidth(font, s)), size = Math.min(want, room / Math.max(t.wide, 0.01))
    if (!pick || size > pick.size * 1.08) pick = { lines: t.lines, size }
    if (pick.size >= want * enough) break                             // close enough to full size: no need for another line
  }
  return { lines: pick?.lines || [], size: pick ? Math.round(pick.size * 10) / 10 : 0 }
}
/* The template's own face leans into italic for the second half of the line;
   a client's title font often has no italic, so it stays as it is. */
export function headlineSvg({ lines, size, baselines, italic }, fill, x = W / 2) {
  const line = (t, i) => {
    if (!italic) return esc(t)
    if (lines.length > 1) return i ? `<tspan font-style="italic">${esc(t)}</tspan>` : esc(t)
    const [head, tail] = splitHeadline(t)
    return tail ? `${esc(head)} <tspan font-style="italic">${esc(tail)}</tspan>` : esc(t)
  }
  return lines.map((t, i) => `<text data-bf x="${x}" y="${baselines[i]}" text-anchor="middle" fill="${fill}" style="font-family:${HEADLINE_STACK};font-size:${size}px;font-weight:500;font-variant-numeric:lining-nums;">${line(t, i)}</text>`).join('')
}
export function layoutArch({ font, headline, fd, logoTop = 64, logoSize: askedLogo = 66, logoTone = null, logoColor = 'original', sizeBy = 1 }) {
  const logoSize = logoTone?.ratio ? Math.min(askedLogo, Math.round(440 / logoTone.ratio)) : askedLogo     // a very wide wordmark stays inside the band
  const band = bandColour(fd), { lines, size } = fitHeadline({ font, headline, room: W - 2 * SIDE, want: SIZE * sizeBy })
  const top = Math.max(20, logoTop - 16), archTop = top + logoSize + 40, archEnd = archTop + ARCH_H
  const first = archEnd + 34 + size * 0.8
  const baselines = lines.map((_, i) => Math.round(first + i * size * LINE))
  const last = baselines.length ? baselines[baselines.length - 1] : archEnd
  const H = Math.round(last + size * 0.28 + 58)
  /* A logo too close to the band's own tone is drawn in white instead. */
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, light(band)) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? 'brightness(0) invert(1)' : 'none'
  return { W, H, band, lines, size, baselines, top, logoSize, archTop, logoFilter, italic: !!font?.italic, weight: font?.weight || 500 }
}

/* crop: the template's own crop styles, so the header's sliders move the photo. */
export function archHero({ a, photoUrl, crop = 'object-fit:cover;', logoUrl, clientName }) {
  const { H, band, archTop, size } = a
  const x = (W - ARCH_W) / 2, pw = ARCH_W - 2 * GAP, ph = ARCH_H - 2 * GAP, r = ARCH_W / 2
  const box = (l, t, w, h) => `left:${pct(l, W)};top:${pct(t, H)};width:${pct(w, W)};height:${pct(h, H)};`
  const words = headlineSvg(a, CREAM)
  const name = logoUrl ? '' : `<text data-bf x="${W / 2}" y="${a.top + a.logoSize * 0.7}" text-anchor="middle" fill="${CREAM}" style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;">${esc(clientName)}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;background:${band};line-height:normal;">
    ${logoUrl ? `<div style="position:absolute;left:0;right:0;top:${pct(a.top, H)};height:${pct(a.logoSize, H)};text-align:center;line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;display:inline-block;border:0;filter:${a.logoFilter};"/></div>` : ''}
    <div style="position:absolute;${box(x + GAP, archTop + GAP, pw, ph)}border-radius:50% 50% 0 0/${pct(pw / 2, ph)} ${pct(pw / 2, ph)} 0 0;overflow:hidden;background:rgba(255,255,255,.10);">${photoUrl ? `<img src="${photoUrl}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;border:0;${crop}"/>` : ''}</div>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;"><path d="M${x} ${archTop + ARCH_H}V${archTop + r}a${r} ${r} 0 0 1 ${ARCH_W} 0V${archTop + ARCH_H}Z" fill="none" stroke="${CREAM}" stroke-opacity=".55" stroke-width="1"/>${name}${words}</svg>
  </div>`
}

/* ── the days ───────────────────────────────────────────────────────────── */

/* Drawn 440 wide and shown at 544 on a desktop, sharp there and on a phone, at
   about a third of the weight of a full-size picture. */
/* Wide photos are about 5 by 4 (17 December: on a phone the 3 by 2 and wider ones shrank to strips). */
export const DAY_W = 440, DAY_H = 352
export const WIDE_W = 480, WIDE_H = 384

/** A photo in its frame: live in the preview, and the page its picture is made from. */
export const framed = (url, crop, w, h) => `<div data-pic style="position:relative;width:100%;aspect-ratio:${w}/${h};overflow:hidden;"><img src="${url}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;border:0;${crop}"/></div>`

/** "Day One, Afternoon" and "Day One, Evening" are one day with two moments.
    A label with no comma is a day of its own. */
export function itineraryDays(moments) {
  const days = []
  for (const m of (Array.isArray(moments) ? moments : []).filter(m => m && (m.label || m.momentCopy))) {
    const [first, ...rest] = String(m.label || '').split(',')
    const day = first.trim() || `Day ${days.length + 1}`
    let d = days.find(x => x.day.toLowerCase() === day.toLowerCase())
    if (!d) { d = { day, moments: [] }; days.push(d) }
    d.moments.push({ time: rest.join(',').trim(), copy: m.momentCopy || '' })
  }
  return days
}
const NUMBER = { one: 1, two: 2, three: 3, four: 4, five: 5 }
export const dayName = (day) => String(day).replace(/\b(one|two|three|four|five)\b/i, w => NUMBER[w.toLowerCase()])

/** The times down the left, what happens beside them, a fine line above each. */
export function timetable(moments, { label, ink, rule }) {
  const SANS = 'Arial,Helvetica,sans-serif', cell = `border-top:1px solid ${rule};vertical-align:top;`
  const timed = moments.some(m => m.time)
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">${moments.map(m => `<tr>${timed ? `<td class="w2wf-time" width="124" valign="top" style="width:124px;padding:16px 12px 16px 0;${cell}font-family:${SANS};font-size:14px;line-height:24px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${label};text-align:left;">${m.time || '&nbsp;'}</td>` : ''}<td valign="top" style="padding:16px 0;${cell}font-family:${SANS};font-size:16px;line-height:24px;color:${ink};text-align:left;">${m.copy}</td></tr>`).join('')}</table>`
}
