/**
 * wfEmail3Look — Welcome Flow Email 3, the guest notes: a large quotation mark
 * and the headline as if painted on the photo, then each guest's own words under
 * a full-width photo.
 *
 * The words look for the calmest pale part of the header photo, a wall or a
 * bright sky, and are painted there in dark ink. A photo without one gets a shade
 * of its own colour at the top and pale words instead. The header is drawn once
 * here and used twice: live in the preview, and in the page Generate Images turns
 * into a picture, as Emails 1, 2, 4, 7 and 9 are.
 */
import { lum, contrast } from './skyline'
import { fitHeadline, headlineSvg, CREAM } from './wfEmail2Look'
import { shadeOf, THINGS, iconFor } from './wfEmail7Look'

const W = 600
const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const rgbOf = (hex) => (/^#[0-9a-f]{6}$/i.test(hex || '') ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) : [180, 113, 74])
const hexOf = (c) => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

/* ── the words ──────────────────────────────────────────────────────────── */

/** The reviews, word for word. Who said it comes as its parts or as one line:
    "Megan, Deluxe Dome stay, March 2026, via Airbnb". */
export function guestNotes(copy) {
  const tidy = (x) => String(x || '').trim()
  const said = (x) => tidy(x).replace(/^[“"]([^“”"]*)[”"]$/, '$1')          // the large mark takes the place of a pair round the whole quote
  return (Array.isArray(copy?.reviews) ? copy.reviews : []).filter(r => r && (r.quote || r.attribution || r.guestFirstName)).slice(0, 3).map(r => {
    const platform = tidy(r.platform)
    if (tidy(r.guestFirstName) || tidy(r.stayType) || tidy(r.monthYear) || !tidy(r.attribution)) {
      return { quote: said(r.quote), name: tidy(r.guestFirstName), stay: [r.stayType, r.monthYear, platform && `via ${platform}`].map(tidy).filter(Boolean).join(', ') }
    }
    const [name, ...rest] = tidy(r.attribution).replace(/^[—–-]\s*/, '').split(/\s*,\s*/)
    return { quote: said(r.quote), name, stay: rest.join(', ') }
  })
}

/* What guests mention that a midweek email would not list, after the things Email 7 already knows. */
const FIRST = [[/\bplunge pools?\b/i, 'pool', () => 'The plunge pool'], [/\bmassages?\b/i, 'spa', () => 'The massages'], [/\bgondola\b/i, 'mountain', () => 'The gondola'], [/\bkitchens?\b/i, 'food', () => 'The kitchen'],
  [/\brestaurants?\b/i, 'food', () => 'The restaurant'], [/\b(?:by|around) the fire\b(?![ -]?pits?)/i, 'fire', () => 'The fire']]
const ALSO = [
  [/\bchicken coop\b|\bfresh eggs\b/i, 'egg', () => 'Fresh eggs'], [/\b(?:the|beautiful|amazing|stunning|gorgeous|incredible|great) views?\b|\bviews\b/i, 'mountain', () => 'The views'], [/\bscenery\b/i, 'mountain', () => 'The scenery'],
  [/\b(staff|hosts?|owners?|team|service)\b/i, 'people', m => `The ${m[1].replace(/^(host|owner)$/i, '$1s')}`], [/\b(breakfast|food)\b/i, 'food', m => (/food/i.test(m[1]) ? 'The food' : 'Breakfast')],
  [/\b(peaceful|quiet|serene|tranquil|seclu(?:ded|sion))\b/i, 'leaf', m => (/quiet|seclu/i.test(m[1]) ? 'The quiet' : 'The calm')], [/\bbeds?\b/i, 'bed', () => 'The beds'],
]
const SAID = { 'A massage': 'The massages', 'Slow coffee': 'The coffee', 'A fire': 'The fire', 'A hammock': 'The hammock', 'A long dinner': 'Dinner', 'On the water': 'Time on the water', 'A beach walk': 'Beach walks', 'Yoga': 'The yoga' }
const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1)

export const iconOf = (label) => (ALSO.find(([re]) => re.test(label)) || [])[1] || iconFor(label)

/** Up to four things the guests themselves mention, or the team's own list. None when fewer than three are there. */
export function stillTalk(copy, clientName = '') {
  const typed = String(copy?.guestLoves || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean).slice(0, 4)
  if (typed.length) return typed.map(label => ({ label, icon: iconOf(label) }))
  return thingsIn(guestNotes(copy).map(n => n.quote).join('  '), clientName)
}

/** Up to four things a text mentions, each with its icon, in the order it says them. None when fewer than three are there. */
export function thingsIn(words, clientName = '') {
  let text = String(words || '').replace(/\*\*/g, '').replace(/\s+/g, ' ')
  if (clientName) text = text.replaceAll(clientName, ' '.repeat(clientName.length))
  const used = new Set(), out = []
  for (const [re, icon, name] of [...FIRST, ...THINGS, ...ALSO]) {
    const m = text.match(re)
    if (!m || used.has(icon) || /\b(?:no|not|without|lacks?|n[’']t(?: have)?)\s+(?:an?\s+|any\s+|the\s+)?$/i.test(text.slice(Math.max(0, m.index - 24), m.index))) continue
    const said = capital(name(m).toLowerCase().replace(/\bsunset ritual\b/, 'Sunset Ritual'))
    if (!out.some(o => o.label === (SAID[said] || said))) { used.add(icon); out.push({ at: m.index, icon, label: SAID[said] || said }) }
    text = text.slice(0, m.index) + ' '.repeat(m[0].length) + text.slice(m.index + m[0].length)      // one mention, one icon
  }
  const kept = out.slice(0, 4).sort((a, b) => a.at - b.at)
  return kept.length >= 3 ? kept : []
}

/** Which photo goes where: one for each review, then up to three in a row. */
export function notePhotos(copy, has) {
  const n = guestNotes(copy).length
  return { notes: Array.from({ length: n }, (_, i) => (has(i + 1) ? i + 1 : 0)), row: [1, 2, 3, 4, 5, 6].slice(n).filter(has).slice(0, 3) }
}
/* Wide photos are about 5 by 4 (17 December: on a phone the 3 by 2 and wider ones shrank to strips). */
export const NOTE = { w: 600, h: 480, draw: [600, 480] }
export const ROW = { 1: { w: 600, h: 480, draw: [600, 480] }, 2: { w: 297, h: 380, draw: [380, 486] }, 3: { w: 196, h: 304, draw: [260, 403] } }
export const noteFrame = (n, plan) => (plan.notes.includes(n) ? NOTE : plan.row.includes(n) ? ROW[plan.row.length] : null)

/* ── the mark ───────────────────────────────────────────────────────────── */

/* Two drawn sixes, so the mark is the same in every browser and on the server. 108 by 86. */
const SIX = 'M43 0 L47 6.5 C32 13.5 22.5 24 20 37.5 C21.6 37.2 23 37 24.6 37 A24.4 24.4 0 1 1 0.2 61.6 C0.2 31.5 15 10 43 0 Z'
const MARK = { w: 108, h: 86 }
const markPath = (fill) => `<path d="${SIX}" fill="${fill}"/><path d="${SIX}" fill="${fill}" transform="translate(59 0)"/>`
export const SMALL_MARK = [40, 32]
export const smallMark = (fill) => `<div data-pic style="width:${SMALL_MARK[0]}px;height:${SMALL_MARK[1]}px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK.w} ${MARK.h}" width="${SMALL_MARK[0]}" height="${SMALL_MARK[1]}" style="display:block;">${markPath(fill)}</svg></div>`

/* ── the header ─────────────────────────────────────────────────────────── */

/* How pale and how calm one part of the photo is, as the header shows it. */
function read(photo, p, [x0, y0, x1, y1]) {
  const k = photo.w / p.width, d = photo.px.data, L = []
  let edge = 0
  for (let y = y0; y < y1; y += 8) for (let x = x0; x < x1; x += 10) {
    const at = (xx) => { const i = (clamp(Math.round((y - p.top) * k), 0, photo.h - 1) * photo.w + clamp(Math.round((xx - p.left) * k), 0, photo.w - 1)) * 4; return [d[i], d[i + 1], d[i + 2]] }
    const a = at(x), b = at(x + 10)
    L.push(lum(a)); edge += Math.abs(a[0] - b[0]) * 0.3 + Math.abs(a[1] - b[1]) * 0.59 + Math.abs(a[2] - b[2]) * 0.11
  }
  const o = [...L].sort((a, b) => a - b)
  return { low: o[Math.floor(o.length * 0.08)] ?? 0, mid: o[Math.floor(o.length * 0.5)] ?? 0, busy: edge / Math.max(1, L.length) }
}
const INK = [46, 46, 40]
const paintable = (r) => r.low >= 0.3 && r.busy < 5.5

/**
 * @param moveBy  the words' own slider, pixels from the automatic place
 * @param x,y,zoom the header photo's own sliders
 */
export function layoutQuote({ photo, font, headline, cta = '', logoTop = 26, logoSize: askedLogo = 52, logoTone = null, logoColor = 'original', sizeBy = 1, moveBy = 0, x = 0, y = 0, zoom = 1, accent }) {
  const logoSize = logoTone?.ratio ? Math.min(askedLogo, Math.round(420 / logoTone.ratio)) : askedLogo
  const { lines, size } = fitHeadline({ font, headline, room: 500, want: 54 * sizeBy, most: 4, enough: 0.8 })
  /* The button sits under the headline, inside the header (Pooja, 18 December 2026), so the block holds it too. */
  const hasCta = !!String(cta || '').trim(), CTA_GAP = 30
  const markW = 100, markH = markW * MARK.h / MARK.w, words = markH + 22 + size * 0.78 + Math.max(0, lines.length - 1) * size + size * 0.24, block = words + (hasCta ? CTA_GAP + CTA_H : 0)
  const least = logoTop + logoSize + 34, H = Math.max(750, Math.round(least + block + 310))
  const nw = photo?.nw || 3, nh = photo?.nh || 4, across = clamp(50 - (Number(x) || 0) / 4, 0, 100) / 100
  const s = Math.max(W / nw, H / nh) * clamp(Number(zoom) || 1, 1, 3), dw = nw * s, dh = nh * s
  const p = { left: -(dw - W) * across, top: clamp(-(dh - H) * 0.5 + (Number(y) || 0), -(dh - H), 0), width: dw, height: dh }
  const wide = Math.min(540, Math.max(300, size * 11)), box = (top) => [(W - wide) / 2, top - 8, (W + wide) / 2, top + block + 6]

  /* The highest place calm enough to paint on; otherwise just under the logo, on a shade. */
  let top = least + 8
  if (photo?.px) for (let t = least; t <= Math.min(H * 0.5, H - block - 90); t += 14) if (paintable(read(photo, p, box(t)))) {
    let best = t, calm = read(photo, p, box(t)).busy                     // a little lower when that is clearly calmer
    for (let u = t + 14; u <= Math.min(t + 84, H - block - 90); u += 14) { const r = read(photo, p, box(u)); if (paintable(r) && r.busy < calm * 0.8) { best = u; calm = r.busy } }
    top = best; break
  }
  top = clamp(top + moveBy, least - 14, H - block - 30)
  const here = photo?.px ? read(photo, p, box(top)) : null, painted = !!here && paintable(here)
  const behindLogo = painted ? read(photo, p, [W / 2 - 110, logoTop, W / 2 + 110, logoTop + logoSize]).mid : 0.06
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, behindLogo) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? (behindLogo > 0.2 ? 'brightness(0)' : 'brightness(0) invert(1)') : 'none'
  let mark = rgbOf(accent)
  for (let i = 0; i < 40 && contrast(lum(mark), painted ? here.mid : 0.06) < 3.3; i++) mark = painted ? mark.map(v => v * 0.94) : mix(mark, rgbOf(CREAM), 0.07)
  const first = top + markH + 22 + size * 0.78
  return { W, H, lines, size, baselines: lines.map((_, i) => Math.round(first + i * size)), italic: !!font?.italic, photo: p, painted, mark: hexOf(mark), markTop: top, markW, logoTop, logoSize, logoFilter, shade: shadeOf(photo), foot: top + block, ctaTop: hasCta ? Math.round(top + words + CTA_GAP) : null }
}

/* The header's button: the email's own square button, 343 wide as everywhere, drawn in the header
   under the headline. Sized in container units so the live view on a phone keeps it in place. */
export const CTA_W = 343, CTA_H = 60
function headerButton({ a, cta, ctaUrl, fill, color, caps, baked }) {
  const t = esc(cta), size = Math.min(18, 300 / Math.max(1, t.length * (caps ? 0.8 : 0.58))), cq = (v) => `${Math.round(v / W * 1e4) / 100}cqw`
  const css = `display:block;box-sizing:border-box;width:100%;height:100%;background:${fill};padding:0 ${cq(12)};font-family:Arial,sans-serif;font-size:${cq(size)};line-height:${cq(CTA_H)};font-weight:700;${caps ? 'letter-spacing:.06em;text-transform:uppercase;' : 'letter-spacing:.02em;'}color:${color};text-align:center;white-space:nowrap;text-decoration:none;overflow:hidden;`
  return `<div style="position:absolute;left:${pct((W - CTA_W) / 2, W)};top:${pct(a.ctaTop, a.H)};width:${pct(CTA_W, W)};height:${pct(CTA_H, a.H)};">${baked ? `<span data-bf="button" style="${css}">${t}</span>` : `<a data-bf="button" href="${ctaUrl || '#'}" style="${css}">${t}</a>`}</div>`
}

export function quoteHero({ a, photoUrl, logoUrl, clientName, cta = '', ctaUrl = '', fill = '#1f3534', color = '#ffffff', caps = false, baked = false }) {
  const { H, photo: p, shade } = a, tone = (o) => `rgba(${shade.join(',')},${o})`, end = a.foot / H * 100
  const veil = a.painted ? '' : `<div style="position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(180deg,${tone(0.74)} 0%,${tone(0.56)} ${(end * 0.8).toFixed(1)}%,${tone(0.26)} ${(end * 1.1).toFixed(1)}%,${tone(0)} ${Math.min(100, end * 1.45).toFixed(1)}%);"></div>`
  const name = logoUrl ? '' : `<text data-bf x="${W / 2}" y="${a.logoTop + a.logoSize * 0.7}" text-anchor="middle" fill="${a.painted ? hexOf(INK) : '#fff'}" style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;">${esc(clientName)}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;line-height:normal;container-type:inline-size;background:rgb(${shade.join(',')});">
    ${photoUrl ? `<img src="${photoUrl}" alt="" style="position:absolute;display:block;max-width:none;border:0;left:${pct(p.left, W)};top:${pct(p.top, H)};width:${pct(p.width, W)};height:${pct(p.height, H)};"/>` : ''}${veil}
    ${logoUrl ? `<div style="position:absolute;left:0;right:0;top:${pct(a.logoTop, H)};height:${pct(a.logoSize, H)};text-align:center;line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;display:inline-block;border:0;filter:${a.logoFilter};"/></div>` : ''}
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;${a.painted ? 'mix-blend-mode:multiply;' : ''}">${name}<g transform="translate(${(W - a.markW) / 2} ${a.markTop.toFixed(1)}) scale(${(a.markW / MARK.w).toFixed(4)})">${markPath(a.mark)}</g>${headlineSvg(a, a.painted ? hexOf(INK) : '#FFFFFF')}</svg>
    ${cta && a.ctaTop != null ? headerButton({ a, cta, ctaUrl, fill, color, caps, baked }) : ''}
  </div>`
}
