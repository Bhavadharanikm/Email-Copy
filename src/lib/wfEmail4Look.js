/**
 * wfEmail4Look — Welcome Flow Email 4, the local area guide, as one route: a
 * fine line leaves the header photo, runs down the left past every place in the
 * list, and comes back into the last photo.
 *
 * Where it leaves and where it arrives is set by hand, with sliders, because
 * only a person can see the path or the lantern in a photo. Left alone it starts
 * low in the middle of the header and ends just inside the last photo.
 *
 * The straight part is painted down a table column, so it is as long as the words
 * beside it.
 * Both bends meet it 56px from the left of 600: straight runs and quarter circles of
 * one radius (BEND), like a route on a transit map (18 December 2026). The pictures are drawn once
 * here and used twice: live in the preview, and in the page Generate Images
 * turns into a PNG.
 */
import { contrast } from './skyline'
import { fitHeadline, headlineSvg } from './wfEmail2Look'
import { midTone, shadeOf } from './wfEmail7Look'

const W = 600, LEFT = 56
const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const n1 = (v) => Math.round(v * 10) / 10

/* ── the words ──────────────────────────────────────────────────────────── */

/** One place per line: its name, then what it is. Split at a spaced dash, a
    colon, or, in a line with neither, after its first sentence. */
export function places(entries) {
  return String(entries || '').split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const dash = /^(.*?)\s+[—–-]\s+(.*)$/.exec(line)
    if (dash) return { name: dash[1].trim(), detail: dash[2].trim() }
    const colon = /^([^:]{2,70}):\s+(.+)$/.exec(line)
    if (colon) return { name: colon[1].trim(), detail: colon[2].charAt(0).toUpperCase() + colon[2].slice(1) }
    const first = line.length > 70 && /^(.{4,90}?[^.\s]{3,}\)?)\.\s+(?=["“‘(]?[A-Z0-9])(.+)$/.exec(line)
    return first ? { name: first[1].trim(), detail: first[2].trim() } : { name: line, detail: '' }
  })
}
export const areaBlocks = (copy) => (Array.isArray(copy?.blocks) ? copy.blocks : []).filter(b => b && (b.blockHeader || b.entries)).slice(0, 3)

/* ── the header ─────────────────────────────────────────────────────────── */

export const START = { x: 300, y: 576 }        // where the line begins on the header photo, before anyone moves it
export const END = { x: 224, y: 64 }           // and where it stops inside the last photo

/**
 * @param startX,startY  the line's two sliders
 * @param spot           where the AI found the property on the photo, in percent of it ({ x, y }); the studio passes it only while nobody has moved the sliders
 * @param x,y,zoom       the header photo's own sliders
 */
export function layoutRoute({ photo, font, headline, logoTop = 28, logoSize: askedLogo = 56, logoTone = null, logoColor = 'original', sizeBy = 1, startX = START.x, startY = START.y, x = 0, y = 0, zoom = 1, spot = null }) {
  const logoSize = logoTone?.ratio ? Math.min(askedLogo, Math.round(420 / logoTone.ratio)) : askedLogo
  const two = fitHeadline({ font, headline, room: 520, want: 60 * sizeBy, most: 2, enough: 0.95 }), { lines, size } = two.size >= 33 * sizeBy ? two : fitHeadline({ font, headline, room: 520, want: 60 * sizeBy, most: 3, enough: 0.95 })
  const first = logoTop + logoSize + 24 + size * 0.78, baselines = lines.map((_, i) => Math.round(first + i * size * 0.98)), foot = (baselines[baselines.length - 1] || first) + size * 0.24
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, 0.06) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? 'brightness(0) invert(1)' : 'none'
  const H = Math.max(777, Math.round(foot + 560))
  const nw = photo?.nw || 3, nh = photo?.nh || 4, across = clamp(50 - (Number(x) || 0) / 4, 0, 100) / 100
  const s = Math.max(W / nw, H / nh) * clamp(Number(zoom) || 1, 1, 3), dw = nw * s, dh = nh * s
  const box = { left: -(dw - W) * across, top: clamp(-(dh - H) * 0.5 + (Number(y) || 0), -(dh - H), 0) }
  /* The line starts at the property, as a route starts from where you stay (Pooja, 17 December). */
  const onSpot = !!spot && Number.isFinite(spot.x) && Number.isFinite(spot.y)
  const wantX = onSpot ? box.left + spot.x / 100 * dw : startX, wantY = onSpot ? box.top + spot.y / 100 * dh : startY
  const sx = Math.round(clamp(wantX, 24, W - 24)), sy = Math.round(clamp(wantY, Math.round(foot + 30), H - 24))
  return {
    W, H, lines, size, baselines, logoTop, logoSize, logoFilter, italic: !!font?.italic, shade: shadeOf(photo), foot,
    photo: { left: box.left, top: box.top, width: dw, height: dh }, onSpot: !!onSpot,
    sx, sy, ex: n1(clamp(sx, 24, W - 24)),
  }
}

/* The line is drawn as a route on a transit map: straight runs joined by quarter
   circles of one radius, never a wobble (Pooja, 18 December 2026: the old double
   bends read as wobbly and unorganised). */
export const BEND = 28
/** Down from (x1, y1) to the row y, across to x2, and down again to y2: two quarter circles of radius BEND at most. */
function dogleg(x1, y1, y, x2, y2) {
  const dx = x2 - x1, r = Math.min(BEND, Math.abs(dx) / 2, (y - y1), (y2 - y))
  if (Math.abs(dx) < 1 || r < 2) return `M${n1(x1)} ${n1(y1)} L${n1(x2)} ${n1(y2)}`
  const s = Math.sign(dx), turn1 = s > 0 ? 0 : 1, turn2 = s > 0 ? 1 : 0
  return `M${n1(x1)} ${n1(y1)} V${n1(y - r)} A${n1(r)} ${n1(r)} 0 0 ${turn1} ${n1(x1 + s * r)} ${n1(y)} H${n1(x2 - s * r)} A${n1(r)} ${n1(r)} 0 0 ${turn2} ${n1(x2)} ${n1(y + r)} V${n1(y2)}`
}
/* The way out of the photo: straight down from where you stay. */
function wayOut({ sx, sy, ex, H }) {
  return `M${n1(sx)} ${n1(sy + 2)} V${H}`
}
const glow = (x, y) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="11" fill="#FFF6EA" fill-opacity="0.35"/><circle cx="${n1(x)}" cy="${n1(y)}" r="5.5" fill="#FFF6EA"/>`
const onPhoto = (d, shade) => `<path d="${d}" stroke="rgb(${shade.map(v => Math.round(v * 0.6)).join(',')})" stroke-opacity="0.4" stroke-width="7" stroke-linecap="round"/><path d="${d}" stroke="#FFF6EA" stroke-width="2.6" stroke-linecap="round"/>`

export function routeHero({ a, photoUrl, logoUrl, clientName }) {
  const { H, photo: p, shade } = a, tone = (o) => `rgba(${shade.join(',')},${o})`, end = a.foot / H * 100
  const name = logoUrl ? '' : `<text data-bf x="${W / 2}" y="${a.logoTop + a.logoSize * 0.7}" text-anchor="middle" fill="#fff" style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;">${esc(clientName)}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;line-height:normal;background:rgb(${shade.join(',')});">
    ${photoUrl ? `<img src="${photoUrl}" alt="" style="position:absolute;display:block;max-width:none;border:0;left:${pct(p.left, W)};top:${pct(p.top, H)};width:${pct(p.width, W)};height:${pct(p.height, H)};"/>` : ''}
    <div style="position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(180deg,${tone(0.7)} 0%,${tone(0.5)} ${(end * 0.7).toFixed(1)}%,${tone(0.18)} ${(end * 1.2).toFixed(1)}%,${tone(0)} ${(end * 1.6).toFixed(1)}%);"></div>
    ${logoUrl ? `<div style="position:absolute;left:0;right:0;top:${pct(a.logoTop, H)};height:${pct(a.logoSize, H)};text-align:center;line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;display:inline-block;border:0;filter:${a.logoFilter};"/></div>` : ''}
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">${name}${headlineSvg(a, '#FFFFFF')}${onPhoto(wayOut(a), shade)}${glow(a.sx, a.sy)}</svg>
  </div>`
}

/* ── the line on the page ───────────────────────────────────────────────── */

/** A line colour that shows on this page and on the dark one an inbox may paint. */
export const lineColour = (accent) => midTone(accent)

const strip = (h, inside) => `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${h};overflow:hidden;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" fill="none" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">${inside}</svg></div>`

/** From under the header photo across to the left side. See-through. */
export const JOIN_H = 132
export function joinCurve(a, line) {
  return strip(JOIN_H, `<path d="${dogleg(a.ex, 0, 62, LEFT, JOIN_H)}" stroke="${line}" stroke-width="2.2" stroke-linejoin="round"/>`)
}
/** From the left side back to the last photo, or to a ring over the title when there is none. See-through. */
export const BACK_H = 150
export function backCurve({ endX, line, page, photo }) {
  /* With no last photo the line arrives over the closing title on a filled mark, the end
     of the route, instead of an empty ring that looked like something missing (18 Dec). */
  const e = photo ? clamp(endX, 70, W - 24) : W / 2, foot = photo ? BACK_H : BACK_H - 22
  const arrive = photo ? '' : `<circle cx="${e}" cy="${foot}" r="12" fill="${line}" fill-opacity="0.16"/><circle cx="${e}" cy="${foot}" r="6.5" fill="${line}"/>`
  return strip(BACK_H, `<path d="${dogleg(LEFT, 0, 74, e, foot)}" stroke="${line}" stroke-width="2.2" stroke-linejoin="round"/>${arrive}`)
}
/** The ring at each place. Filled with the page, so the line passes behind it. */
export const RING = 18
export const ringMark = (line, page) => `<div data-pic style="width:${RING}px;height:${RING}px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="${RING}" height="${RING}" style="display:block;"><circle cx="9" cy="9" r="5.4" fill="${page}" stroke="${line}" stroke-width="2"/></svg></div>`

/** The last photo with the line coming in at the top. */
/* Wide photos are about 5 by 4 (17 December: on a phone the 3 by 2 and wider ones shrank to strips). */
export const AREA = { w: 512, h: 410 }, LAST = { w: 600, h: 800 }
export function lastPhoto({ url, crop, endX, endY, shade = [40, 34, 28] }) {
  const x = clamp(endX, 70, W - 24), y = clamp(endY, 0, LAST.h - 40)
  const d = `M${n1(x)} -4 V${n1(y)}`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${LAST.w}/${LAST.h};overflow:hidden;"><img src="${url}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;border:0;${crop}"/>${y > 12 ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LAST.w} ${LAST.h}" fill="none" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">${onPhoto(d, shade)}${glow(x, y)}</svg>` : ''}</div>`
}
